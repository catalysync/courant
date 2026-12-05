/*
 * Design-system font utility.
 *
 * Courant uses "Muli" (Google Fonts name "Mulish") to match the Craftwork
 * YouTube Concept spec. This module exports the Mulish font instance
 * configured with the required weights (400/700) for the design token
 * system. The font is wired to the `<html>` element by the main agent
 * (via next/font) — do not import into components directly for styling.
 */

import { Mulish } from "next/font/google";

// Mulish is a variable font on Google Fonts — omitting `weight` loads the
// full range, which includes the design's required 400 (Muli-Regular) and
// 700 (Muli-Bold).
export const mulish = Mulish({
  subsets: ["latin"],
  variable: "--font-mulish",
  display: "swap",
});