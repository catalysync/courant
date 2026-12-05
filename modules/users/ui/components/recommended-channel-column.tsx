"use client";

import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { trpc } from "@/trpc/client";

interface RecommendedChannelColumnProps {
  userId: string;
}

interface RecommendedUser {
  id: string;
  name: string;
  image: string | null;
}

/**
 * Channel page right rail (channel-page.json "Recommended channel" group,
 * x=1579 y=506 w=188 h=260):
 *   header "Recommended channel" Muli-Regular 16 #c2c2c2 (h=20)
 *   three "User" rows, 80px pitch (y=50/130/210): oval 50×50 (image fill) +
 *   name Muli-Bold 18 #ffffff/#19202c at x=70 y=14 (20px right of the
 *   avatar, vertically centered in the 50px row)
 *
 * Names/avatars come from the platform's real channels: the freshest
 * public videos' authors, deduped, minus the channel being viewed.
 */
export const RecommendedChannelSection = ({ userId }: RecommendedChannelColumnProps) => {
  return (
    <Suspense fallback={<RecommendedChannelSectionSkeleton />}>
      <ErrorBoundary
        fallback={
          <div className="py-8 text-center text-sm text-muted-foreground">
            Something went wrong
          </div>
        }
      >
        <RecommendedChannelSectionSuspense userId={userId} />
      </ErrorBoundary>
    </Suspense>
  );
};

const RecommendedChannelSectionSkeleton = () => (
  <div className="w-[188px]">
    <Skeleton className="h-5 w-full" />
    <div className="mt-[30px] flex flex-col gap-[30px]">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="flex items-center gap-5">
          <Skeleton className="h-[50px] w-[50px] rounded-full" />
          <Skeleton className="h-[23px] w-24" />
        </div>
      ))}
    </div>
  </div>
);

const RecommendedChannelSectionSuspense = ({
  userId,
}: RecommendedChannelColumnProps) => {
  const [{ items }] = trpc.videos.getMany.useSuspenseQuery({ limit: 18 });

  const seen = new Set<string>([userId]);
  const recommended: RecommendedUser[] = [];
  for (const video of items) {
    if (seen.has(video.user.id)) continue;
    seen.add(video.user.id);
    recommended.push({
      id: video.user.id,
      name: video.user.name,
      image: video.user.image,
    });
    if (recommended.length === 3) break;
  }

  if (recommended.length === 0) return null;

  return (
    <div className="w-[188px]">
      <h2 className="text-[16px] leading-5 font-normal text-[#c2c2c2]">
        Recommended channel
      </h2>
      <div className="mt-[30px] flex flex-col gap-[30px]">
        {recommended.map((channel) => (
          <RecommendedChannelRow key={channel.id} channel={channel} />
        ))}
      </div>
    </div>
  );
};

const RecommendedChannelRow = ({ channel }: { channel: RecommendedUser }) => (
  <Link
    prefetch
    href={`/users/${channel.id}`}
    className="flex h-[50px] items-center gap-5"
  >
    <UserAvatar
      imageUrl={channel.image}
      name={channel.name}
      className="h-[50px] w-[50px] shrink-0"
    />
    <span className="truncate text-[18px] leading-[23px] font-bold text-foreground">
      {channel.name}
    </span>
  </Link>
);
