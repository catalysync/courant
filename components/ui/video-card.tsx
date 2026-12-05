import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

/*
 * VideoCard — the shared up-next video card, pixel-precise to
 * design-spec/dark--10.json / white--4.json ("Video" groups):
 *
 *   Cover        288×150, radius 12/14, duration badge bottom-right
 *   Time badge   47×24, radius 12 (full pill), solid #000000,
 *                "4:15" Muli-Regular 14 #ffffff, inset y=3
 *   Title        Muli-Bold 16, #ffffff (dark) / #19202c (white), top+8
 *   Meta row     Muli-Regular 13, #ffffff (dark) / #c2c2c2 (white),
 *                "80k views · 3 days ago" left, channel right
 *
 * Presentational only — formatting (duration/views/date strings) is done
 * by the caller so this card stays decoupled from data sources.
 */

interface VideoCardProps {
  title: string;
  channel: string;
  views: string;
  publishedAt: string;
  duration: string;
  imageUrl?: string | null;
  href?: string;
  /** Design uses both 12 (first card) and 14 — 14 is the default. */
  coverRadius?: 12 | 14;
  className?: string;
}

export const VideoCard = ({
  title,
  channel,
  views,
  publishedAt,
  duration,
  imageUrl,
  href,
  coverRadius = 14,
  className,
}: VideoCardProps) => {
  const card = (
    <div className={cn("w-full", className)}>
      {/* Cover */}
      <div
        className={cn(
          "relative aspect-[288/150] w-full overflow-hidden bg-card",
          coverRadius === 12 ? "rounded-[12px]" : "rounded-[14px]",
        )}
      >
        {imageUrl && (
          <Image
            src={imageUrl}
            alt={title}
            fill
            sizes="(max-width: 768px) 100vw, 320px"
            className="object-cover"
          />
        )}
        {/* Time badge — 47×24 solid black pill, bottom-right 10px */}
        <span className="absolute bottom-[10px] right-[10px] flex h-6 min-w-[47px] items-center justify-center rounded-full bg-black px-2 text-[14px] leading-none text-white">
          {duration}
        </span>
      </div>
      {/* Title — 16 bold, 8px below the cover */}
      <p className="mt-2 line-clamp-2 text-[16px] font-bold leading-5 text-foreground">
        {title}
      </p>
      {/* Meta row — 13 regular, 4px below the title */}
      <p className="mt-1 flex items-baseline justify-between gap-2 text-[13px] leading-4 text-[#c2c2c2] dark:text-white">
        <span className="truncate">
          {views} · {publishedAt}
        </span>
        <span className="shrink-0 truncate">{channel}</span>
      </p>
    </div>
  );

  if (href) {
    return (
      <Link prefetch href={href} className="block">
        {card}
      </Link>
    );
  }
  return card;
};
