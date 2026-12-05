"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

interface HomeShelfProps {
  /** Section heading — channel name (channel shelves) or "Recommended" (plain shelf). */
  title: string;
  /** 50×50 channel avatar; presence switches the header to the channel variant (h=50). */
  avatar?: { imageUrl: string | null; name: string } | null;
  /** Channel page URL — makes the avatar + name link out. */
  channelHref?: string;
  /** Muted 16px line next to the name, e.g. "Recommended channel for you". */
  subtitle?: string;
  /** Rendered left of the arrows (the 154×40 subscribe pill). */
  subscribe?: ReactNode;
  children: ReactNode;
}

/**
 * Section frame from design-spec home-page artboards:
 *
 *   channel header  h=50 — oval avatar 50×50, 20px gap, Muli-Bold 26 name
 *   plain header    h=33 — Muli-Bold 26 title only
 *   header→cards    30px
 *   cards row       horizontal, 40px gutters, fixed-width cards
 *   arrows          two 28×28 solid-black circles, white chevrons, 10px
 *                   apart, right edge of the header row:
 *                     plain header            top=5
 *                     channel + subscribe     top=16, subscribe 40px tall,
 *                                             40px between pill and arrows
 *                     channel, no subscribe  top=24
 */
export const HomeShelf = ({
  title,
  avatar,
  channelHref,
  subtitle,
  subscribe,
  children,
}: HomeShelfProps) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 1);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = rowRef.current;
    if (!el) return;

    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState, children]);

  const scrollBy = (direction: -1 | 1) => {
    const el = rowRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * Math.max(el.clientWidth * 0.9, 290),
      behavior: "smooth",
    });
  };

  const isChannel = !!avatar;

  return (
    <section>
      <header
        className={cn(
          "relative flex items-center gap-5",
          isChannel ? "h-[50px]" : "h-[33px]",
        )}
      >
        {isChannel && channelHref ? (
          <Link
            prefetch
            href={channelHref}
            aria-label={avatar!.name}
            className="shrink-0"
          >
            <UserAvatar
              imageUrl={avatar!.imageUrl}
              name={avatar!.name}
              className="h-[50px] w-[50px]"
            />
          </Link>
        ) : null}
        {isChannel && !channelHref ? (
          <UserAvatar
            imageUrl={avatar!.imageUrl}
            name={avatar!.name}
            className="h-[50px] w-[50px] shrink-0"
          />
        ) : null}
        <h2 className="truncate text-[26px] leading-[33px] font-bold text-foreground">
          {title}
        </h2>
        {subtitle ? (
          <p className="hidden truncate text-[16px] leading-5 text-muted-foreground md:block">
            {subtitle}
          </p>
        ) : null}
        <div
          className={cn(
            "absolute right-0 flex items-center",
            subscribe ? "top-[16px] gap-[40px]" : null,
            !subscribe && isChannel ? "top-[24px]" : null,
            !subscribe && !isChannel ? "top-[5px]" : null,
          )}
        >
          {subscribe}
          <div className="flex gap-[10px]">
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              disabled={!canScrollLeft}
              aria-label="Scroll shelf left"
              className="flex h-[28px] w-[28px] items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-90 disabled:opacity-30"
            >
              <ChevronLeft className="size-[14px]" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              disabled={!canScrollRight}
              aria-label="Scroll shelf right"
              className="flex h-[28px] w-[28px] items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-90 disabled:opacity-30"
            >
              <ChevronRight className="size-[14px]" />
            </button>
          </div>
        </div>
      </header>
      <div
        ref={rowRef}
        className="mt-[30px] flex gap-[40px] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </section>
  );
};

/** Skeleton matching the shelf frame while the queries suspend. */
export const HomeShelfSkeleton = ({
  channel = false,
  cards = 6,
  cardWidth = 250,
  coverHeight = 150,
}: {
  channel?: boolean;
  cards?: number;
  cardWidth?: number;
  coverHeight?: number;
}) => {
  return (
    <section aria-hidden="true">
      <header
        className={cn(
          "relative flex items-center gap-5",
          channel ? "h-[50px]" : "h-[33px]",
        )}
      >
        {channel ? (
          <Skeleton
            style={{ width: 50, height: 50 }}
            className="rounded-full"
          />
        ) : null}
        <Skeleton
          className={cn("h-[26px] w-48", !channel && "h-[26px]")}
        />
      </header>
      <div className="mt-[30px] flex gap-[40px] overflow-hidden">
        {Array.from({ length: cards }).map((_, index) => (
          <div key={index} className="shrink-0" style={{ width: cardWidth }}>
            <Skeleton
              className="w-full rounded-[14px]"
              style={{ height: coverHeight }}
            />
            <Skeleton className="mt-[10px] h-[20px] w-3/4" />
            <Skeleton className="mt-[6px] h-[16px] w-1/2" />
          </div>
        ))}
      </div>
    </section>
  );
};
