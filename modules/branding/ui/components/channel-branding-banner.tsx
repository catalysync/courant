"use client";

import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";

import { trpc } from "@/trpc/client";

interface ChannelBrandingBannerProps {
  userId: string;
}

/** WCAG relative luminance of a #rrggbb colour. */
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/**
 * Picks whichever text colour contrasts more with the brand colour: the
 * palette foreground (#19202c) or white. Brand colours are user-chosen, so a
 * fixed white text can disappear on light colours.
 */
const readableTextColor = (brandColor: string) => {
  const l = luminance(brandColor);
  const onWhite = 1.05 / (l + 0.05);
  const onDark = (l + 0.05) / (luminance("#19202c") + 0.05);
  return onDark > onWhite ? "#19202c" : "#ffffff";
};

/** Applies a creator's channel branding (brand name/color/tagline) to their page. */
export const ChannelBrandingBanner = ({ userId }: ChannelBrandingBannerProps) => {
  return (
    <Suspense fallback={null}>
      <ErrorBoundary fallback={null}>
        <ChannelBrandingBannerSuspense userId={userId} />
      </ErrorBoundary>
    </Suspense>
  );
};

const ChannelBrandingBannerSuspense = ({ userId }: ChannelBrandingBannerProps) => {
  const [branding] = trpc.branding.get.useSuspenseQuery({ userId });
  if (!branding.brandName && !branding.tagline) return null;

  return (
    <div
      className="rounded-xl px-5 py-4"
      style={{ backgroundColor: branding.brandColor, color: readableTextColor(branding.brandColor) }}
    >
      <div className="max-w-[1300px] mx-auto flex flex-col gap-1">
        <p className="text-lg font-bold">{branding.brandName ?? ""}</p>
        {branding.tagline && <p className="text-sm opacity-90">{branding.tagline}</p>}
      </div>
    </div>
  );
};