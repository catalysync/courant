"use client";

import { formatDuration } from "@/lib/utils";
import type { VideoShelfItem } from "@/modules/home/types";
import { formatDistanceToNow } from "date-fns";
import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";

interface HomeVideoCardProps {
  video: VideoShelfItem;
}

/**
 * Home feed card, 250px wide — "Dollie Blair" / "Food & Drink" artboard rows.
 *
 * Geometry from design-spec/dark--home-page.json:
 *   cover  250×150, radius 14
 *   title  Muli-Bold 16, 10px below the cover, 20px tall
 *   meta   Muli-Regular 13, 4px below the title — views · date on the left,
 *          channel name right-aligned on the card's right edge
 *   badge  47×24, radius 12, solid #000000, white Muli 14, 10px off the
 *          cover's bottom-right corner
 */
export const HomeVideoCard = ({ video }: HomeVideoCardProps) => {
  const compactViews = useMemo(
    () =>
      Intl.NumberFormat("en", { notation: "compact" }).format(video.viewCount),
    [video.viewCount],
  );

  const compactDate = useMemo(
    () => formatDistanceToNow(new Date(video.createdAt), { addSuffix: true }),
    [video.createdAt],
  );

  return (
    <div className="w-[250px] shrink-0">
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
          sizes="250px"
          className="object-cover"
        />
        <div className="absolute bottom-[10px] right-[10px] flex h-[24px] min-w-[47px] items-center justify-center rounded-[12px] bg-black px-[8px]">
          <span className="text-[14px] leading-none text-white tabular-nums">
            {formatDuration(video.duration)}
          </span>
        </div>
      </Link>
      <Link
        prefetch
        href={`/videos/${video.id}`}
        className="mt-[10px] block truncate text-[16px] leading-5 font-bold text-foreground"
      >
        {video.title}
      </Link>
      <div className="mt-1 flex items-baseline gap-2 text-[13px] leading-4 text-[#c2c2c2] dark:text-white">
        <span className="truncate">
          {compactViews} views &middot; {compactDate}
        </span>
        <Link
          prefetch
          href={`/users/${video.user.id}`}
          className="ml-auto shrink-0 truncate"
        >
          {video.user.name}
        </Link>
      </div>
    </div>
  );
};
