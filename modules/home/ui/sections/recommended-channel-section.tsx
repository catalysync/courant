"use client";

import { HomeShelf, HomeShelfSkeleton } from "../components/home-shelf";
import { HomeVideoCard } from "../components/home-video-card";
import { HOME_SHELF_LIMIT, type VideoShelfItem } from "@/modules/home/types";
import { trpc } from "@/trpc/client";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";

/**
 * Third home shelf (home artboard, y=856 — the "Food & Drink" group):
 * a category row. Plain Muli-Bold 26 title (the category name), no avatar,
 * no subtitle, no subscribe pill — six 250px cards.
 *
 * Spec note: the artboard's 80px header zone on this shelf carries no text
 * layer in either theme (a file inconsistency — the other two shelves name
 * their header after the group, so the title is restored here in the
 * "Recommended" style, Muli-Bold 26). Documented in design-spec/CORRECTIONS.md.
 */
export const RecommendedChannelSection = () => {
  return (
    <Suspense fallback={<HomeShelfSkeleton />}>
      <ErrorBoundary
        fallback={
          <div className="py-8 text-center text-sm text-muted-foreground">
            Something went wrong
          </div>
        }
      >
        <RecommendedChannelSectionSuspense />
      </ErrorBoundary>
    </Suspense>
  );
};

const RecommendedChannelSectionSuspense = () => {
  const [categories] = trpc.categories.getMany.useSuspenseQuery();

  if (categories.length === 0) {
    return null;
  }

  return (
    <CategoryShelf
      categories={categories.map((category) => ({
        id: category.id,
        name: category.name,
      }))}
    />
  );
};

const CategoryShelf = ({
  categories,
}: {
  categories: { id: string; name: string }[];
}) => {
  // categories arrive ordered by videoCount (server-side), so the first
  // category is the one with the most videos.
  const [{ items }] = trpc.videos.getMany.useSuspenseQuery({
    categoryId: categories[0].id,
    limit: HOME_SHELF_LIMIT,
  });

  if (items.length === 0) {
    return null;
  }

  return (
    <HomeShelf title={categories[0].name}>
      {items.map((video) => (
        <HomeVideoCard key={video.id} video={video as VideoShelfItem} />
      ))}
    </HomeShelf>
  );
};
