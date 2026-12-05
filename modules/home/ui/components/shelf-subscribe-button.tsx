"use client";

import { useSubscription } from "@/modules/subscriptions/hooks/use-subscription";
import { cn } from "@/lib/utils";

interface ShelfSubscribeButtonProps {
  channelId: string;
  subscriberCount: number;
  isSubscribed: boolean;
}

/**
 * The red subscribe pill from the "Food & Drink" artboard header:
 * 154×40, radius 20, #ff0000, white Muli 16, label "Subscribe {count}".
 * The subscribed state is an honest extension (the design ships none).
 */
export const ShelfSubscribeButton = ({
  channelId,
  subscriberCount,
  isSubscribed,
}: ShelfSubscribeButtonProps) => {
  const { isPending, onClick } = useSubscription({
    userId: channelId,
    isSubscribed,
  });

  const compactCount = Intl.NumberFormat("en", {
    notation: "compact",
  }).format(subscriberCount);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isPending}
      className={cn(
        "flex h-[40px] min-w-[154px] items-center justify-center rounded-[20px] px-[20px] text-[16px] leading-5 transition-opacity hover:opacity-90 disabled:opacity-60",
        isSubscribed
          ? "bg-secondary text-foreground"
          : "bg-primary text-primary-foreground",
      )}
    >
      {isSubscribed ? "Subscribed" : `Subscribe ${compactCount}`}
    </button>
  );
};
