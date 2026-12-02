import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { TRPCError } from "@trpc/server";

import {
  AI_UNAVAILABLE_MESSAGE,
  chat,
  DEFAULT_CHAT_MODEL,
  embed as openCodeEmbed,
  type AiFailure,
  type OpenCodeEnv,
} from "@/lib/opencode-client";

/**
 * AI helpers backed by the OpenCode Console inference API (Workers AI was retired on 2026-12-01).
 * The key is read only from env.OPENCODE_API_KEY (a Worker secret). When it is missing or the
 * upstream fails, callers get a TRPCError SERVICE_UNAVAILABLE ("AI temporarily unavailable"),
 * never an unhandled crash.
 */

const TEXT_MODEL = process.env.AI_TEXT_MODEL ?? DEFAULT_CHAT_MODEL;
/** Embedding model + dimensions; stored with each row so vectors from other models are never mixed. */
export const EMBED_MODEL = process.env.AI_EMBED_MODEL ?? "text-embedding-3-small";
const EMBED_DIMENSIONS = 768;
const USER_AGENT = "courant/1.0";

function getEnv(): OpenCodeEnv {
  let key: string | undefined;
  try {
    const ctx = getCloudflareContext();
    const v = (ctx?.env as Record<string, unknown> | undefined)?.OPENCODE_API_KEY;
    if (typeof v === "string") key = v;
  } catch {
    /* not running inside the Workers runtime */
  }
  return { OPENCODE_API_KEY: key ?? process.env.OPENCODE_API_KEY };
}

function unavailable(f: AiFailure): never {
  console.error("ai_unavailable", f.code, f.status ?? "", f.detail ?? "");
  throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: AI_UNAVAILABLE_MESSAGE });
}

export async function generateText(system: string, prompt: string): Promise<string> {
  const result = await chat(
    getEnv(),
    [
      { role: "system", content: system },
      { role: "user", content: prompt },
    ],
    // deepseek-v4.1-flash is a reasoning model: leave room beyond the visible answer.
    { model: TEXT_MODEL, maxTokens: 2048, userAgent: USER_AGENT, timeoutMs: 30_000 },
  );
  if (result.ok === false) unavailable(result);
  return result.text.trim();
}

/**
 * Image generation is not available: the previous Workers AI model (flux-1-schnell) is retired and no
 * OpenCode image model has been approved. Fails with "AI temporarily unavailable".
 */
export async function generateImage(_prompt: string): Promise<Uint8Array> {
  throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: AI_UNAVAILABLE_MESSAGE });
}

/** Embed a single text into a vector. Throws TRPCError SERVICE_UNAVAILABLE when AI is unavailable. */
export async function embed(text: string): Promise<number[]> {
  const result = await openCodeEmbed(getEnv(), text, {
    model: EMBED_MODEL,
    dimensions: EMBED_DIMENSIONS,
    userAgent: USER_AGENT,
  });
  if (result.ok === false) unavailable(result);
  return result.vectors[0];
}

function parseJson<T>(raw: string): T | null {
  const cleaned = raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try to salvage the first {...} block.
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) {
      try {
        return JSON.parse(m[0]) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/** Generate chapter markers from title/description/transcript. */
export async function generateChapters(input: {
  title: string;
  description?: string | null;
  transcript?: string | null;
}): Promise<{ title: string; startSec: number }[]> {
  const prompt = `Break the following video into chapters (max 10). Return JSON only:
{"chapters":[{"title":"...","start":seconds}]}

Title: ${input.title}
Description: ${input.description ?? ""}
Transcript (may be empty): ${(input.transcript ?? "").slice(0, 4000)}`;

  const raw = await generateText(
    "You are a video chapter generator. Return valid JSON only, no commentary.",
    prompt,
  );
  const parsed = parseJson<{ chapters?: { title: string; start: number }[] }>(raw);
  const chapters = (parsed?.chapters ?? [])
    .filter((c) => typeof c.title === "string" && Number.isFinite(c.start))
    .map((c) => ({ title: c.title.slice(0, 100), startSec: Math.max(0, Math.round(c.start)) }))
    .slice(0, 10);
  return chapters;
}

/** Lightweight content moderation (fail-open). Returns flagged=false on any error. */
export async function moderateText(
  text: string,
): Promise<{ flagged: boolean; reason: string | null }> {
  try {
    const raw = await generateText(
      "You are a content moderator. Judge whether text violates basic rules (hate, harassment, spam, explicit sexual content, threats). Return JSON only: {\"flagged\": boolean, \"reason\": string or null}.",
      text.slice(0, 2000),
    );
    const parsed = parseJson<{ flagged?: boolean; reason?: string | null }>(raw);
    return {
      flagged: parsed?.flagged === true,
      reason: typeof parsed?.reason === "string" ? parsed.reason : null,
    };
  } catch {
    return { flagged: false, reason: null };
  }
}