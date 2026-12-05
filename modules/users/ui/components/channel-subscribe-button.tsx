"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ChannelSubscribeButtonProps {
  onClick: () => void;
  disabled: boolean;
  isSubscribed: boolean;
  subscriberCount: number;
  className?: string;
}

const compact = (count: number) =>
  Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  })
    .format(count)
    .toLowerCase();

/**
 * Channel page Subscribe pill (channel-page.json "Button" group):
 *   rectangle 154×40, radius 20, fill #ff0000 (= token primary)
 *   label "Subscribe 2.3m" — Muli-Regular 16 #ffffff, 20px side insets,
 *   vertically centered (text box y=10 of 40)
 * Mobile (panel 11): 120×34, r=20, Muli-Regular 12.
 *
 * Subscribed state keeps the same pill geometry and swaps to the elevated
 * surface token with an "Unsubscribe" label (no artboard for that state).
 */
export const ChannelSubscribeButton = ({
  onClick,
  disabled,
  isSubscribed,
  subscriberCount,
  className,
}: ChannelSubscribeButtonProps) => {
  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "h-[34px] w-[120px] md:h-[40px] md:w-[154px]",
        "rounded-[20px] px-[17px] md:px-5",
        "text-[12px] md:text-[16px] font-normal",
        isSubscribed
          ? "bg-secondary text-foreground hover:bg-secondary/90"
          : "bg-primary text-primary-foreground hover:bg-primary/90",
        className,
      )}
    >
      {isSubscribed ? "Unsubscribe" : `Subscribe ${compact(subscriberCount)}`}
    </Button>
  );
};
