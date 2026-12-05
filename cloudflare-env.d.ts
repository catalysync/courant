/// <reference types="@cloudflare/workers-types" />

// Augment the global CloudflareEnv interface (used by @opennextjs/cloudflare's
// getCloudflareContext) with Courant's bindings. Regenerate with `npm run cf-typegen`
// once the D1/KV/RL ids are provisioned in wrangler.jsonc.
interface CloudflareEnv {
  DB: D1Database;
  USER_FILES: R2Bucket;
  CACHE: KVNamespace;
  ASSETS: Fetcher;
  RL_GENERAL: { limit(opts: { key: string }): Promise<{ success: boolean }> };
  /** OpenCode Console API key (Worker secret, set by the owner). AI features degrade gracefully without it. */
  OPENCODE_API_KEY?: string;
  /** Cloudflare Email Service send_email binding (lib/email.ts). Absent in local dev. */
  EMAIL?: { send(message: { from: string; to: string; subject: string; text: string }): Promise<unknown> };
  JOBS?: Queue;
  [key: string]: unknown;
}