"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/trpc/client";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { FeaturedVideoCard } from "../components/featured-video-card";

interface FeaturedVideoSectionProps {
  userId: string;
}

/**
 * Channel page — Home tab featured video (channel-page.json "Video" group at
 * x 255 y 586, 1120×250): the channel's latest video as a 540×250 cover with
 * title/description/views beside it. Hidden on mobile (panel 11 has no
 * featured block).
 */
export const FeaturedVideoSection = ({ userId }: FeaturedVideoSectionProps) => {
  return (
    <Suspense fallback={<FeaturedVideoSectionSkeleton />}>
      <ErrorBoundary
        fallback={
          <div className="py-8 text-center text-sm text-muted-foreground">
            Something went wrong
          </div>
        }
      >
        <FeaturedVideoSectionSuspense userId={userId} />
      </ErrorBoundary>
    </Suspense>
  );
};

const FeaturedVideoSectionSkeleton = () => {
  return (
    <div className="hidden lg:flex gap-8 min-w-0">
      <Skeleton className="w-[540px] h-[250px] rounded-[14px] shrink-0" />
      <div className="flex-1 min-w-0 flex flex-col pt-[17px] pb-[15px]">
        <Skeleton className="h-[34px] w-2/3" />
        <Skeleton className="mt-[10px] h-[22px] w-full" />
        <Skeleton className="h-[22px] w-4/5" />
        <Skeleton className="h-[22px] w-3/5" />
        <Skeleton className="mt-auto h-[22px] w-[140px]" />
      </div>
    </div>
  );
};

const FeaturedVideoSectionSuspense = ({
  userId,
}: FeaturedVideoSectionProps) => {
  const [videos] = trpc.videos.getMany.useSuspenseInfiniteQuery(
    {
      userId,
      limit: 1,
    },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    },
  );

  const featured = videos.pages.flatMap((page) => page.items)[0];

  if (!featured) return null;

  return (
    <div className="hidden lg:block">
      <FeaturedVideoCard video={featured} />
    </div>
  );
};
