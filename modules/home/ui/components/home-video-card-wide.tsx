"use client";

import { formatDuration } from "@/lib/utils";
import type { VideoShelfItem } from "@/modules/home/types";
import { formatDistanceToNow } from "date-fns";
import Image from "next/image";
import Link from "next/link";

interface HomeVideoCardWideProps {
  video: VideoShelfItem;
}

/**
 * Home feed big card, 540px wide — the "Recommended" section rows.
 *
 * Geometry from design-spec:
 *   cover  540×250, radius 14
 *   title  Muli-Bold 16, 10px below the cover (y=260), 20px tall
 *   meta   Muli-Regular 13, 5px after the title (y=285), left: views·date,
 *          right: channel name right‑aligned at the card's right edge
 *   badge  47×24, radius 12, solid #000000, white Muli 14, 10px inset
 *   overlay red channel name, Muli-Regular 12, hex‑#ff0000, at
 *   (relative) left-[230px] top-[65px] over the cover (pixel‑precise)
 */
export const HomeVideoCardWide = ({ video }: HomeVideoCardWideProps) => {
  const compactViews = Intl.NumberFormat("en", { notation: "compact" }).format(
    video.viewCount,
  );

  const compactDate = formatDistanceToNow(new Date(video.createdAt), {
    addSuffix: true,
  });

  return (
    <div className="w-[540px] shrink-0">
      <Link
        prefetch
        href={`/videos/${video.id}`}
        aria-label={video.title}
        className="relative block h-[250px] w-full overflow-hidden rounded-[14px] bg-muted"
      >
        <Image
          src={video.thumbnailUrl ?? "/next.svg"}
          alt={video.title}
          fill
          sizes="540px"
          className="object-cover"
        />
        <div className="absolute bottom-[10px] right-[10px] flex h-[24px] min-w-[47px] items-center justify-center rounded-[12px] bg-black px-[8px]">
          <span className="text-[14px] leading-none text-white tabular-nums">
            {formatDuration(video.duration)}
          </span>
        </div>
        {/* Red channel name watermark — design: 2/3 cards have it; rendered on all for realism. */}
        <span
          className="absolute left-[230px] top-[65px] text-[12px] leading-[15px] font-normal text-primary"
          aria-hidden="true"
        >
          {video.user.name}
        </span>
      </Link>
      <Link
        prefetch
        href={`/videos/${video.id}`}
        className="mt-[10px] block text-[16px] leading-[20px] font-bold text-foreground truncate"
      >
        {video.title}
      </Link>
      <div className="mt-[5px] flex items-baseline gap-2 text-[13px] leading-[16px] text-[#c2c2c2] dark:text-white">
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