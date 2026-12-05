"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type ChannelTab =
  | "home"
  | "videos"
  | "playlists"
  | "channels"
  | "discussion"
  | "about";

const TABS: { id: ChannelTab; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "videos", label: "Videos" },
  { id: "playlists", label: "Playlists" },
  { id: "channels", label: "Channels" },
  { id: "discussion", label: "Discussion" },
  { id: "about", label: "About" },
];

interface ChannelTabsProps {
  active: ChannelTab;
  onChange: (tab: ChannelTab) => void;
}

/**
 * Channel page — tab navigation (channel-page.json "Menu" group):
 * Home/Videos/Playlists/Channels/Discussion/About at 18px, 69px gutters,
 * search icon (19×19) at the row's right end (artboard x 815 of 834).
 * Active tab: Muli-Bold 18 #ff0000 + underline 60×2 r3 #ff0000 (3px below
 * the 23px label, offset -4px left). Inactive: Muli-Regular 18
 * #ffffff (dark) / #000000 (white).
 * Mobile (panel 11): 14px labels, 40px gutters, 50×2 underline, first three
 * tabs + chevron revealing the rest. Desktop styles ride on lg: to match
 * the shell's lg sidebar breakpoint.
 */
export const ChannelTabs = ({ active, onChange }: ChannelTabsProps) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <nav className="relative -ml-1 w-fit max-w-full">
      <div className="flex items-center gap-[40px] lg:gap-[69px]">
        {(expanded ? TABS : TABS.slice(0, 3)).map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                "relative h-[28px] text-[14px] lg:text-[18px] leading-[18px] lg:leading-[23px]",
                isActive
                  ? "font-bold text-[#ff0000]"
                  : "font-normal text-black dark:text-white",
              )}
            >
              {tab.label}
              {isActive && (
                <span
                  className={cn(
                    "absolute left-[-4px] top-[22px] lg:top-[26px] h-[2px]",
                    "w-[50px] lg:w-[60px] rounded-[3px] bg-[#ff0000]",
                  )}
                />
              )}
            </button>
          );
        })}

        {/* Chevron (panel 11): reveals Channels/Discussion/About on mobile */}
        <button
          type="button"
          aria-label="More tabs"
          className={cn(
            "lg:hidden h-6 flex items-center text-black dark:text-white transition-transform",
            expanded && "rotate-90",
          )}
          onClick={() => setExpanded((value) => !value)}
        >
          <ChevronRight className="size-3.5" />
        </button>

        {/* Search (channel-page.json "search" group, 19×19 at x 815) */}
        <Link
          prefetch
          href="/search"
          className="hidden lg:block text-black dark:text-white"
          aria-label="Search"
        >
          <Search className="size-[19px]" />
        </Link>
      </div>
    </nav>
  );
};
