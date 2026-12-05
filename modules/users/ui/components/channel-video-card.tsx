"use client";

import { formatDistanceToNow } from "date-fns";
import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { formatDuration } from "@/lib/utils";
import { VideoGetManyOutput } from "@/modules/videos/types";

interface ChannelVideoCardProps {
  video: VideoGetManyOutput["items"][number];
  categoryName?: string | null;
}

/**
 * Channel video card (channel-page.json "Video" groups in the
 * "Margaret Phelps videos" grid — 250×200 each):
 *   cover    250×150, radius 14, image fill
 *   badge    47×24, radius 12, solid #000000, "7:36" Muli-Regular 14
 *            #ffffff, 10px off the cover's bottom-right corner
 *   title    Muli-Bold 16 #ffffff/#19202c, 10px below the cover, h=20
 *   meta     Muli-Regular 13 #ffffff/#c2c2c2, 4px below the title, h=16 —
 *            "40k views  ·  4 months ago" left, category right
 * Mobile (panel 11): same frame at full width (288px in the 320px panel).
 */
export const ChannelVideoCard = ({ video, categoryName }: ChannelVideoCardProps) => {
  const compactViews = useMemo(
    () =>
      Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 0 })
        .format(video.viewCount)
        .toLowerCase(),
    [video.viewCount],
  );

  const compactDate = useMemo(
    () => formatDistanceToNow(video.createdAt, { addSuffix: true }),
    [video.createdAt],
  );

  return (
    <div className="w-full md:w-[250px] shrink-0">
      <Link
        prefetch
        href={`/videos/${video.id}`}
        aria-label={video.title}
        className="relative block h-[150px] w-full overflow-hidden rounded-[14px] bg-muted"
      >
        <Image
          src={video.thumbnailUrl ?? "/next.svg"}
          alt={video.title}
          fill
          sizes="(max-width: 768px) 100vw, 250px"
          className="object-cover"
        />
        {/* Time badge — 47×24 black pill, 10px bottom-right inset */}
        <div className="absolute bottom-[10px] right-[10px] flex h-[24px] min-w-[47px] items-center justify-center rounded-[12px] bg-black px-[8px]">
          <span className="text-[14px] leading-[18px] text-white tabular-nums">
            {formatDuration(video.duration)}
          </span>
        </div>
      </Link>
      <Link
        prefetch
        href={`/videos/${video.id}`}
        className="mt-[10px] block truncate text-[16px] font-bold leading-5 text-foreground"
      >
        {video.title}
      </Link>
      <div className="mt-[4px] flex items-baseline justify-between gap-2 text-[13px] leading-4 text-[#c2c2c2] dark:text-white">
        <span className="truncate">
          {compactViews} views&nbsp;&nbsp;&middot;&nbsp;&nbsp;{compactDate}
        </span>
        {categoryName && <span className="shrink-0 truncate">{categoryName}</span>}
      </div>
    </div>
  );
};
