<!-- stardust:provenance
  writtenBy: stardust:extract
  writtenAt: 2026-12-07T10:32:00Z
  readArtifacts:
    - stardust/current/_computed-styles.json
    - stardust/current/_brand-extraction.json
    - stardust/current/DESIGN.json
    - stardust/current/pages/*.json
    - https://strensiq.com/Content/Alexion_strensiq_com_redesign/{styles,css}/*.css
  synthesizedInputs: []
  stardustVersion: 0.10.0
-->
---
name: STRENSIQ.com (current state)
description: Official STRENSIQ® (asfotase alfa) patient website — deep teal, lime condensed caps, regulatory ISI tray
colors:
  teal: "#005d55"
  lime: "#dfdf00"
  lime-hover: "#bdbd00"
  sky: "#00a8e1"
  sky-hover: "#0084b1"
  isi-navy: "#1b274d"
  ink: "#343434"
  white: "#ffffff"
  green: "#69be28"
  link: "#113dcb"
  tint: "#ecf8fe"
  hairline: "#eaeaea"
typography:
  display-hero:
    fontFamily: "Druk-bold, sans-serif"
    fontSize: "65px"
    fontWeight: 400
    lineHeight: "62px"
    letterSpacing: "1px"
  display-section:
    fontFamily: "Druk-bold, sans-serif"
    fontSize: "45px"
    fontWeight: 400
    lineHeight: "45px"
    letterSpacing: "1.57px"
  display-section-alt:
    fontFamily: "Druk-bold, sans-serif"
    fontSize: "42px"
    fontWeight: 700
    lineHeight: "42px"
    letterSpacing: "1.22px"
  display-card:
    fontFamily: "Druk-bold, sans-serif"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: "28px"
    letterSpacing: "0.56px"
  subhead:
    fontFamily: "azo-sans-web, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: "28px"
    letterSpacing: "0.36px"
  body:
    fontFamily: "azo-sans-web, Arial, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: "30px"
    letterSpacing: "0.2px"
  ui:
    fontFamily: "'Azo Sans', sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "1px"
  cta:
    fontFamily: "azo-sans-web, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.6
    letterSpacing: "1.6px"
  footer-heading:
    fontFamily: "azo-sans-web, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "30px"
    letterSpacing: "1px"
rounded:
  none: "0px"
  card: "15px"
  callout: "30px"
  callout-lg: "36px"
  circle: "50%"
spacing:
  button-y: "9px 8px 6px"
  cta-pad: "5px 23px"
  footer-pad: "46px 0 63px"
components:
  button-primary:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.white}"
    typography: "{typography.ui}"
    rounded: "{rounded.none}"
    padding: "9px 8px 6px"
  button-primary-hover:
    backgroundColor: "{colors.sky-hover}"
  button-events:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.teal}"
    typography: "{typography.ui}"
    rounded: "{rounded.none}"
    padding: "9px 8px 6px"
  button-events-hover:
    backgroundColor: "{colors.lime-hover}"
  button-outline:
    textColor: "{colors.teal}"
    typography: "{typography.cta}"
    rounded: "{rounded.none}"
    padding: "5px 23px"
  button-outline-hover:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.white}"
  button-outline-inverse:
    textColor: "{colors.white}"
    typography: "{typography.cta}"
    rounded: "{rounded.none}"
    padding: "5px 23px"
  button-outline-inverse-hover:
    backgroundColor: "{colors.white}"
    textColor: "{colors.teal}"
  hero-panel:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.white}"
  isi-bar:
    backgroundColor: "{colors.isi-navy}"
    textColor: "{colors.white}"
  footer:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.white}"
    padding: "46px 0 63px"
---

## Overview

STRENSIQ.com is a regulated pharma patient site for a rare-disease enzyme therapy. Its visual identity is a **tri-colour system**:
- **deep teal** `#005d55` for hero panels, bands and the footer;
- **lime** `#dfdf00` for display type and the Events button;
- **action blue** `#00a8e1` for the primary button, the Wistia play buttons and the social rail.

The neutrals are white and a warm ink `#343434`. The signature move is **poster-like condensed all-caps headlines** in Druk: lime on teal in heroes and bands, teal on white in body sections. These sit beside warm, named patient photography (for example "JULIANA, LIVING WITH HPP").

Every page carries regulatory furniture:
- a fixed bottom **ISI tray** (navy `#1b274d` bar, "IMPORTANT SAFETY INFORMATION INCLUDING BOXED WARNING & INDICATION", +/- expand);
- the full ISI in-flow before the footer;
- a utility bar linking the Prescribing Information, Patient Prescribing Information and Instructions for Use PDFs;
- a leaving-site interstitial on outbound links.

Evidence: `_computed-styles.json#aggregate` (palette weights: ink 3196, white 2084, teal 1028, sky 449, lime 404) and the vision check in `_crawl-log.json#visionCheck`.

## Colors

| token | hex | role | evidence |
|---|---|---|---|
| teal | `#005d55` | primary surface: hero panels, quote and CTA bands, footer, h2 on white, outline buttons | census weight 1028 (heading 215, text 417, bg 138) |
| lime | `#dfdf00` | display headlines on teal, Events button, chart fills; hover `#bdbd00` | weight 404 (heading 130, bg 42) |
| sky | `#00a8e1` | primary button (Sign Up), Wistia play buttons, social rail; hover `#0084b1` | weight 449 (button-bg 51) |
| isi-navy | `#1b274d` | ISI tray and bar background | `#ISI` selectors |
| ink | `#343434` | body text | weight 3196 |
| green | `#69be28` | DO labels, `--green` custom prop | tips page |
| link | `#113dcb` | in-copy links | weight 294 |
| tint / hairline | `#ecf8fe` / `#eaeaea` | light section tint / borders | |

Bootstrap defaults leak in: `#007bff` for utility links on mobile and `#212529` for nav text. They are part of the source and are preserved in the replica.

## Typography

- **Display.** `Druk-bold` (self-hosted Druk Bold, Commercial Type) is always uppercase with tracking of +1 to +3 px. Observed sizes:
  - hero: 65/62 at 1440, 42/44 at 360;
  - section h2: 45/45 or 42/42;
  - card h3: 28/28 (30 at mobile);
  - h4: 22/22 (30/26 at mobile).
  - Home: h2 50/50 white and h1 45/65 lime.
  - `Druk Web` (self-hosted) and `A750-Sans` (anniversary badge) appear on a few headings.
- **Body.** `azo-sans-web` (Adobe Fonts kit `zfd3sco`) 18/30 at 400. Subheads 18/28 at 700 in teal. Footer headings 20/30 at 700 in lime.
- **UI.** `Azo Sans` (self-hosted woff2) 14 px 700 uppercase with +1 px tracking, for header buttons and nav.
- **CTA.** azo-sans-web 16 px 700 uppercase with +1.6 px tracking.
- **Icons.** Font Awesome 4.7 (`fa-angle-right` chevrons) and swiper-icons (home carousel).
- **Scale audit:** ad-hoc (72 → 45 → 20 → 16). These kits load but are never rendered: sweet-sans-pro, interstate, new-spirit, Work Sans, cubano-sharp, azo-sans-uber. A replica need not load them.
- **Licensing:** every rendered face is licensed except Font Awesome (OFL/MIT). See `_brand-extraction.json#type.files` and owner decisions A7/A8 in `stardust/dynamic-features.md`.

## Layout

- **Grid.** Bootstrap 4.5 with page-specific CSS.
- **Source breakpoints** (`@media` counts in the site CSS):
  - **0–767** mobile;
  - **768–1023** tablet;
  - **≥1024** desktop. 1024 is the dominant split (`max-width:1023` ×98, `min-width:1024` ×77).
  - Bootstrap's 576/768/992/1200 also apply, with a 1366 refinement.
  - The replica keeps the source's breakpoints: 768 and 1024 as primary, 992/1200 secondary.
- **Content caps** (cap-probe, `DESIGN.json#extensions.breakpoints`, probe width 2560):
  - The shell is fluid: sections are full-bleed backgrounds.
  - Content is capped at **1200 px** on interior templates: what-is-hpp, how-strensiq-works, request-a-starter-kit and ISI. ISI is a 1200 shell.
  - Content is capped at **1160 px** on the videos page and 404.
  - The home page is fluid, with module caps at 1190/1160/1050/980.
  - `capRegister` lists 4 divergences: the contentMaxWidth varies across archetypes, single-module caps of 1286 (how-it-works hero) and 1136 (ISI). They are recorded for the inconsistency register, which stays empty in a pure replica, so the replica reproduces each per template.
- **Header.** `position:absolute` over the hero, 132 px tall at 1440, with a black→transparent scrim and white logo. A utility row carries ISI, PI, PPI, IFU and Visit HCP Site. The main nav has 4 dropdown items, followed by the Sign Up (sky) and Events (lime) buttons. On mobile the header is `#mobile-header` with a white/green logo swap.
- **Interior hero.** Split layout: photo at about 55% on the left with a lime uppercase caption at bottom-left, and a teal panel on the right holding the lime Druk headline, white body and an optional quote.
- **Fixed elements.** The ISI tray sits at the bottom of the viewport. A social/share rail sits on the right edge.
- **Overflow.** resources, how-to-use and what-is-hpp overflow horizontally on the source at 1440 (screenshots 1455/1552/1495 px).

## Elevation & Depth

The site is mostly flat. The one shadow is on the nav dropdown panels, `rgba(52,52,52,.05) 0 0 2px 2px` ×51. Depth comes from colour blocking (teal panels on white) and photography, not shadows. The header scrim gradient is the only gradient besides a near-white hero fill (`#f4f4f4→#f4f0f0`).

## Shapes

- Buttons are always square (`border-radius:0`).
- Circles at 50% (×70): portraits, icon discs, play buttons.
- Callout and card radii are 15 px (cards and the OneSource promo), 30 px (the HPP and ALP panel) and 36 px (pill callouts).
- Hairline dividers are `rgba(150,150,150,.3)`.

## Components

There are 27 module candidates in `DESIGN.json#extensions.modules` (status `candidate`).
- **Chrome:** site-header, isi-tray, site-footer, social-rail, exit-interstitial.
- **Heroes:** hero-split (13 pages), hero-home.
- **Navigation:** page-subnav (7).
- **Sections:**
  - section-heading, icon-columns, pill-callout, iq-callout;
  - quote-band, video-promo-band, video-grid, card-grid, card-carousel;
  - patient-support-promo (5), cta-band (5).
- **Forms and widgets:** sign-up-form (6, regulated), lets-connect-quiz.
- **Content blocks:** faq-list, data-table, chart-figure, skeleton-hotspots, do-dont-list, journey-timeline.

Buttons:
- **Primary** (sky, white, Azo Sans 14/700 caps, padding 9/8/6) turns `#0084b1` on hover.
- **Events** (lime, teal text) turns `#bdbd00` on hover.
- **Outline** (1 px teal, teal text, 16/700 caps +1.6, padding 5/23) inverts to teal background with white text.
- **Outline-inverse** (on teal) inverts to a white background with teal text.

## Do's and Don'ts

- Do keep the ISI tray visible at the first viewport on every page, and the full ISI before the footer.
- Do set headlines in condensed all-caps Druk. Lime on teal, teal on white; never lime on white for body copy.
- Do keep buttons square and uppercase.
- Don't add shadows, rounded buttons or new colours. A pure replica has an empty inconsistency register.
- Don't let outbound links bypass the leaving-site interstitial.
