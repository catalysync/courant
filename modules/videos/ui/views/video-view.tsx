"use client";

import { useCallback, useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { SuggestionsSection } from "../sections/suggestions-section";
import { VideoSection } from "../sections/video-section";
import { CommentsSection } from "../sections/comments-section";
import { ChaptersSection } from "../sections/chapters-section";
import { TranscriptSection } from "../sections/transcript-section";
import { VideoSearchSection } from "../sections/video-search-section";
import { VideoActionsRow } from "../components/video-actions-row";
import { ClipButton } from "../components/clip-button";
import { HotspotsOverlay } from "../components/hotspots-overlay";
import { SaveOfflineButton } from "../components/save-offline-button";

interface VideoViewProps {
  videoId: string;
}

const THEATER_KEY = "courant.theater";

export const VideoView = ({ videoId }: VideoViewProps) => {
  // Theater mode hides the side column and widens the page. Remembered per viewer.
  const [theater, setTheater] = useState(false);

  useEffect(() => {
    try {
      setTheater(window.localStorage.getItem(THEATER_KEY) === "1");
    } catch {
      // Storage blocked: default layout.
    }
  }, []);

  const toggleTheater = useCallback(() => {
    const next = !theater;
    setTheater(next);
    try {
      window.localStorage.setItem(THEATER_KEY, next ? "1" : "0");
    } catch {
      // Not persisted; the toggle still works for this visit.
    }
  }, [theater]);

  return (
    <div
      className={cn(
        "flex flex-col mx-auto pt-2.5 px-4 mb-10",
        theater ? "max-w-none" : "max-w-[1700px]",
      )}
    >
      <div className="flex flex-col xl:flex-row gap-6">
        <div className="flex-1 min-w-0">
          <VideoSection
            key={videoId}
            videoId={videoId}
            theaterMode={theater}
            onToggleTheater={toggleTheater}
          />
          <VideoActionsRow videoId={videoId} />
          <SaveOfflineButton videoId={videoId} />
          <HotspotsOverlay videoId={videoId} />
          <ClipButton videoId={videoId} />
          <div className="xl:hidden block mt-4">
            <SuggestionsSection videoId={videoId} isManual />
          </div>
          <VideoSearchSection videoId={videoId} />
          <ChaptersSection videoId={videoId} />
          <TranscriptSection videoId={videoId} />
          <CommentsSection videoId={videoId} />
        </div>
        {theater ? null : (
          <div className="hidden xl:block w-full xl:w-[380px] 2xl:w-[460px] shrink-1">
            <SuggestionsSection videoId={videoId} />
          </div>
        )}
      </div>
    </div>
  );
};
