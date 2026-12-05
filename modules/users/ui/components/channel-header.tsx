"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { useSubscription } from "@/modules/subscriptions/hooks/use-subscription";
import { UserGetOneOutput } from "../../types";
import { ChannelSubscribeButton } from "./channel-subscribe-button";

interface ChannelHeaderProps {
  user: UserGetOneOutput;
}

/**
 * Channel page identity row (channel-page.json "Margaret Phelps" group,
 * x=255 y=404 w=299 h=80):
 *   avatar   oval 80×80 (image fill)
 *   name     Muli-Bold 26 #ffffff/#19202c — text x=94 y=15 (14px right of
 *            the avatar, lh 33)
 *   subtitle "245K subscribed" Muli-Regular 13 #c2c2c2 — y=49, lh 16
 *   bell     "ui-11" 22×26 at x=1654 (20px left of the button)
 *   button   Subscribe pill 154×40 at x=1696 y=404 (top-aligned with the
 *            avatar), right edge 1850 = banner's right edge
 *
 * Mobile (panel 11 "Margaret Phelps" x=16 y=125): stacked — 70×70 avatar
 * overlapping the 100px banner by 35px, name Muli-Bold 20 two pixels below
 * the avatar, subtitle Muli-Regular 12 #c2c2c2 four pixels below the name,
 * then the 120×34 pill 20px lower.
 */
export const ChannelHeader = ({ user }: ChannelHeaderProps) => {
  const { data: session, isPending: isSessionLoaded } = useSession();
  const viewerId = session?.user?.id;
  const router = useRouter();

  const { isPending, onClick } = useSubscription({
    userId: user.id,
    isSubscribed: user.viewerSubscribed,
  });

  const isOwner = viewerId === user.id;

  return (
    <div className="flex flex-col md:flex-row md:items-start">
      {/* Avatar — 80×80 desktop, 70×70 mobile (overlaps the banner) */}
      <UserAvatar
        imageUrl={user.image}
        name={user.name}
        className="h-[70px] w-[70px] md:h-[80px] md:w-[80px] shrink-0"
        onClick={() => {
          if (isOwner) {
            router.push("/users/current");
          }
        }}
      />

      {/* Name + subscriber count — 14px right of the avatar on desktop */}
      <div className="mt-[2px] flex flex-col md:mt-0 md:ml-[14px] md:h-[80px] md:justify-center">
        <h1 className="text-[20px] md:text-[26px] font-bold leading-[25px] md:leading-[33px] text-foreground">
          {user.name}
        </h1>
        <p className="mt-[4px] md:mt-[1px] text-[12px] md:text-[13px] leading-[15px] md:leading-4 text-[#c2c2c2]">
          {Intl.NumberFormat("en", { notation: "compact" }).format(
            user.subscriberCount,
          )}
          &nbsp;subscribed
        </p>
      </div>

      {/* Bell (ui-11, 22×26, 20px left of the pill) + Subscribe pill,
          top-aligned with the avatar row on desktop */}
      <div className="mt-[20px] flex items-center gap-[14px] md:mt-0 md:ml-auto md:self-start md:gap-5">
        {!isOwner && (
          <button
            type="button"
            aria-label="Channel notifications"
            className="hidden md:flex text-muted-foreground hover:text-foreground transition-colors"
          >
            <Bell className="size-[22px]" strokeWidth={2} />
          </button>
        )}
        {isOwner ? (
          <Button
            variant="secondary"
            asChild
            className="h-[34px] w-[120px] md:h-[40px] md:w-[154px] rounded-[20px] px-[17px] md:px-5 text-[12px] md:text-[16px] font-normal"
          >
            <Link prefetch href="/studio">
              Go to studio
            </Link>
          </Button>
        ) : (
          <ChannelSubscribeButton
            onClick={onClick}
            disabled={isPending || !isSessionLoaded}
            isSubscribed={user.viewerSubscribed}
            subscriberCount={user.subscriberCount}
          />
        )}
      </div>
    </div>
  );
};
