/**
 * Compact count in the Craftwork style: "123k", "435k", "2.3m".
 * Intl's compact notation upper-cases the suffix ("123K"), the design
 * lower-cases it, so we normalize.
 */
export function formatCompactCount(count: number): string {
  return Intl.NumberFormat("en", { notation: "compact" })
    .format(count)
    .toLowerCase();
}
