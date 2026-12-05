"use client";

import Link from "next/link";
import { SearchIcon, VideoIcon } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { AuthButton } from "@/modules/auth/ui/components/auth-button";
import { NotificationsBell } from "@/modules/notifications/ui/components/notifications-bell";

/*
 * HomeTopbar — pixel-precise to the home-page artboards (1920×1200):
 *
 *   bar           80px tall, flush with the page background
 *   hamburger     20×17 at x=32 · y=34 (three 20×3 bars)
 *   logo          x=80 · y=30 · 116×25 (red mark + wordmark)
 *   search pill   830×44 at x=255 · y=20 · radius 22 · bg #ebebeb
 *                 placeholder "Search" Muli 16 at x=23, icon 19×19
 *                 17px from the right edge
 *   icons         cluster x=1590 · y=23 (50px gaps):
 *                 create 27×20 · toggle 21×21 · bell 22×26 + badge
 *   userpic       40×40 circle at x=1810 · y=22
 *
 * Icon/text colors from the artboards: #000000 (white theme) /
 * #ffffff (dark theme); search pill stays #ebebeb in both themes
 * with #30384c (white) / #ffffff (dark) text.
 */

const HamburgerIcon = () => (
  <svg width="20" height="17" viewBox="0 0 20 17" aria-hidden>
    <rect y="0.5" width="20" height="3" rx="1" fill="currentColor" />
    <rect y="7" width="20" height="3" rx="1" fill="currentColor" />
    <rect y="13.5" width="20" height="3" rx="1" fill="currentColor" />
  </svg>
);

interface HomeTopbarProps {
  menuOpen: boolean;
  onMenuToggle: () => void;
}

export const HomeTopbar = ({ menuOpen, onMenuToggle }: HomeTopbarProps) => (
  <header className="fixed inset-x-0 top-0 z-50 h-20 bg-background">
    {/* Hamburger — 20×17 at x=32 · y=34 (button centered on x=42 · y=42) */}
    <button
      type="button"
      onClick={onMenuToggle}
      aria-label={menuOpen ? "Close menu" : "Open menu"}
      aria-expanded={menuOpen}
      className="absolute left-[22px] top-[22px] flex size-10 items-center justify-center rounded-full text-black transition-colors hover:bg-accent dark:text-white"
    >
      <HamburgerIcon />
    </button>

    {/* Logo — x=80 · y=30 · 116×25 */}
    <Link
      prefetch
      href="/"
      className="absolute left-[80px] top-[30px] flex h-[25px] items-center gap-[7px]"
    >
      <span className="flex size-[25px] items-center justify-center rounded-[5px] bg-primary">
        <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden>
          <path d="M0 0.877279C0 0.392857 0.526335 0.110681 0.917569 0.385252L9.3664 5.91945C9.72932 6.17562 9.72932 6.71258 9.3664 6.96875L0.91757 12.5029C0.526336 12.7775 0 12.4953 0 12.0109V0.877279Z" fill="currentColor" className="text-white" />
        </svg>
      </span>
      <span className="text-[20px] font-bold leading-none text-black dark:text-white">
        Courant
      </span>
    </Link>

    {/* Search pill — 830×44 at x=255 · y=20 · radius 22 · bg #ebebeb */}
    <form
      action="/search"
      className="absolute left-[255px] top-5 hidden h-11 w-[830px] min-[1440px]:block"
    >
      <input
        type="text"
        name="query"
        placeholder="Search"
        aria-label="Search"
        className="h-11 w-full rounded-[22px] bg-[#ebebeb] pl-[23px] pr-[46px] text-[16px] leading-5 text-[#30384c] placeholder:text-[#30384c] focus:outline-none dark:text-white dark:placeholder:text-white"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute right-[17px] top-1/2 -translate-y-1/2 text-black dark:text-white"
      >
        <SearchIcon className="size-[19px]" strokeWidth={1.6} />
      </button>
    </form>

    {/* Icons cluster — x=1590 · y=23, 50px gaps (desktop ≥md) */}
    <div className="absolute right-[155px] top-[calc(50%+2px)] hidden -translate-y-1/2 items-center gap-[50px] md:flex">
      <Link
        prefetch
        href="/studio"
        aria-label="Create"
        className="text-black transition-colors hover:text-primary dark:text-white dark:hover:text-primary"
      >
        <VideoIcon className="size-[26px]" strokeWidth={1.6} />
      </Link>
      <ThemeToggle />
      <NotificationsBell />
    </div>

    {/* Userpic — 40×40 at x=1810 · y=22 */}
    <div className="absolute right-[70px] top-[22px] hidden h-10 items-center md:flex">
      <AuthButton />
    </div>

    {/* Compact cluster (below md) */}
    <div className="absolute right-4 top-1/2 flex -translate-y-1/2 items-center gap-3 md:hidden">
      <Link
        prefetch
        href="/search"
        aria-label="Search"
        className="flex size-10 items-center justify-center rounded-full text-black hover:bg-accent dark:text-white"
      >
        <SearchIcon className="size-[19px]" strokeWidth={1.6} />
      </Link>
      <NotificationsBell />
      <AuthButton />
    </div>
  </header>
);
