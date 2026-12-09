#!/usr/bin/env node
// Staging and previews sit behind Cloudflare Access; send the service token when present.
const accessHeaders = process.env.CF_ACCESS_CLIENT_ID
  ? { "CF-Access-Client-Id": process.env.CF_ACCESS_CLIENT_ID, "CF-Access-Client-Secret": process.env.CF_ACCESS_CLIENT_SECRET ?? "" }
  : {};
// Smoke test of a deployed Courant (staging or a PR preview). No dependencies; Node 20+.
//   node scripts/deploy/smoke.mjs https://staging.courant.nagara.cloud
// Checks: public pages, health, tRPC (D1 read), and the auth flow (sign up -> session -> sign out -> sign in)
// with a throwaway smoke-<timestamp>@courant.test account. Never point it at production.
const base = (process.argv[2] ?? "").replace(/\/$/, "");
if (!/^https:\/\//.test(base) || /^https:\/\/courant\.nagara\.cloud$/.test(base)) {
  console.error("usage: smoke.mjs <https staging/preview url> (not production)");
  process.exit(2);
}
let failed = 0;
const ok = (name, cond, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${extra ? `  ${extra}` : ""}`);
  if (!cond) failed++;
};
const t = async (path, init = {}) => {
  const t0 = Date.now();
  const r = await fetch(base + path, { redirect: "manual", ...init, headers: { origin: base, ...accessHeaders, ...(init.headers ?? {}) } });
  return { r, ms: Date.now() - t0, body: await r.text() };
};

for (const p of ["/", "/feed/trending", "/sign-in", "/sign-up", "/forgot-password", "/about", "/docs", "/search?query=test", "/robots.txt", "/sitemap.xml"]) {
  const { r, ms } = await t(p);
  ok(`GET ${p}`, r.status === 200, `${r.status} ${ms}ms`);
}
{
  const { r, body } = await t("/api/health");
  ok("GET /api/health", r.status === 200 && body.includes('"ok":true'), `${r.status}`);
}
{
  const { r, body } = await t("/api/trpc/categories.getMany?input=" + encodeURIComponent("{}"));
  let n = -1;
  try { n = JSON.parse(body).result.data.length ?? JSON.parse(body).result.data.json.length; } catch {}
  ok("tRPC categories.getMany (D1 read)", r.status === 200 && n > 0, `${r.status} categories=${n}`);
}
{
  const { r, body } = await t("/robots.txt");
  ok("robots.txt points at this host", body.includes(new URL(base).host), r.status);
}

// Auth flow
const email = `smoke-${Date.now()}@courant.test`, password = `Smoke-${Math.random().toString(36).slice(2)}-Aa1!`;
const json = (o) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(o) });
const cookieOf = (r) => (r.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
let cookie = "";
{
  const { r, body } = await t("/api/auth/sign-up/email", json({ email, password, name: "Smoke Test" }));
  cookie = cookieOf(r);
  ok("auth sign-up", r.status === 200 && body.includes(email), `${r.status}`);
}
{
  const { r, body } = await t("/api/auth/get-session", { headers: { cookie } });
  ok("auth session after sign-up", r.status === 200 && body.includes(email), `${r.status}`);
}
{
  const { r } = await t("/api/auth/sign-out", { method: "POST", headers: { cookie, "content-type": "application/json" }, body: "{}" });
  ok("auth sign-out", r.status === 200, `${r.status}`);
}
{
  const { r, body } = await t("/api/auth/sign-in/email", json({ email, password }));
  cookie = cookieOf(r);
  ok("auth sign-in", r.status === 200 && body.includes(email), `${r.status}`);
}
{
  const { r } = await t("/studio", { headers: { cookie } });
  ok("GET /studio signed in", r.status === 200, `${r.status}`);
}
{
  const { r, body } = await t("/api/auth/request-password-reset", json({ email, redirectTo: "/reset-password" }));
  ok("password reset request (email path)", r.status === 200, `${r.status} ${body.slice(0, 80)}`);
}
console.log(failed ? `SMOKE FAILED (${failed})` : "SMOKE OK");
process.exit(failed ? 1 : 0);
