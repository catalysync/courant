import type { AppRouter } from "@/trpc/routers/_app";
import type { inferRouterOutputs } from "@trpc/server";

/** A public video with its creator + counts, as returned by videos.getMany / getManyTrending. */
export type VideoShelfItem =
  inferRouterOutputs<AppRouter>["videos"]["getMany"]["items"][number];

/** A featured video with its creator, as returned by discovery.getFeatured (no view counts). */
export type FeaturedVideo =
  inferRouterOutputs<AppRouter>["discovery"]["getFeatured"][number];

/** A channel (user row) with subscriber counts, as returned by users.getOne. */
export type ShelfChannel = inferRouterOutputs<AppRouter>["users"]["getOne"];

/** Videos per home shelf row — the artboards show six 250px cards (6×250 + 5×40 = 1700). */
export const HOME_SHELF_LIMIT = 6;

/** Trending window shared by the Recommended + Recommended-channel shelves (and the page prefetch). */
export const HOME_TRENDING_LIMIT = 8;
