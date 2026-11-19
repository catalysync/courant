"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export interface PlayerMenuOption {
  value: string;
  label: string;
  disabled?: boolean;
  hint?: string;
}

interface PlayerMenuProps {
  /** Accessible name and tooltip for the trigger button. */
  label: string;
  /** Visible trigger content: an icon, or short text such as "CC". */
  trigger: ReactNode;
  options: PlayerMenuOption[];
  value: string;
  onSelect: (value: string) => void;
  /** Lets the player keep its controls visible while the menu is open. */
  onOpenChange?: (open: boolean) => void;
}

/** A small radio menu anchored above a player control. Closes on outside click or Escape. */
export function PlayerMenu({ label, trigger, options, value, onSelect, onOpenChange }: PlayerMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const onOpenChangeRef = useRef(onOpenChange);

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  const setOpenState = (next: boolean) => {
    setOpen(next);
    onOpenChangeRef.current?.(next);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        onOpenChangeRef.current?.(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        onOpenChangeRef.current?.(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        title={label}
        onClick={() => setOpenState(!open)}
        className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/60"
      >
        {trigger}
      </button>
      {open ? (
        <div
          role="menu"
          aria-label={label}
          className="absolute bottom-full right-0 z-30 mb-2 max-h-64 min-w-40 overflow-y-auto rounded-lg bg-black/90 p-1 text-sm text-white shadow-lg"
        >
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                disabled={option.disabled}
                onClick={() => {
                  onSelect(option.value);
                  setOpenState(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50",
                  selected && "font-semibold",
                )}
              >
                <span className="flex size-4 shrink-0 items-center justify-center">
                  {selected ? <CheckIcon className="size-4" /> : null}
                </span>
                <span className="flex-1 whitespace-nowrap">{option.label}</span>
                {option.hint ? <span className="text-xs text-white/60">{option.hint}</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
