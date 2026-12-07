---
_provenance:
  writtenBy: stardust:replica
  mode: bounded-single
  synthesizedFrom:
    - stardust/first-page/current/pages/index.json
    - stardust/first-page/lift/tokens.json
---

# DESIGN — strensiq.com (descriptive, bounded; values lifted from the source CSS)

## Palette
- Brand greens: `#005d55` (primary surface: quiz, life-with band, footer), `#004f48`, `#004a43`
  (pagination dots), deep `#002b27` (mobile header top). Accent lime `#69be28` (gradient end),
  teal `#0d7d89` (hero fallback).
- Yellow `#dfdf00` (display headings on green, Events button, footer titles); promo gradient
  `#ffffce → #f9f9a4 → #e0e008` (52deg).
- Cyan `#00a8e1` (Sign Up button, video button, quiz icon discs, side rail), `#0096c8` (mobile
  utility links), link blue `#113dcb` (ISI links), navy `#1b274d` (ISI bar).
- Text `#343434` on white; white on greens.

## Typography
- Body: azo-sans-web / Azo Sans (licensed) → substitute **Mulish** (self-hosted, OFL).
  Body large 18/30 ls .1px w500–600; ISI 18/26 ls .18px; utility 14/24; legal 12/20.
- Display: Druk Bold (licensed) → substitute **League Gothic** (self-hosted, OFL), always
  uppercase: promo years 90/90 ls .04em; hero h2 50/50 ls 1.47px; quiz h1 45/65 ls 3px;
  section h2 45/45 ls 2px; card h3 28/28 ls .56px.
- Nav: 14px w700 ls 1px uppercase, line-height 65px.

## Layout
- Container caps: header + hero grid + life-with + footer 1190px; quiz 1050px; getting-started
  980px; ISI 1160px. Bootstrap 4 grid, `box-sizing: border-box` throughout (source reboot).
- Header: absolute over the hero, black→transparent gradient, 132px; utility row (14px) above the
  main nav; Sign Up (cyan) + Events (yellow) 78×37 buttons. Mobile (<1024): fixed 133px header,
  utility row of 4–5 two-line links, hamburger + logo + Sign Up/Events.
- Fixed right side rail (≥768): 48px cyan column, 5 icon links (26px icons).
- Sticky ISI tray: fixed bottom 190px (50px navy header + 162px white scroll) until the in-page
  ISI is reached.

## Components (home)
- Anniversary hero (676px; illustration background + gradient), promo panel (283×548, offset
  −129px), copy column with Wistia video trigger.
- Let's Connect quiz: 3 white cards 265×426, radius 40, offset shadow 7px 7px rgba(52,52,52,.44),
  110px cyan icon discs; BACK/NEXT controls; 2-dot pagination.
- Getting Started: 2 columns (illustration 184×218, display h3, body, outline CTA).
- Life with STRENSIQ: image + yellow display h2 + quote + attribution on green.
- Footer: Alexion logo, disclaimer, legal links (left); Quick links + social (right).

## Breakpoints (source)
Bootstrap 576/768/992/1200 plus site steps 1024/1366 (min-width) and anniversary max-width
1504/1023/900/660/460/386. Gate widths 1440 and 360.
