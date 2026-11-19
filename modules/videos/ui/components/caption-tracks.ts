import { useMemo } from "react";

import { trpc } from "@/trpc/client";

export const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  es: "Spanish",
  fr: "French",
  pt: "Portuguese",
  de: "German",
  hi: "Hindi",
  ar: "Arabic",
  zh: "Chinese",
  ja: "Japanese",
  ko: "Korean",
};

export interface CaptionCue {
  start: number;
  end: number;
  text: string;
}

export interface CaptionTrack {
  language: string;
  label: string;
  /** Timed cues for the on-video overlay, or null when the track has no usable timing. */
  cues: CaptionCue[] | null;
}

interface Line {
  start: number | null;
  text: string;
}

// "mm:ss text", "[mm:ss] text", "hh:mm:ss text" (hours optional).
const TIMESTAMP = /^\[?(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\]?[\s.\-)]*(.*)$/;
const DEFAULT_CUE_SECONDS = 4;

function parseLines(text: string): Line[] {
  const out: Line[] = [];
  for (const raw of text.split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(TIMESTAMP);
    if (m) {
      const start = (m[1] ? parseInt(m[1], 10) * 3600 : 0) + parseInt(m[2], 10) * 60 + parseInt(m[3], 10);
      out.push({ start, text: (m[4] ?? "").trim() });
    } else {
      out.push({ start: null, text: line });
    }
  }
  return out;
}

/** Turn timed lines into cues. Untimed lines join the cue above them. Null when nothing is timed. */
function toCues(lines: Line[]): CaptionCue[] | null {
  const starts: { start: number; text: string }[] = [];
  for (const line of lines) {
    if (line.start !== null) starts.push({ start: line.start, text: line.text });
    else if (starts.length) starts[starts.length - 1].text += ` ${line.text}`;
  }
  if (!starts.length) return null;
  starts.sort((a, b) => a.start - b.start);
  return starts.map((cue, i) => {
    const next = starts.slice(i + 1).find((c) => c.start > cue.start);
    return {
      start: cue.start,
      end: next ? next.start : cue.start + DEFAULT_CUE_SECONDS,
      text: cue.text,
    };
  });
}

/**
 * Borrow timing for a translation that has none: only when the English source is fully timed
 * and the translation keeps the same number of lines, line i takes English line i's start.
 */
function borrowTiming(lines: Line[], englishTimeline: Line[]): CaptionCue[] | null {
  if (!englishTimeline.length || englishTimeline.some((l) => l.start === null)) return null;
  if (lines.length !== englishTimeline.length) return null;
  return toCues(lines.map((line, i) => ({ start: englishTimeline[i].start, text: line.text })));
}

/** Parse one transcript text into a caption track. Exported for tests. */
export function buildCaptionTracks(
  rows: { language: string; text: string | null | undefined }[],
): CaptionTrack[] {
  const byLanguage = new Map(rows.map((r) => [r.language, r.text ?? ""]));
  const englishTimeline = parseLines(byLanguage.get("en") ?? "");

  return rows
    .map((row) => {
      const lines = parseLines(row.text ?? "");
      const cues =
        toCues(lines) ?? (row.language === "en" ? null : borrowTiming(lines, englishTimeline));
      return { language: row.language, label: LANGUAGE_NAMES[row.language] ?? row.language, cues };
    })
    .sort((a, b) => {
      if (a.language === "en") return -1;
      if (b.language === "en") return 1;
      return a.label.localeCompare(b.label);
    });
}

/** Subtitle tracks for a video, from the transcripts already stored per language. */
export function useCaptionTracks(videoId: string, enabled: boolean): CaptionTrack[] {
  const { data: available } = trpc.ai.getTranscripts.useQuery({ videoId }, { enabled });
  const languages = useMemo(() => (available ?? []).map((t) => t.language), [available]);
  const results = trpc.useQueries((t) =>
    languages.map((language) => t.ai.getTranscript({ videoId, language })),
  );

  return useMemo(() => {
    const rows = languages.map((language, i) => ({
      language,
      text: results[i]?.data?.text ?? null,
    }));
    return buildCaptionTracks(rows);
    // `results` is a fresh array per render; the query data inside it is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [languages, results.map((r) => r.data?.text).join("\u0000")]);
}
