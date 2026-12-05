"use client";

import { useState } from "react";
import Image from "next/image";
import { Edit2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/auth-client";
import { UserGetOneOutput } from "../../types";
import { BannerUploadModal } from "./banner-upload-modal";

interface ChannelBannerProps {
  user: UserGetOneOutput;
}

export const ChannelBannerSkeleton = () => (
  <Skeleton className="h-[100px] md:h-[280px] rounded-none md:rounded-[14px]" />
);

/**
 * Channel page banner (channel-page.json "Cover" group, x=255 y=94 w=1595
 * h=280 r=14, image fill). The shell's content column is 1595px wide at the
 * 1920px target, so a full-width banner lands exactly on the artboard frame.
 *
 * Mobile (panel 11 "Cover" x=0 y=60 w=320 h=100): full-bleed, square
 * corners, 100px tall.
 */
export const ChannelBanner = ({ user }: ChannelBannerProps) => {
  const { data: session } = useSession();
  const [uploadOpen, setUploadOpen] = useState(false);

  return (
    <div className="relative group">
      <BannerUploadModal open={uploadOpen} onOpenChange={setUploadOpen} />
      <div className="relative h-[100px] md:h-[280px] w-full overflow-hidden rounded-none md:rounded-[14px] bg-gradient-to-r from-secondary to-muted">
        {user.bannerUrl && (
          <Image
            src={user.bannerUrl}
            alt={`${user.name} banner`}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        )}
        {user.id === session?.user?.id && (
          <Button
            type="button"
            size="icon"
            aria-label="Edit banner"
            className="absolute top-4 right-4 rounded-full bg-black/50 hover:bg-black/50 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300"
            onClick={() => setUploadOpen(true)}
          >
            <Edit2Icon className="size-4 text-white" />
          </Button>
        )}
      </div>
    </div>
  );
};
