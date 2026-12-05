import { useMemo } from "react";
import Link from "next/link";
import { VideoGetManyOutput } from "../../types";
import { VideoThumbnail } from "./video-thumbnail";
import { formatCompactCount } from "../utils";

interface VideoUpNextCardProps {
  video: VideoGetManyOutput["items"][number];
}

/**
 * Up-next rail card — Craftwork "Next videos" groups (video-player-page
 * desktop artboard + panel 12 mobile slice):
 *
 *   Cover    367×213 desktop / 288×150 mobile, radius 14, duration
 *            badge 47×24 black pill, 10px bottom-right inset
 *   Title    Muli-Bold 26 leading 33 (desktop) / 16 leading 20 (mobile),
 *            foreground token
 *   Meta row Muli-Regular 18 (desktop) / 13 (mobile), muted token:
 *            views left, channel right
 *
 * The rail renders below xl with the mobile specs and at xl+ with the
 * desktop specs, so the scale switch uses the xl breakpoint.
 */
export const VideoUpNextCard = ({ video }: VideoUpNextCardProps) => {
  const compactViews = useMemo(
    () => formatCompactCount(video.viewCount),
    [video.viewCount],
  );

  return (
    <div className="w-full">
      <Link prefetch href={`/videos/${video.id}`} className="block">
        <VideoThumbnail
          duration={video.duration}
          imageUrl={video.thumbnailUrl}
          previewUrl={video.previewUrl}
          title={video.title}
          aspectClassName="aspect-[288/150] xl:aspect-[367/213]"
        />
      </Link>
      <Link prefetch href={`/videos/${video.id}`} className="block">
        <p className="mt-[8px] line-clamp-2 text-[16px] font-bold leading-[20px] text-foreground xl:mt-[13px] xl:text-[26px] xl:leading-[33px]">
          {video.title}
        </p>
      </Link>
      <div className="mt-[2px] flex items-baseline justify-between gap-2 xl:mt-[5px]">
        <span className="truncate text-[13px] leading-[16px] text-[#c2c2c2] dark:text-white xl:text-[18px] xl:leading-[22px] xl:dark:text-[#c2c2c2]">
          {compactViews} views
        </span>
        <Link
          prefetch
          href={`/users/${video.user.id}`}
          className="shrink-0 truncate text-[13px] leading-[16px] text-[#c2c2c2] dark:text-white xl:text-[18px] xl:leading-[22px] xl:dark:text-[#c2c2c2]"
        >
          {video.user.name}
        </Link>
      </div>
    </div>
  );
};
