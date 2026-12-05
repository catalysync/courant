"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDownIcon,
  ClockIcon,
  FlameIcon,
  Gamepad2Icon,
  HistoryIcon,
  HomeIcon,
  LibraryIcon,
  MusicIcon,
  PlaySquareIcon,
  SettingsIcon,
  StarIcon,
  ThumbsUpIcon,
  type LucideIcon,
} from "lucide-react";

import { UserAvatar } from "@/components/user-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { trpc } from "@/trpc/client";

/*
 * HomeSidebar — pixel-precise to the "Menu" group in
 * design-spec/{dark,white}--home-page.json:
 *
 *   Menu group     x=31 · y=114 · content width 134px
 *   row pitch      49px (20px row + 29px gap), extra 31px group gap
 *                  between "Subscriptions" and "Library" (97 → 177)
 *   item           ~20px icon · 12px icon→text gap · Muli 16 text
 *   active item    #ff0000 (both themes)
 *   inactive       #ffffff (dark) / #898989 (white)
 *
 * Below the menu (also from the artboard): "Subscriptions" group
 * (26px avatar + 16px name, 49px pitch) with real subscription data,
 * and "Setting" pinned toward the bottom (artboard y=1140).
 */

interface MenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
  iconSize?: string;
}

/** First artboard group: Home · Trending · Subscriptions */
const GROUP_ONE: MenuItem[] = [
  { label: "Home", href: "/", icon: HomeIcon, iconSize: "size-[20px]" },
  {
    label: "Trending",
    href: "/feed/trending",
    icon: FlameIcon,
    iconSize: "size-[20px]",
  },
  {
    label: "Subscriptions",
    href: "/feed/subscriptions",
    icon: PlaySquareIcon,
    iconSize: "size-[20px]",
  },
];

/** Second artboard group: Library … Games */
const GROUP_TWO: MenuItem[] = [
  { label: "Library", href: "/playlists", icon: LibraryIcon, iconSize: "size-[20px]" },
  {
    label: "History",
    href: "/feed/history",
    icon: HistoryIcon,
    iconSize: "size-[20px]",
  },
  {
    label: "Watch later",
    href: "/playlists/watch-later",
    icon: ClockIcon,
    iconSize: "size-[20px]",
  },
  {
    label: "Favourites",
    href: "/playlists/favourites",
    icon: StarIcon,
    iconSize: "size-[20px]",
  },
  {
    label: "Liked videos",
    href: "/playlists/liked",
    icon: ThumbsUpIcon,
    iconSize: "size-[20px]",
  },
  {
    label: "Music",
    href: "/search?query=Music",
    icon: MusicIcon,
    iconSize: "size-[20px]",
  },
  {
    label: "Games",
    href: "/search?query=Gaming",
    icon: Gamepad2Icon,
    iconSize: "size-[22px]",
  },
];

const itemClass =
  "flex h-5 items-center gap-3 text-[16px] leading-5 text-muted-foreground hover:text-foreground dark:text-foreground dark:hover:text-primary";

const SidebarLink = ({
  item,
  active,
  onClick,
}: {
  item: MenuItem;
  active: boolean;
  onClick?: () => void;
}) => (
  <Link
    prefetch
    href={item.href}
    onClick={onClick}
    className={cn(itemClass, active && "text-primary hover:text-primary")}
  >
    <span className="flex w-5 shrink-0 items-center justify-center">
      <item.icon className={item.iconSize ?? "size-5"} strokeWidth={1.6} />
    </span>
    <span className="truncate">{item.label}</span>
  </Link>
);

const SubscriptionsGroup = ({ onNavigate }: { onNavigate?: () => void }) => {
  const { data: session } = useSession();
  const signedIn = !!session?.user;
  const subscriptions = trpc.subscriptions.getMany.useInfiniteQuery(
    { limit: 6 },
    { enabled: signedIn, getNextPageParam: (lastPage) => lastPage.nextCursor },
  );

  if (!signedIn) return null;

  const items = subscriptions.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="flex flex-col gap-[30px]">
      <h2 className="text-[18px] font-bold leading-[23px] text-foreground">
        Subscriptions
      </h2>
      {subscriptions.isLoading && (
        <div className="flex flex-col gap-[23px]">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-[10px]">
              <Skeleton className="size-[26px] shrink-0 rounded-full" />
              <Skeleton className="h-4 w-[92px]" />
            </div>
          ))}
        </div>
      )}
      {!subscriptions.isLoading && (
        <ul className="flex flex-col gap-[23px]">
          {items.slice(0, 6).map((subscription) => (
            <li key={`${subscription.creatorId}-${subscription.viewerId}`}>
              <Link
                prefetch
                href={`/users/${subscription.user.id}`}
                onClick={onNavigate}
                className={cn(itemClass, "h-[26px]")}
              >
                <UserAvatar
                  size="md"
                  className="shrink-0"
                  imageUrl={subscription.user.image}
                  name={subscription.user.name}
                />
                <span className="truncate">{subscription.user.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

interface HomeSidebarProps {
  /** Mobile drawer open state (desktop sidebar is always visible). */
  open: boolean;
  onClose: () => void;
}

export const HomeSidebar = ({ open, onClose }: HomeSidebarProps) => {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      {/* Scrim (mobile only) */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[196px] flex-col overflow-y-auto bg-background pt-20 transition-transform duration-200",
          "lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Menu group — artboard x=31 · y=114 · w=134 */}
        <nav className="w-[134px] pl-[31px] pt-[34px]">
          <ul className="flex flex-col gap-[29px]">
            {GROUP_ONE.map((item) => (
              <li key={item.label}>
                <SidebarLink
                  item={item}
                  active={isActive(item.href)}
                  onClick={onClose}
                />
              </li>
            ))}
          </ul>
          {/* 31px group separator from the artboard (97 → 177) */}
          <div className="h-[31px]" aria-hidden />
          <ul className="flex flex-col gap-[29px]">
            {GROUP_TWO.map((item) => (
              <li key={item.label}>
                <SidebarLink
                  item={item}
                  active={isActive(item.href)}
                  onClick={onClose}
                />
              </li>
            ))}
            <li>
              <Link prefetch href="/subscriptions" onClick={onClose} className={itemClass}>
                <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                  <ChevronDownIcon className="size-[14px]" strokeWidth={1.6} />
                </span>
                <span>Show more</span>
              </Link>
            </li>
          </ul>
        </nav>

        {/* Subscriptions group — artboard x=30 · y=712 */}
        <div className="mt-[58px] w-[134px] pl-[31px]">
          <SubscriptionsGroup onNavigate={onClose} />
        </div>

        {/* Setting — artboard x=34 · y=1140, pinned to the bottom */}
        <div className="mt-auto w-[134px] pl-[31px] pb-6 pt-8">
          <Link prefetch href="/account" onClick={onClose} className={itemClass}>
            <span className="flex h-5 w-5 shrink-0 items-center justify-center">
              <SettingsIcon className="size-[19px]" strokeWidth={1.6} />
            </span>
            <span>Setting</span>
          </Link>
        </div>
      </aside>
    </>
  );
};
