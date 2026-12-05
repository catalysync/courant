"use client";

import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import Image from "next/image";
import { VideoGetManyOutput } from "@/modules/videos/types";
import { formatDuration } from "@/lib/utils";

interface FeaturedVideoCardProps {
  video: VideoGetManyOutput["items"][number];
}

/**
 * Channel page — featured video (channel-page.json "Video" group, desktop artboard):
 * cover 540×250 r14 · time badge 47×24 r12 black · title Muli-Bold 26/34 ·
 * description Muli-Regular 16/22 (4 lines) · views row Muli-Regular 16/22.
 * Dark/white per artboard: title #ffffff/#19202c · desc #ffffff/#000000 ·
 * views #ffffff/#c2c2c2.
 */
export const FeaturedVideoCard = ({ video }: FeaturedVideoCardProps) => {
  const compactViews = Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 0,
  })
    .format(video.viewCount)
    .toLowerCase();

  const compactDate = formatDistanceToNow(video.createdAt, { addSuffix: true });

  return (
    <div className="flex gap-8 min-w-0">
      {/* Cover — 540×250, radius 14 (image fill) */}
      <Link
        prefetch
        href={`/videos/${video.id}`}
        className="relative w-[540px] h-[250px] rounded-[14px] overflow-hidden flex-shrink-0 group"
      >
        <Image
          src={video.thumbnailUrl ?? "/next.svg"}
          alt={video.title}
          fill
          priority
          sizes="540px"
          className="object-cover"
        />
        {/* Time badge — 47×24, r12, black, 10px from cover edges; text 14 white */}
        <div className="absolute bottom-2.5 right-2.5 h-6 min-w-[47px] px-2 rounded-[12px] bg-black flex items-center justify-center">
          <span className="text-white text-sm leading-[18px] tabular-nums">
            {formatDuration(video.duration)}
          </span>
        </div>
      </Link>

      <div className="flex flex-col min-w-0 pt-[17px] pb-[15px]">
        {/* Title — Muli-Bold 26, lh 34, max 2 lines (y 17..85) */}
        <Link prefetch href={`/videos/${video.id}`} className="block">
          <h2 className="text-[26px] font-bold leading-[34px] line-clamp-2 text-foreground">
            {video.title}
          </h2>
        </Link>

        {/* Description — Muli-Regular 16, lh 22, 4 lines (y 95..183, 10px below title) */}
        <p className="mt-[10px] text-base leading-[22px] line-clamp-4 dark:text-white text-black">
          {video.description || "No description provided."}
        </p>

        {/* Views row — Muli-Regular 16, lh 22 (y 213..235, 30px below description) */}
        <p className="mt-auto text-base leading-[22px] text-[#c2c2c2] dark:text-white">
          {compactViews} views&nbsp;&nbsp;&middot;&nbsp;&nbsp;{compactDate}
        </p>
      </div>
    </div>
  );
};
