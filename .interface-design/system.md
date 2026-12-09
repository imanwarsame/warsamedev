# Design System: Iman Warsame Portfolio

## Direction
Premium, calm, confident. A technical product lead who is also a chartered civil engineer and a hands-on developer. Fewer elements, better executed. Depth is used with restraint: one signature 3D moment, soft layered shadows, subtle pointer and scroll response.

## Narrative
Home: Hero, 01 Selected work, 02 Credentials, 03 Contact. Everything else (side projects, writing, reading, photography) lives on `/more`.

## Tokens
All colours, shadows and spacing are CSS variables in `src/styles.css`, keyed on Mantine's `data-mantine-color-scheme`. Use the variables, not hex values.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f4f3fb` | `#070d1f` | page |
| `--bg-elev` | `#ffffff` | `#0e1628` | cards, form, proof strip |
| `--bg-tint` | `#ecebf8` | `#0b1225` | Credentials band, media wells |
| `--ink` | `#0f1222` | `#f4f5ff` | headings, primary text |
| `--ink-2` | `#464a62` | `#b4bbd0` | body text (7:1 or better) |
| `--ink-3` | `#5c6079` | `#8f97b0` | meta, labels (4.5:1 or better) |
| `--accent` | `#4f46e5` | `#a5b4fc` | metrics, links, active states |

Shadows: `--shadow-1` (rest) and `--shadow-2` (hover). Both are layered: a tight contact shadow plus a long, faint ambient one.

## Typography
- Display: Poppins 500 to 700. Body: Inter 400 to 600. Real weights are imported in `theme.tsx`.
- Hero name: `clamp(3rem, ..., 6.25rem)`, weight 600, tracking -0.04em.
- Section titles: `clamp(1.875rem, ..., 3.25rem)`, weight 600, tracking -0.025em, `text-wrap: balance`.
- Copy: left-aligned, at most two or three short lines per block, measure 30 to 40ch.
- Eyebrow: 12px, 600, 0.14em tracking, uppercase, accent, with a numbered index (`01`).
- No em dashes in copy.

## Layout
- Mobile-first. `.shell` is `min(100% - 2 * gutter, 1200px)`; gutter is 20px on phones, 40px from 768px.
- Section rhythm: `--section-y` = `clamp(4.5rem, ..., 8rem)`.
- Desktop compositions open up at 960px (nav links, feature rows side by side, hero 3D to the right).

## Hero
Three depth layers moved by the `--p` scroll variable: liquid chrome (slowest), the 3D bridge, then the text (fastest, fading). A veil gradient calms the chrome and guarantees contrast.

The bridge (`src/components/structure`) is one geometry rendered two ways:
- Live: `ogl` WebGL lines that construct themselves, then follow the cursor and scroll. Code-split and requested on idle.
- Static SVG of the same geometry for reduced motion, low-power devices (save-data, under 4 GB memory or under 4 cores) and no WebGL.

The role line keeps the scramble reveal. `DecryptedText` always exposes the real text to screen readers, reserves layout, skips the scramble with reduced motion, and restores the real text on every exit path.

## Work
- First two flagships: large feature rows (media 7/12, text 5/12, alternating). The rest: three-column cards.
- Every flagship has `outcome`, `role` and one `metric` in `ProjectsData.tsx`. Set `featured: true` for between three and five projects.
- Confidential work uses `visual` (runway, timeline, retaining-wall) instead of screenshots.
- `liveEmbed` loads a demo inline on request (768px and up). `loopVideo` plays a short muted clip in place of the still.

## Interaction
- Cards tilt up to 4 degrees towards a fine pointer, lift 4px and catch a soft highlight (`TiltCard`). Nothing happens on touch devices or with reduced motion.
- Sections fade up once on entering the viewport (`Reveal`, CSS only).
- Touch targets are 44px minimum; menu rows are 52px.

## Navigation
Floating glass pill. Background is 86% opaque on phones (and once scrolled on desktop) so content never shows through. Links: Work, Credentials (scroll), Writing, More (routes), plus the "Get in touch" primary button. Active state comes from a scrollspy on home and from the route elsewhere (`aria-current="page"`). Below 960px the links move into a disclosure menu.

## Performance
- The liquid chrome renders at 0.5 (phones) or 0.7 (desktop) resolution with no supersampling, and pauses when off-screen or the tab is hidden.
- The emailjs SDK loads on form submit.
- With reduced motion, the chrome is a single still frame and all transforms are disabled.
