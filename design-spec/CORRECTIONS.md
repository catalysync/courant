# Spec corrections (found during the build)

## 1. Dark background is #17171e — not #000000

The extractor's first pass missed the artboard's own `backgroundColor` property
(hasBackgroundColor: true on all artboards). Verified on all six dark artboards
(Home, Channel, Video Player, panels 10/11/12):

- **Dark page background: `#17171e`**
- **White page background: `#ffffff`**

`#000000` (516 uses in tokens.json) is the **duration-badge/scrim fill**
(the "Time" rectangles, e.g. 47×24 r=12 badges) and shadows — never the page bg.

The per-artboard JSONs still carry a bogus `fills: [#ffffff]` on the artboard
root node (a disabled-by-convention Sketch style artifact). Ignore root fills;
trust `REBUILD-PLAN.md` and `digests/*.md`.

## 2. Digests are the preferred read

`digests/{channel,home,watch,panels-home}-digest.md` contain the complete
layer trees (frames, radii, fills, typography) at ~10% of the raw JSON size.
Lanes and reviewers should read digests, not the raw artboard JSONs.

## 3. Shelf-title facts (home artboard, verified)

- Shelf titles are **Muli-Bold 26** (frame h=33): "Recommended" w=185,
  "Dollie Blair" w=135 at x=70 y=9 next to a **50×50 oval avatar**.
- The third shelf (y=856, group "Food & Drink") has an 80px header zone with
  **no text layer in either theme** — a file inconsistency: every other shelf's
  header text equals its group name. The rebuild restores the title in the
  "Recommended" style (plain Muli-Bold 26, category name as real content).
- The card meta-right slot holds the **channel name** (the design's own
  consistent shelf shows "Dollie Blair" there; the repeated "Food & Drink"
  labels on that row's cards are placeholder noise — one card even shows the
  channel name).

## 4. Dark token corrections applied post-DS-lane

- `--background` dark: `#000000` → `#17171e`
- `--sidebar-background` dark: `#000000` → `#17171e`
- `--popover` dark: `#17171e` → `#282828` (elevated off the corrected bg)

## 5. Category shelf fix (HOME lane)

The original HOME lane fabricated a "recommended channel + subscribe" header
for the y=856 shelf because the artboard contained no text layer in that band
(a file inconsistency — the group name "Food & Drink" suggests a plain title,
matching the other two shelves). The fix:

- Restores the Food & Drink category row as a plain shelf with title + 6×250px cards.
- Title is Muli-Bold 26 (same as "Recommended"), category name is real data.
- The card meta-right slot remains channel name (the design's own consistency).
- Server-side `categories.getMany` now returns `videoCount` for each category
  ordered by video count, so the category shelf prefers the category with the
  most videos.

## 6. Card meta color — definitive file-truth (applied)

The design does NOT use one muted color for card meta. Verified per artboard:

| Surface | Light | Dark |
|---|---|---|
| Compact 13px card meta (home, channel, panels 10/11/12) | `#c2c2c2` | `#ffffff` |
| Watch desktop rail 18px meta | `#c2c2c2` | `#c2c2c2` |
| Subscriber line "245K subscribed" (13px) | `#c2c2c2` | `#c2c2c2` |
| Sidebar items (16px) | `#898989` | — |

`--muted-foreground` (light `#898989`) is the SIDEBAR color, not card meta.
All card components now use `text-[#c2c2c2] dark:text-white` (and
`xl:dark:text-[#c2c2c2]` on the watch rail) — home cards, wide cards, DS
video-card, channel cards, up-next card.

## 7. Shelf arrows — open discrepancy for the visual gate

The artboards place the shelf arrow circles at x=1705–1771 absolute
(right edge 1771, i.e. 79px left of the content's right edge x=1850),
with the Arrows group's top varying per artboard (food&drink group:
top=46 relative). HOME lane coded top=5/16/24 per header variant and
right-aligns to the section edge; CHANNEL right-aligns likewise.
Resolve exact placement against the running app at the visual gate.
