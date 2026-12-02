// opencode-client.ts — tiny, dependency-free OpenCode Console client for Cloudflare Workers.
// Docs: https://opencode.ai/docs/console/api/inference  (researched 2026-12-02)
//
// - The key comes ONLY from env.OPENCODE_API_KEY (a Worker secret the owner sets). Never hard-code it.
// - Every call returns a result object. It never throws, so a missing key, a timeout or an
//   upstream error turns into { ok: false, ... } and the route can show "AI temporarily unavailable".
// - Retries 429 / 5xx / network errors with exponential backoff + jitter, honouring Retry-After.
// - Copy this file into a Worker repo as-is; it uses only fetch, AbortController and setTimeout.

export const OPENCODE_BASE_URL = "https://opencode.ai/inference";
export const DEFAULT_CHAT_MODEL = "deepseek-v4.1-flash"; // $0.12 in / $0.48 out per 1M, native chat-completions
export const FALLBACK_CHAT_MODEL = "glm-5.3-flash"; // $0.15 / $0.50, native chat-completions
export const AI_UNAVAILABLE_MESSAGE = "AI temporarily unavailable";

export interface OpenCodeEnv {
  OPENCODE_API_KEY?: string;
}

export type ChatRole = "system" | "user" | "assistant";
export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatOptions {
  model?: string;
  /** Tried once if the main model fails with a retryable error after all retries. */
  fallbackModel?: string | null;
  maxTokens?: number;
  temperature?: number;
  /** Ask for a JSON object back (OpenAI response_format). */
  json?: boolean;
  /** Per-attempt timeout in ms. Default 20000. */
  timeoutMs?: number;
  /** Retries after the first attempt. Default 2. */
  retries?: number;
  /** Sent as User-Agent; name your app. */
  userAgent?: string;
  signal?: AbortSignal;
}

export type AiErrorCode =
  | "missing_key" // OPENCODE_API_KEY not set
  | "unauthorized" // 401: revoked / expired key
  | "forbidden" // 403: key lacks Models:Request, or a free-tier model was used outside OpenCode
  | "rate_limited" // 429 after retries
  | "upstream" // 5xx after retries
  | "timeout"
  | "network"
  | "bad_request" // other 4xx (bad model id, payload too large...)
  | "bad_response"; // 200 but unparseable / empty

export interface AiFailure {
  ok: false;
  code: AiErrorCode;
  /** Safe to show to end users. */
  message: string;
  /** For logs only (never contains the key). */
  detail?: string;
  status?: number;
}

export interface ChatSuccess {
  ok: true;
  text: string;
  model: string;
  usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
}

export type ChatResult = ChatSuccess | AiFailure;

export interface EmbedSuccess {
  ok: true;
  vectors: number[][];
  model: string;
  usage?: { prompt_tokens?: number; total_tokens?: number; cost?: number };
}
export type EmbedResult = EmbedSuccess | AiFailure;

function fail(code: AiErrorCode, detail?: string, status?: number): AiFailure {
  return { ok: false, code, message: AI_UNAVAILABLE_MESSAGE, detail, status };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function backoffMs(attempt: number, retryAfter: string | null): number {
  if (retryAfter) {
    const s = Number(retryAfter);
    if (Number.isFinite(s) && s >= 0) return Math.min(s * 1000, 10_000);
    const d = Date.parse(retryAfter);
    if (!Number.isNaN(d)) return Math.min(Math.max(d - Date.now(), 0), 10_000);
  }
  const base = 500 * 2 ** attempt; // 500, 1000, 2000...
  return Math.min(base + Math.random() * 250, 8_000);
}

/** POST JSON with timeout + retry. Returns parsed JSON or an AiFailure. */
async function postJson(
  env: OpenCodeEnv,
  path: string,
  body: unknown,
  opts: { timeoutMs: number; retries: number; userAgent: string; signal?: AbortSignal },
): Promise<{ ok: true; data: any } | AiFailure> {
  const key = env.OPENCODE_API_KEY?.trim();
  if (!key) return fail("missing_key", "OPENCODE_API_KEY is not set");

  let last: AiFailure = fail("network", "no attempt made");
  for (let attempt = 0; attempt <= opts.retries; attempt++) {
    if (opts.signal?.aborted) return fail("timeout", "aborted by caller");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort("timeout"), opts.timeoutMs);
    const onAbort = () => ctrl.abort("caller");
    opts.signal?.addEventListener("abort", onAbort, { once: true });
    let retryAfter: string | null = null;
    try {
      const res = await fetch(OPENCODE_BASE_URL + path, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "User-Agent": opts.userAgent,
        },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      if (res.ok) {
        try {
          return { ok: true, data: await res.json() };
        } catch (e) {
          return fail("bad_response", `invalid JSON: ${String(e)}`, res.status);
        }
      }
      const text = (await res.text().catch(() => "")).slice(0, 500);
      if (res.status === 401) return fail("unauthorized", text, 401);
      if (res.status === 403) return fail("forbidden", text, 403);
      if (res.status === 429) {
        retryAfter = res.headers.get("retry-after");
        last = fail("rate_limited", text, 429);
      } else if (res.status >= 500) {
        retryAfter = res.headers.get("retry-after");
        last = fail("upstream", text, res.status);
      } else {
        return fail("bad_request", text, res.status); // other 4xx: retrying will not help
      }
    } catch (e) {
      last = ctrl.signal.aborted && ctrl.signal.reason === "timeout"
        ? fail("timeout", `no response in ${opts.timeoutMs}ms`)
        : opts.signal?.aborted
          ? fail("timeout", "aborted by caller")
          : fail("network", String(e));
      if (opts.signal?.aborted) return last;
    } finally {
      clearTimeout(timer);
      opts.signal?.removeEventListener("abort", onAbort);
    }
    if (attempt < opts.retries) await sleep(backoffMs(attempt, retryAfter));
  }
  return last;
}

const RETRYABLE: AiErrorCode[] = ["rate_limited", "upstream", "timeout", "network", "bad_response"];

/** OpenAI-compatible chat completion via https://opencode.ai/inference/openai/v1/chat/completions */
export async function chat(env: OpenCodeEnv, messages: ChatMessage[], options: ChatOptions = {}): Promise<ChatResult> {
  const model = options.model ?? DEFAULT_CHAT_MODEL;
  const fallback = options.fallbackModel === undefined ? FALLBACK_CHAT_MODEL : options.fallbackModel;
  const transport = {
    timeoutMs: options.timeoutMs ?? 20_000,
    retries: options.retries ?? 2,
    userAgent: options.userAgent ?? "nagara-worker/1.0",
    signal: options.signal,
  };

  const run = async (m: string): Promise<ChatResult> => {
    const body: Record<string, unknown> = {
      model: m,
      messages,
      max_tokens: options.maxTokens ?? 1024,
      stream: false,
    };
    if (options.temperature !== undefined) body.temperature = options.temperature;
    if (options.json) body.response_format = { type: "json_object" };
    const r = await postJson(env, "/openai/v1/chat/completions", body, transport);
    if (r.ok === false) return r;
    const choice = r.data?.choices?.[0];
    const text: unknown = choice?.message?.content;
    if (typeof text !== "string" || text.trim() === "") {
      // Reasoning models can spend the whole budget in reasoning_content; raise maxTokens if this shows up.
      return fail("bad_response", `empty content (finish_reason=${choice?.finish_reason ?? "?"})`);
    }
    return { ok: true, text, model: r.data?.model ?? m, usage: r.data?.usage };
  };

  const first = await run(model);
  if (first.ok === true || !fallback || fallback === model || !RETRYABLE.includes(first.code)) return first;
  const second = await run(fallback);
  return second.ok ? second : first;
}

/** OpenAI-compatible embeddings via https://opencode.ai/inference/openai/v1/embeddings */
export async function embed(
  env: OpenCodeEnv,
  input: string | string[],
  options: { model: string; dimensions?: number; timeoutMs?: number; retries?: number; userAgent?: string; signal?: AbortSignal },
): Promise<EmbedResult> {
  const body: Record<string, unknown> = { model: options.model, input };
  if (options.dimensions) body.dimensions = options.dimensions;
  const r = await postJson(env, "/openai/v1/embeddings", body, {
    timeoutMs: options.timeoutMs ?? 15_000,
    retries: options.retries ?? 2,
    userAgent: options.userAgent ?? "nagara-worker/1.0",
    signal: options.signal,
  });
  if (r.ok === false) return r;
  const rows: any[] = Array.isArray(r.data?.data) ? r.data.data : [];
  const vectors = rows
    .slice()
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .map((d) => d.embedding);
  const expected = Array.isArray(input) ? input.length : 1;
  if (vectors.length !== expected || !vectors.every((v) => Array.isArray(v))) {
    return fail("bad_response", `expected ${expected} float vectors, got ${vectors.length}`);
  }
  return { ok: true, vectors, model: r.data?.model ?? options.model, usage: r.data?.usage };
}

/** Convenience for routes: 503 JSON instead of a crash when AI is down. */
export function aiUnavailableResponse(f: AiFailure): Response {
  return new Response(JSON.stringify({ error: "ai_unavailable", message: f.message, code: f.code }), {
    status: 503,
    headers: { "Content-Type": "application/json", "Retry-After": "60" },
  });
}
