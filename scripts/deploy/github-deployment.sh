#!/bin/bash
# Post a preview's URL to its GitHub PR: a GitHub Deployment (environment "preview/pr-<n>", shown as
# "View deployment" on the PR) plus one PR comment that is edited in place.
#   scripts/deploy/github-deployment.sh <pr> <sha> <state: in_progress|success|failure|inactive> [url]
# Needs: gh authenticated (or GH_TOKEN) with deployments + issues write. Repo: catalysync/courant (override REPO).
set -euo pipefail
PR=${1:?pr}; SHA=${2:?sha}; STATE=${3:?state}; URL=${4:-https://courant--pr-$PR.review.nagara.cloud}
REPO=${REPO:-catalysync/courant}; ENV_NAME="preview/pr-$PR"
DEP=$(gh api "repos/$REPO/deployments?environment=$ENV_NAME&sha=$SHA" --jq '.[0].id // empty')
if [ -z "$DEP" ]; then
  DEP=$(gh api -X POST "repos/$REPO/deployments" --jq .id --input - <<JSON
{"ref":"$SHA","environment":"$ENV_NAME","auto_merge":false,"required_contexts":[],"transient_environment":true,"production_environment":false,"description":"Courant preview on Cloudflare Workers"}
JSON
)
fi
gh api -X POST "repos/$REPO/deployments/$DEP/statuses" --input - --jq .state <<JSON
{"state":"$STATE","environment_url":"$URL","log_url":"$URL/api/health","description":"Cloudflare Workers preview (own D1)","auto_inactive":true}
JSON
[ "$STATE" = success ] || exit 0
MARK="<!-- courant-preview -->"
BODY="$MARK
**Preview:** $URL (commit \`${SHA:0:12}\`)

Own D1 database \`courant-pr-$PR\` (migrations + seeded categories, no users). Sign up with any \`@courant.test\` address. Uploads go to the staging R2 bucket; watch party/live use the staging services Worker. Deleted when the PR closes."
CID=$(gh api "repos/$REPO/issues/$PR/comments" --paginate --jq ".[] | select(.body | startswith(\"$MARK\")) | .id" | head -1)
if [ -n "$CID" ]; then gh api -X PATCH "repos/$REPO/issues/comments/$CID" -f body="$BODY" --jq .html_url
else gh api -X POST "repos/$REPO/issues/$PR/comments" -f body="$BODY" --jq .html_url; fi
