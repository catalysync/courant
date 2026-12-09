# Deploying Courant (Cloudflare)

Everything runs on Cloudflare account `6d5166b8…`. Builds need `node_modules`, so they run on a Jarvis box
(`box-run`) or on Depot CI, never on a laptop with little disk.

| Env | Worker | URL | Data |
|---|---|---|---|
| production | `courant` (+ `courant-services`, `courant-keepwarm`) | https://courant.nagara.cloud | D1 `courant-prod`, R2 `courant-assets`, queue `courant-jobs` |
| staging | `courant-staging` (+ `courant-services-staging`) | https://staging.courant.nagara.cloud | D1 `courant-staging`, R2 `courant-staging-assets`, queue `courant-staging-jobs` |
| PR preview | `courant-pr-<n>` | https://courant--pr-<n>.review.nagara.cloud | own D1 `courant-pr-<n>`, staging R2, no queue |

Email: Cloudflare Email Service `send_email` binding `EMAIL` (from `courant@mail.nagara.cloud`; `lib/email.ts`).

## Commands (on a box)

```sh
npm ci
node scripts/deploy/deploy.mjs staging            # STAGING_BETTER_AUTH_SECRET in env on first deploy
node scripts/deploy/deploy.mjs services-staging
node scripts/deploy/deploy.mjs pr 12              # + scripts/deploy/github-deployment.sh 12 <sha> success
node scripts/deploy/deploy.mjs pr-delete 12
node scripts/deploy/deploy.mjs prod-candidate     # uploads a version of `courant`, does NOT deploy it
node scripts/deploy/smoke.mjs https://staging.courant.nagara.cloud
```

From the Mac, through a box:

```sh
set -a; . ~/.config/nagara/crate-docs-cloudflare.env; . ~/.config/nagara/courant-staging.env; set +a
export CLOUDFLARE_API_TOKEN STAGING_BETTER_AUTH_SECRET
~/Documents/code/jarvis/bin/box-run --dir . --secret-env CLOUDFLARE_API_TOKEN,STAGING_BETTER_AUTH_SECRET -- \
  'npm ci --no-audit --no-fund && node scripts/deploy/deploy.mjs staging && node scripts/deploy/smoke.mjs https://staging.courant.nagara.cloud'
```

CI: `.depot/workflows/preview.yml` (per PR) and `staging.yml` (push to `chore/opencode-ai`) are inert until the
Depot CI secrets listed at the top of each file exist. Production is promoted by hand (see the cutover runbook).

`d1_reorder.py` makes a `wrangler d1 export` dump importable into an empty D1 (used for the prod copy rehearsal).
`.npmrc` sets `legacy-peer-deps` (fumadocs-core wants zod 4 as an optional peer; the app is on zod 3).

## Access protection (staging and previews)

`staging.courant.nagara.cloud` and every `*.review.nagara.cloud` preview are behind a Cloudflare Access application: one-time PIN for the owner emails, plus the service token `courant-smoke` for tests and bots. Production (`courant.nagara.cloud`) stays public. The token is in `~/.config/nagara/courant-cf-access-staging.env` (0600, `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET`); `smoke.mjs` sends it automatically when those are set. Depot CI needs the same two values as secrets for previews and staging smoke.
