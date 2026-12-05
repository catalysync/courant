# Courant × Craftwork — the pixel-precise rebuild

Source of truth: `design-spec/*.json` — extracted verbatim from
`Youtube Concept by Craftwork.sketch` (exact frames, colors, type, radii).
The rebuild copies the design's exact values; screens fill with courant's
real content (seeded videos, real thumbnails) instead of the file's
placeholder images.

## The pinned token contract (shadcn CSS variables, both themes)

| Token | Dark | White | Notes |
|---|---|---|---|
| background | `#17171e` | `#ffffff` | artboard `backgroundColor` (verified on all 6 dark artboards). `#000000` is NOT the page bg — it is the duration-badge/scrim fill |
| surface (cards) | `#1f2022` | `#f1f1f1` | video cards, menus |
| elevated | `#282828` / `#17171e` | `#ebebeb` | hover, chips, popovers |
| foreground | `#ffffff` | `#19202c` | primary text |
| muted-foreground | `#c2c2c2` / `#898989` | `#898989` | secondary text |
| brand | `#ff0000` | `#ff0000` | subscribe, logo accent |
| overlay | `rgba(0,0,0,.15)` | `rgba(0,0,0,.15)` | duration badges, scrims |
| info accent | `#2196f3` | `#2196f3` | rare (links) |

- **Font:** Muli (renamed **Mulish** on Google Fonts) — `next/font/google`, weights 400/700
- **Type scale (exact from file):** 10, 12, 13, 14, 16, 18, 20, 22, 26, 36
- **Radii:** cards 12–14, buttons/pills 20–22, small 3–5
- **Layout grid:** 1920 canvas, sidebar 31→165 (134px menu), topbar 80px, content x=255, 12-col 1700px content width

## Screens ↔ artboards

| Artboard (dark + white) | Courant surface | Lane |
|---|---|---|
| home-page | feed views (modules/home/ui/{views,sections,components}) | HOME |
| video-player-page + panel 12 | modules/videos/ui + modules/comments/ui | WATCH |
| channel-page + panel 11 | modules/users/ui + modules/subscriptions/ui | CHANNEL |
| panels 10 (up-next cards) | shared video-card component | DS (component) → used by WATCH |

Non-artboard surfaces (search, playlists, studio, admin, live, auth, account,
notifications) inherit the token system + restyled primitives — consistent
language, no pixel target.

## Lane ownership (exclusive)

- **DS** — design system + shell: `app/globals.css`, `tailwind.config.ts`,
  `components/ui/**`, `components/theme-toggle.tsx`, shared components
  (`empty-state`, `error-state`, `user-avatar`, `filter-carousel`,
  `infinite-scroll`, `responsive-modal`), `modules/home/ui/layouts/**`
  (sidebar Menu + topbar Search/Icons/Userpic from home-page.json).
- **HOME** — `modules/home/ui/{views,sections,components}/**`,
  `app/(home)/feed/**` pages.
- **WATCH** — `modules/videos/ui/**`, `modules/comments/ui/**`.
- **CHANNEL** — `modules/users/ui/**`, `modules/subscriptions/ui/**`.
- **SEED** — `scripts/**`, `modules/studio/server/**` (adds the missing
  Stream direct-upload endpoint), seed data from the video inventory.
- **I** (main agent) — design-spec, reconciliation, gate, cross-cutting fixes.

## Seeding inventory (verified via ffprobe)

Shorts (vertical 2160×3840, 4K): eng-×9, riso-×7, gta6-×4, apple26-×4, ps-×3,
sqli-×2, gradient-descent-×2, captcha-×2, discord-rust, cct-pony, nvidia-ceo,
insta360, alarm-clocks, subnet — 40 files.
Wide (16:9): linux-netsec (4K 12:28), Notes.webm (4K 4:26) from Downloads;
osi-×5 + networking-×3 (1080p explainers) from ~/Documents/code.

Playable ingest requires a Cloudflare API token with Stream edit
(`wrangler login` or `CLOUDFLARE_API_TOKEN`). Until then: all metadata,
channels, categories, comments, playlists + ffmpeg-extracted poster thumbnails
land in D1; `streamUid` waits for the token.

## Gate (main agent, after lanes)

`npm run build` + `tsc --noEmit` + lint + geometric spot-check of built DOM
against design-spec values + honest report of every deviation.
