#!/usr/bin/env node
// Extract a poster frame (~10% of duration, min 2s) from every inventory video
// into public/seed-thumbnails/. Verticals are scaled to 360px wide (9:16 posters),
// wides to 640px wide (16:9 posters). Deterministic slugs from the source filename
// so scripts/seed-content.ts can reference /seed-thumbnails/<slug>.jpg.
//
//   node scripts/extract-thumbnails.mjs          # write public/seed-thumbnails + manifest.json
//   node scripts/extract-thumbnails.mjs --json  # emit the manifest JSON only (no writes)
//
// One-off manual CLI pattern (same output as this script, for a single file):
//   ffmpeg -y -ss <seek> -i <IN> -frames:v 1 -vf "scale=360:-2" -q:v 3 public/seed-thumbnails/<slug>.jpg
//   ffmpeg -y -ss <seek> -i <IN> -frames:v 1 -vf "scale=640:-2" -q:v 3 public/seed-thumbnails/<slug>.jpg
// where <seek> = max(2, duration * 0.1) seconds (ffprobe -show_entries format=duration).
//
// The multi-`-vf` command sketch from the task brief is not valid ffmpeg (only the
// last -vf wins), so this script uses the single-filter equivalent above.
//
// Requires ffmpeg + ffprobe on PATH. No npm dependencies.

import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, basename, join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);

const SHORTS_DIR = resolve(process.env.HOME, "Downloads");
const WIDE_DIR = resolve(process.env.HOME, "Documents/code");

// ---------------------------------------------------------------------------
// Inventory — from my own ls + ffprobe enumeration (Nov 18 2026), NOT the
// earlier summary. Dedup rules applied (documented in scripts/seed-content.ts):
//   - "name (1).mp4" byte-identical copies of "name.mp4"        -> kept one
//   - same duration, different encode (-14lufs vs plain)         -> kept -14lufs
//   - same duration, revision pair (gradient-descent v1/v2)     -> kept v2
//   - distinct durations (captcha v1 175.8s vs v3 200.7s)       -> kept both
// ---------------------------------------------------------------------------

// Vertical shorts in ~/Downloads (2160x3840 unless noted).
const SHORTS = [
  // Software engineering explainers (eng-*)
  "eng-compression-4k-14lufs.mp4",
  "eng-containers-4k-14lufs.mp4",
  "eng-db-indexes-4k-14lufs.mp4",
  "eng-deploys-config-4k.mp4",
  "eng-dns-4k-14lufs.mp4",
  "eng-garbage-collection-4k.mp4",
  "eng-git-internals-4k-14lufs.mp4",
  "eng-hashing-4k.mp4",
  "eng-load-balancing-4k.mp4",
  "eng-message-queues-4k.mp4",
  "eng-numbers-break-4k.mp4",
  "eng-observability-4k.mp4",
  "eng-race-conditions-4k-14lufs.mp4",
  "eng-rate-limiting-4k-14lufs.mp4",
  "eng-regex-4k.mp4",
  "eng-replication-4k.mp4",
  "eng-retries-idempotency-4k.mp4",
  "eng-search-engines-4k.mp4",
  "eng-time-4k-14lufs.mp4",
  "eng-tls-https-4k.mp4",
  // Hardware / gadget explainers (riso-*)
  "riso-bigger-batteries-4k.mp4",
  "riso-camera-lidar-radar-4k.mp4",
  "riso-cheap-vs-3m-car-4k.mp4",
  "riso-cpu-gpu-npu-4k.mp4",
  "riso-euv-machine-4k.mp4",
  "riso-fake-iphone-caught-4k.mp4",
  "riso-floppy-save-icon-4k.mp4",
  "riso-nanometres-lie-4k.mp4",
  "riso-painted-wall-camera-car-4k.mp4",
  "riso-press-send-4k.mp4",
  "riso-transistor-most-made-4k.mp4",
  "riso-wifi-slow-at-night-4k.mp4",
  // GTA 6 (gta6-*)
  "gta6-short-212gb-4k-14lufs.mp4",
  "gta6-short-cdn-4k.mp4",
  "gta6-short-crowds-4k-14lufs.mp4",
  "gta6-short-economics-4k-14lufs.mp4",
  "gta6-short-looks-real-4k-14lufs.mp4",
  "gta6-short-map-size-4k-14lufs.mp4",
  "gta6-short-v2-4k-14lufs.mp4",
  // Apple 2026 lineup (apple26-*)
  "apple26-airpods-max2-five-years-4k.mp4",
  "apple26-airtag2-range-tested-4k.mp4",
  "apple26-homeview-knows-you-4k.mp4",
  "apple26-ipad-mini-screen-speaker-4k.mp4",
  "apple26-iphone18pro-cooling-4k.mp4",
  "apple26-iphone18pro-reference-photo-4k.mp4",
  "apple26-iphone18pro-toughness-4k.mp4",
  "apple26-macbook-neo-599-tradeoffs-4k.mp4",
  "apple26-watch-s12-ceramic-4k.mp4",
  "apple26-watch-ultra4-three-days-4k.mp4",
  // Silicon / chips (ps-*)
  "ps-asml-euv-machine-4k.mp4",
  "ps-chip-from-sand-4k.mp4",
  "ps-cpu-gpu-npu-one-chip-4k.mp4",
  "ps-nanometre-node-lie-4k.mp4",
  "ps-transistor-most-made-object-4k.mp4",
  "ps-vivo-zeiss-teleconverter-4k.mp4",
  // SQL injection series (sqli-*)
  "sqli-a-5-things-pixel-4k.mp4",
  "sqli-b-5-levels-pixel-4k.mp4",
  "sqli-c-10-tripups-pixel-4k.mp4",
  "sqli-d-older-than-apps-pixel-4k.mp4",
  "sqli-e-data-vs-commands-pixel-4k.mp4",
  "sqli-f-null-quirk-pixel-4k.mp4",
  // Machine learning
  "gradient-descent-v2-4k.mp4",
  // Security & misc tech shorts
  "captcha-evolution-pixel-short-4k.mp4",
  "captcha-evolution-pixel-short-v3-4k.mp4",
  "discord-rust-short-4k.mp4",
  "cct-o4-pony-gen7-cost-4k.mp4",
  "poster-nvidia-ceo-4k-14lufs.mp4",
  "money-insta360-4k-14lufs.mp4",
  "tech-alarm-clocks-5-4k.mp4",
  "subnet-04-4k.mp4",
  // AI-generated test clips (704x1280, ~5s; distinct prompts kept)
  "ElevenLabs_video_flux-3-max_First-person sh_2026-11-06T11_11_59.mp4",
  "ElevenLabs_video_flux-3-max_Flat 2D cel ani_2026-11-06T11_08_47.mp4",
  "ElevenLabs_video_flux-3-max_Steady handheld_2026-11-06T10_53_08.mp4",
];

// Wide explainers in ~/Documents/code. Revisions of the same cut deduped
// (networking-v2-final == networking-v2-2k at 162.54s; osi-5min-1080p ==
// osi-5min-v2 at 316.75s; osi-packet-journey ~= osi-v4 at ~216.2s).
const WIDES = [
  "osi-5min-v2.mp4",
  "osi-v3-final.mp4",
  "osi-v4-1080p.mp4",
  "networking-threejs-1080p.mp4",
  "networking-v2-2k.mp4",
];

// Wide videos that actually live in ~/Downloads (found by my enumeration;
// only linux-netsec + Notes were in the earlier summary, boksmart was missed).
const WIDES_IN_DOWNLOADS = [
  "linux-netsec-pixel-v1-4k-14lufs.mp4", // 3840x2160, 12:28
  "Notes.webm",                           // 3840x2160, 4:26
  "boksmart-pr1705-089c2960.mp4",         // 1920x1080, 7:23
];

const OUT_DIR = resolve("public/seed-thumbnails");

function slug(name) {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/\s*\(\d+\)$/, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

async function probe(path) {
  const { stdout } = await exec("ffprobe", [
    "-v", "quiet",
    "-select_streams", "v:0",
    "-show_entries", "stream=width,height:format=duration",
    "-of", "json",
    path,
  ]);
  const data = JSON.parse(stdout);
  const stream = data.streams?.[0] ?? {};
  return {
    width: stream.width ?? 0,
    height: stream.height ?? 0,
    duration: Number.parseFloat(data.format?.duration ?? "0"),
  };
}

async function main() {
  const jsonOnly = process.argv.includes("--json");
  const manifest = {};

  const entries = [
    ...SHORTS.map((file) => ({ file, dir: SHORTS_DIR, kind: "short" })),
    ...WIDES.map((file) => ({ file, dir: WIDE_DIR, kind: "wide" })),
    ...WIDES_IN_DOWNLOADS.map((file) => ({ file, dir: SHORTS_DIR, kind: "wide" })),
  ];

  if (!jsonOnly) await mkdir(OUT_DIR, { recursive: true });

  for (const { file, dir, kind } of entries) {
    const src = join(dir, file);
    const s = slug(file);
    let meta;
    try {
      meta = await probe(src);
    } catch {
      console.error(`! missing: ${src}`);
      continue;
    }

    // Vertical (height > width) -> 360px wide poster; wide -> 640px wide poster.
    const isVertical = meta.height > meta.width;
    const targetWidth = isVertical || kind === "short" ? 360 : 640;
    // Poster seek point: 10% of duration, but at least 2s in (skips black lead-ins).
    const at = Math.max(2, meta.duration * 0.1);
    const out = `${s}.jpg`;
    const outPath = join(OUT_DIR, out);

    if (!jsonOnly) {
      await exec("ffmpeg", [
        "-y",
        "-ss", String(at),
        "-i", src,
        "-frames:v", "1",
        "-vf", `scale=${targetWidth}:-2`,
        "-q:v", "3",
        outPath,
      ]);
      console.log(`✓ ${out} (${meta.width}x${meta.height}, ${Math.round(meta.duration)}s, @${at.toFixed(1)}s)`);
    }
    manifest[s] = {
      file: basename(file),
      dir,
      kind,
      width: meta.width,
      height: meta.height,
      duration: Math.round(meta.duration),
      vertical: isVertical,
      thumbUrl: `/seed-thumbnails/${out}`,
    };
  }

  if (jsonOnly) {
    console.log(JSON.stringify(manifest, null, 2));
  } else {
    await writeFile(join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
    console.log(`\nWrote ${Object.keys(manifest).length} thumbnails + manifest to ${OUT_DIR}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
