"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { InfiniteScroll } from "@/components/infinite-scroll";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/trpc/client";
import { cn } from "@/lib/utils";
import { ChannelVideoCard } from "../components/channel-video-card";

interface ChannelVideosSectionProps {
  userId: string;
  /** "shelf" = Home tab: one scrollable row + arrows. "grid" = Videos tab. */
  layout?: "shelf" | "grid";
}

const SHELF_LIMIT = 12;

/**
 * Channel videos (channel-page.json "Margaret Phelps videos" group,
 * x=255 y=897 w=1700 h=263):
 *   title   "{name} videos" Muli-Bold 26 #ffffff/#19202c, y=5 h=33
 *   arrows  two 28×28 circles at the header's right (y=5), 10px apart
 *   cards   y=63 (25px below the header) — 250×200 cards, 40px gutters,
 *           six across = 1700px (the sixth bleeds past the 1595px content
 *           column and the row scrolls, like the home artboards)
 */
export const ChannelVideosSection = ({
  userId,
  layout = "shelf",
}: ChannelVideosSectionProps) => {
  return (
    <Suspense key={`${userId}-${layout}`} fallback={<ChannelVideosSkeleton layout={layout} />}>
      <ErrorBoundary
        fallback={
          <div className="py-8 text-center text-sm text-muted-foreground">
            Something went wrong
          </div>
        }
      >
        <ChannelVideosSectionSuspense userId={userId} layout={layout} />
      </ErrorBoundary>
    </Suspense>
  );
};

const ChannelVideosSkeleton = ({ layout }: { layout: "shelf" | "grid" }) => (
  <section className="pt-[5px]">
    <div className="flex h-[33px] items-center justify-between">
      <Skeleton className="h-[33px] w-[292px]" />
      {layout === "shelf" && (
        <div className="flex gap-[10px]">
          <Skeleton className="h-[28px] w-[28px] rounded-full" />
          <Skeleton className="h-[28px] w-[28px] rounded-full" />
        </div>
      )}
    </div>
    <div
      className={cn(
        "mt-[25px] gap-x-[40px]",
        layout === "shelf"
          ? "flex overflow-hidden"
          : "grid grid-cols-1 md:grid-cols-[repeat(auto-fill,250px)] gap-y-[30px]",
      )}
    >
      {Array.from({ length: layout === "shelf" ? 6 : 12 }).map((_, index) => (
        <div key={index} className="w-full md:w-[250px] shrink-0">
          <Skeleton className="h-[150px] w-full rounded-[14px]" />
          <Skeleton className="mt-[10px] h-5 w-full" />
          <Skeleton className="mt-1 h-4 w-2/3" />
        </div>
      ))}
    </div>
  </section>
);

const ChannelVideosSectionSuspense = ({
  userId,
  layout,
}: ChannelVideosSectionProps) => {
  const [user] = trpc.users.getOne.useSuspenseQuery({ id: userId });
  const [categories] = trpc.categories.getMany.useSuspenseQuery();
  const [videos, query] = trpc.videos.getMany.useSuspenseInfiniteQuery(
    {
      userId,
      limit: SHELF_LIMIT,
    },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    },
  );

  const items = videos.pages.flatMap((page) => page.items);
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
  }, [updateScrollState, items.length]);

  const scrollBy = (direction: -1 | 1) => {
    const el = rowRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * Math.max(el.clientWidth * 0.9, 290),
      behavior: "smooth",
    });
  };

  if (items.length === 0) return null;

  const categoryName = (categoryId: string | null) =>
    categories.find((category) => category.id === categoryId)?.name ?? null;

  const cards = items.map((video) => (
    <ChannelVideoCard
      key={video.id}
      video={video}
      categoryName={categoryName(video.categoryId)}
    />
  ));

  if (layout === "grid") {
    return (
      <section className="pt-[5px]">
        <h2 className="text-[26px] leading-[33px] font-bold text-foreground">
          {user.name} videos
        </h2>
        <div className="mt-[25px] grid grid-cols-1 gap-x-[40px] gap-y-[30px] md:grid-cols-[repeat(auto-fill,250px)]">
          {cards}
        </div>
        <InfiniteScroll
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          fetchNextPage={query.fetchNextPage}
        />
      </section>
    );
  }

  return (
    <section className="pt-[5px]">
      <header className="relative flex h-[33px] items-center">
        <h2 className="text-[26px] leading-[33px] font-bold text-foreground">
          {user.name} videos
        </h2>
        <div className="absolute right-0 top-[5px] hidden gap-[10px] md:flex">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            disabled={!canScrollLeft}
            aria-label="Scroll videos left"
            className="flex h-[28px] w-[28px] items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-90 disabled:opacity-30"
          >
            <ChevronLeft className="size-[14px]" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            disabled={!canScrollRight}
            aria-label="Scroll videos right"
            className="flex h-[28px] w-[28px] items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-90 disabled:opacity-30"
          >
            <ChevronRight className="size-[14px]" />
          </button>
        </div>
      </header>
      <div
        ref={rowRef}
        className="mt-[25px] flex flex-col gap-[30px] md:flex-row md:gap-[40px] md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cards}
      </div>
    </section>
  );
};
