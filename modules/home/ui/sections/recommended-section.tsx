"use client";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { HomeShelf, HomeShelfSkeleton } from "../components/home-shelf";
import { HomeVideoCardWide } from "../components/home-video-card-wide";
import { HOME_TRENDING_LIMIT } from "@/modules/home/types";
import { trpc } from "@/trpc/client";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import Link from "next/link";
import { VideoIcon } from "lucide-react";

/**
 * "Recommended" section (home artboard, y=443): three 540px wide cards,
 * header "Recommended" Muli-Bold 26, no avatar, no subscribe, no arrows in
 * artboard but arrows positioned at the right side of the header (same as
 * other shelves).
 */
export const RecommendedSection = () => {
  return (
    <Suspense fallback={<HomeShelfSkeleton cards={3} cardWidth={540} coverHeight={250} />}>
      <ErrorBoundary
        fallback={
          <div className="py-8 text-center text-sm text-muted-foreground">
            Something went wrong
          </div>
        }
      >
        <RecommendedSectionSuspense />
      </ErrorBoundary>
    </Suspense>
  );
};

const RecommendedSectionSuspense = () => {
  const [{ items }] = trpc.videos.getManyTrending.useSuspenseQuery({
    limit: HOME_TRENDING_LIMIT,
  });

  if (items.length === 0) {
    return (
      <EmptyState
        icon={VideoIcon}
        title="No videos yet"
        description="Be the first to publish — or explore Trending."
        action={
          <Button asChild variant="secondary">
            <Link href="/feed/trending">Browse trending</Link>
          </Button>
        }
      />
    );
  }

  return (
    <HomeShelf title="Recommended">
      {items.slice(0, 3).map((video) => (
        <HomeVideoCardWide key={video.id} video={video} />
      ))}
    </HomeShelf>
  );
};