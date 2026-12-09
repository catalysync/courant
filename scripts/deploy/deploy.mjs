#!/usr/bin/env node
// Build and deploy Courant to one Cloudflare target. Needs node_modules, so it runs on a Jarvis box
// (box-run) or in CI, never on the owner's Mac. Credentials: CLOUDFLARE_API_TOKEN (+ CLOUDFLARE_ACCOUNT_ID).
//
//   node scripts/deploy/deploy.mjs staging            Worker courant-staging   -> https://staging.courant.nagara.cloud
//   node scripts/deploy/deploy.mjs services-staging   Worker courant-services-staging (watch party DO + jobs consumer)
//   node scripts/deploy/deploy.mjs pr <n>             Worker courant-pr-<n>    -> https://courant--pr-<n>.review.nagara.cloud
//                                                     with its own D1 courant-pr-<n> (migrations + seed), staging R2,
//                                                     no queue producer, a random auth secret
//   node scripts/deploy/deploy.mjs pr-delete <n>      delete the Worker and the D1 of a closed PR
//   node scripts/deploy/deploy.mjs prod-candidate     build with prod vars and `wrangler versions upload` to Worker
//                                                     courant WITHOUT deploying it; prints the version id. Promote
//                                                     with `wrangler versions deploy <id>@100` (CUTOVER.md).
// Flags: --skip-build (reuse .open-next from the previous build of the SAME target)
//
// NEXT_PUBLIC_* values are inlined by `next build`, so every target needs its own build: this script takes them
// from the target's `vars` in wrangler.jsonc and exports them before `opennextjs-cloudflare build`.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ACCOUNT_ID = "6d5166b8b31547608cbbba06affc288b";
const REVIEW_ZONE = "nagara.cloud";
const [target, arg] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const skipBuild = process.argv.includes("--skip-build");
process.env.CLOUDFLARE_ACCOUNT_ID ??= ACCOUNT_ID;

/** Strip // and /* *\/ comments from JSONC without touching string contents (URLs contain //). */
function readJsonc(path) {
  const s = readFileSync(path, "utf8");
  let out = "", i = 0, inStr = false;
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (inStr) { out += c; if (c === "\\") { out += n; i += 2; continue; } if (c === '"') inStr = false; i++; continue; }
    if (c === '"') { inStr = true; out += c; i++; continue; }
    if (c === "/" && n === "/") { while (i < s.length && s[i] !== "\n") i++; continue; }
    if (c === "/" && n === "*") { i += 2; while (i < s.length && !(s[i] === "*" && s[i + 1] === "/")) i++; i += 2; continue; }
    out += c; i++;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}

const run = (cmd, args, opts = {}) => {
  console.log(`$ ${cmd} ${args.join(" ")}`);
  return execFileSync(cmd, args, { stdio: opts.capture ? ["ignore", "pipe", "inherit"] : "inherit", encoding: "utf8", env: { ...process.env, ...(opts.env ?? {}) } });
};
// node_modules/.bin directly. Keep arguments free of spaces: the wrangler launcher re-splits them.
const wrangler = (args, opts) => run("node_modules/.bin/wrangler", args, opts);

function build(vars) {
  if (skipBuild) return;
  const env = Object.fromEntries(Object.entries(vars).filter(([k]) => k.startsWith("NEXT_PUBLIC_")));
  console.log("build env:", JSON.stringify(env));
  rmSync(".open-next", { recursive: true, force: true });
  rmSync(".next", { recursive: true, force: true });
  run("node_modules/.bin/opennextjs-cloudflare", ["build"], { env });
}

function secretsFile(obj) {
  const dir = mkdtempSync(join(tmpdir(), "courant-secrets-"));
  const p = join(dir, "secrets.json");
  writeFileSync(p, JSON.stringify(obj), { mode: 0o600 });
  return p;
}

async function health(url, tries = 30) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(`${url}/api/health`, { redirect: "manual" });
      if (r.status === 200) { console.log(`health ${url}: 200`); return true; }
      console.log(`health ${url}: ${r.status}`);
    } catch (e) { console.log(`health ${url}: ${e.message}`); }
    await new Promise((r) => setTimeout(r, 5000));
  }
  return false;
}

const base = readJsonc("wrangler.jsonc");

if (target === "staging") {
  const st = base.env.staging;
  build(st.vars);
  // Secrets come from the caller's environment (box-run --secret-env / CI secrets); omitted ones are kept.
  const sec = Object.fromEntries(["BETTER_AUTH_SECRET", "OPENCODE_API_KEY", "ADMIN_EMAILS"].filter((k) => process.env[`STAGING_${k}`]).map((k) => [k, process.env[`STAGING_${k}`]]));
  const sf = Object.keys(sec).length ? secretsFile(sec) : null;
  try {
    wrangler(["deploy", "--env", "staging", ...(sf ? ["--secrets-file", sf] : []), `--message=staging-${process.env.GIT_SHA ?? "manual"}`]);
  } finally { if (sf) rmSync(sf, { force: true }); }
  if (!(await health(st.vars.NEXT_PUBLIC_APP_URL))) process.exit(1);
} else if (target === "services-staging") {
  wrangler(["deploy", "--config", "wrangler.services.jsonc", "--env", "staging"]);
} else if (target === "pr") {
  const n = Number(arg);
  if (!Number.isInteger(n) || n <= 0) throw new Error("pr <number> required");
  const name = `courant-pr-${n}`;
  const url = `https://courant--pr-${n}.review.${REVIEW_ZONE}`;
  // D1 per PR (idempotent).
  const list = JSON.parse(wrangler(["d1", "list", "--json"], { capture: true }));
  let db = list.find((d) => d.name === name);
  if (!db) {
    wrangler(["d1", "create", name]);
    db = JSON.parse(wrangler(["d1", "list", "--json"], { capture: true })).find((d) => d.name === name);
  }
  const st = base.env.staging;
  const cfg = {
    name,
    main: base.main,
    compatibility_date: base.compatibility_date,
    compatibility_flags: base.compatibility_flags,
    assets: base.assets,
    workers_dev: false,
    routes: [{ pattern: `courant--pr-${n}.review.${REVIEW_ZONE}/*`, zone_name: REVIEW_ZONE }],
    d1_databases: [{ binding: "DB", database_name: name, database_id: db.uuid, migrations_dir: "migrations" }],
    r2_buckets: st.r2_buckets,
    send_email: st.send_email,
    vars: { ...st.vars, NEXT_PUBLIC_APP_URL: url, EMAIL_FROM: `Courant PR ${n} <courant@mail.nagara.cloud>` },
    observability: { enabled: true },
  };
  writeFileSync("wrangler.pr.generated.json", JSON.stringify(cfg, null, 2));
  wrangler(["d1", "migrations", "apply", name, "--remote", "--config", "wrangler.pr.generated.json"]);
  wrangler(["d1", "execute", name, "--remote", "--file", "scripts/deploy/seed.sql", "--config", "wrangler.pr.generated.json"]);
  build(cfg.vars);
  const sf = secretsFile({ BETTER_AUTH_SECRET: randomBytes(32).toString("base64url") });
  try {
    wrangler(["deploy", "--config", "wrangler.pr.generated.json", "--secrets-file", sf, `--message=pr-${n}-${process.env.GIT_SHA ?? "manual"}`]);
  } finally { rmSync(sf, { force: true }); }
  if (!(await health(url))) process.exit(1);
  console.log(`PREVIEW_URL=${url}`);
} else if (target === "pr-delete") {
  const n = Number(arg);
  if (!Number.isInteger(n) || n <= 0) throw new Error("pr-delete <number> required");
  const name = `courant-pr-${n}`;
  try { wrangler(["delete", "--name", name, "--force"]); } catch (e) { console.log(`worker ${name}: ${e.message}`); }
  try { wrangler(["d1", "delete", name, "--skip-confirmation"]); } catch (e) { console.log(`d1 ${name}: ${e.message}`); }
} else if (target === "prod-candidate") {
  build(base.vars);
  wrangler(["versions", "upload", `--message=prod-candidate-${process.env.GIT_SHA ?? "manual"}`, "--tag", "prod-candidate"]);
  console.log("NOT deployed. Promote: npx wrangler versions deploy <version-id>@100 -y (see CUTOVER.md)");
} else {
  console.error("usage: deploy.mjs staging | services-staging | pr <n> | pr-delete <n> | prod-candidate [--skip-build]");
  process.exit(2);
}
