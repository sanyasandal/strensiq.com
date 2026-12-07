# EDS conversion log — program cluster (template `program`, archetype what-is-strensiq-how-strensiq-works)

## Blocks owned by this cluster — authoring notes

### `iq-callout` (blocks/iq-callout) — template-slotted
One cell: the IQ mark image `<p><img></p>` → `.callout-graphic`; the statement `<h3>` (lime key terms as
`<strong>`, or `<em>` when the source term is italic) → `.callout-text`. DOM `.iq-callout > .callout-frame >
.callout > (.callout-graphic, .callout-text)`. Default look = program CalloutBlock (frame = l-grid/l-row/l-ten
edges, 6 rem rhythm, disc on the left edge, top edge < 768). `body.article` look = what-is-hpp
`.hpp-dtc-m-callout` (the article section's `.iq-callout-wrapper` keeps the frame) — verified against the
what-is-hpp prototype at 1440 / 768 / 360 (callout + h3 boxes identical). Variant `spaced` = the live #iq2
pb-5/mb-5 spacing (−3 rem bottom margin ≤ 1023).

### `how-sq-steps` (blocks/how-sq-steps) — reconstructive (NEW, the grey section's repeat group)
One row per step: image | statement `<p>` | variant word (cell 3, on every row: empty or `narrow`). Flattened
rows (image, text, image, text) are segmented on the image. `narrow` = the live `.frees-phosphate` 7 rem side
margins < 768 (`@variants`, `@ew-exempt metadata`). The section head (h2 + intro) stays default content in the
same section (style `grey`). Named after the live module classes (`how-sq-works` / `how-strensiq-works__picture`);
not `how-strensiq-works` — that is the header theme body class and would scope-collide.

### `data-table` (blocks/data-table) — reconstructive, built from the sibling capture (no prototype)
The live "tables" on how-strensiq-helps are outlined-text SVG images (stq-chart-studied-all-ages.svg,
strensiq-side-effectsB.svg; no `<table>`, no text). The block builds a genuine `<table>`: one block row per
table row; LEADING rows whose every non-empty cell is bold = `<thead>` (`th scope=col`); an empty header cell
right of a filled one widens it (colspan — the "Perinatal/Infantile-onset HPP" group); body rows: cell 1 =
`th scope=row`, the rest `td`; cell nodes move as authored (`<sup>` footnote marks allowed). Default look =
side-effects table (#005d55 band, lime 32.1 % / #dfeed5 32.1 % rows, artwork column widths
303/213/213/212/212); variant `studies` = one colour per study column (lime / #005d55 / #dfdf00 / #929497, tints
at 32.1 %, 1 px column rules). Lays out at the artwork width (1160 / 1158) and is zoomed to its column below
(JS ResizeObserver, measured value) as the live image scales. Fixture: stardust/.work/rollout/program/fixture/.
`chart-figure` stays default content (a picture + caption) as the library says — the program template's
`centered, chart` section style is its first use.

## Reused blocks — program variants (append-only, in templates/program/program.css)
- `hero-split.how-sq-helps` — image set 1 = ≥ 993 / 414–767 / < 375, 2 = 768–992, 3 = 375–413; white curve
  (row::after 100 px); content offsets 19/22/24/14.1 rem; section `align-items: center` ≥ 992 (the source's
  `[data-module]` rule out-ranks stretch); box left 5 %, 55 % ≥ 1366; h1 42 px / 1.22 px < 768; caption
  margin-left 0 at 1024–1188. NOT written into blocks/hero-split (coordinator instruction; the article log's
  "append to hero-split.css" note is superseded).
- `page-subnav` — program deltas: margin-bottom 0, ≥ 992 white 70 px top-left radius, jump button −85 px ≥ 1024.
- `video-promo-band.rwm` — internal-hero offsets (25 / 24.6 / 14.1 rem), 1100 / 1286 content cap, box 60 % /
  53.8 rem, header 42 → 56 → 65 px, no gradient, ≥ 992 margin-bottom 70 px. Wistia link
  `https://fast.wistia.net/embed/iframe/ob77y2e82u` (the block's popover).
- `cta-band.strensiq` — 8 rem / 15 px content padding (right 0 ≥ 1366), l-ten 20 px, title 700 / 1.57 px / 3 rem,
  copy 84 % ≥ 992, centred ≤ 991, CTA 16 px at every width.
- `patient-support-promo` — title 45 px / 0.035 em (42 px < 768; the block ships 38 px), quote copy 18 px < 768,
  photo offset −2 % until 1300.

## Page what-is-strensiq/how-strensiq-works — `content/what-is-strensiq/how-strensiq-works.html`
Metadata: Title / Description (source verbatim), `template: program`, `theme: how-strensiq-works` (header logo
160 px / hedright 1020 px ≥ 1366). Schema: stardust/eds-schema/what-is-strensiq-how-strensiq-works.json.

| prototype section | EDS | tier |
|---|---|---|
| HeroModule how-sq-helps | `hero-split (how-sq-helps)` | template-slotted |
| PageSubnav | `page-subnav` | reconstructive |
| #howhealthybonesareformed (FullStack .twoup) | default content, style `twoup`, id | default |
| CalloutBlock .iq | `iq-callout` | template-slotted |
| #howstrensiqworksinthebody (grey) | head default + `how-sq-steps`, style `grey`, id | default / reconstructive |
| rwm-hero | `video-promo-band (rwm)` | template-slotted |
| CenteredFullStack (chart) | default content, style `centered, chart` | default |
| .strensiq-treats | default content, style `centered, treats` | default |
| #iq2 | `iq-callout (spaced)` | template-slotted |
| patient support | `patient-support-promo` | template-slotted |
| looking-for-strensiq | `cta-band (strensiq)` | template-slotted |

## Deviations (recorded decisions)
- Hero headline authored `<h1>` (live `h3`, same look); rwm "REPLACE WHAT'S MISSING" authored `<h2>` (live `h3`).
- PageSubnav's hidden "SIGN UP" link (`display:none` at every width, broken href `/GET CONNECTED`) is not
  authored; its round-trip runs against the link panel (`--map 'page-subnav=section.pagesubnav
  .js-accordion__panel'`, 🟠 EXTRA eyebrow = the authored title).
- The live duplicate phone heading of the two-up is one `<h2>` (grid places it per width).
- `<sup>®</sup>` authored as a plain ® (live sup is 100 % size, −1 px); PO`<sub>4</sub>` kept as `<sub>`
  (chemical formula; styled as the source `.page-content sub`, no line-box growth). Live `target=_blank` on the
  internal HOW STRENSIQ HELPS CTA not reproduced.
- Media: 6 SVGs over the ~40 KB DA limit (5 embed raster PNGs or are 230–254 KB vectors: ALP-Helps, the three
  ALP step illustrations, both helps-chart SVGs) rasterised to PNG at 2–2.4× their rendered size
  (stardust/deploy/media-program/); `icon_iq.svg` (3 KB pure vector) stays SVG. Phone chart rendered at its
  source intrinsic 267 px (CSS). 15 files in stardust/deploy/media-program.json (scope `program`).
- ISI lead letter-spacing 0.77 px (how-strensiq-helps.css stray rule) scoped in templates/program/program.css
  (`body.program .isi …`); the isi block's `how-strensiq-helps` theme variant does the same if the coordinator
  prefers `theme: how-strensiq-works, how-strensiq-helps`.

## Gates (local, structural only)
- block-roundtrip `--ew` per block exit 0 and whole page exit 0 (EW 23/24, 1 declared exempt, 0 dead, 0 dup);
  maps: hero-split=section.how-sq-helps, page-subnav=section.pagesubnav .js-accordion__panel,
  iq-callout=section.iq, how-sq-steps=#howstrensiqworksinthebody, video-promo-band=section.rwm-hero,
  patient-support-promo=.hpp-dtc-m-hpp-patient-support, cta-band=.looking-for-strensiq.
- qa-gate: 36 ok, 2 warn (schema repeats ps/isi by order), 1 fail = header h=0 (C0 overlay chrome).
- Harness box parity vs prototype at 17 widths 320–1920: 0 boxes off by > 2 px in content (ISI at 375 −52 px
  and the footer at 360 −55 px are C0 chrome/fragment); typography sweep (size/weight/lh/ls/colour) clean at
  1440/1280/1024/768/500/360. Edit-mode drift 0 in program blocks (patient-support CTA 86→42 px is the article
  block's). Drive 1440/360: popover opens ob77y2e82u + Esc closes, jump click scroll + in-view active, sticky
  `.scrolled`, 0 page errors. delivery-lint 0/0/0; davids-model-lint 0 🔴 / 8 🟡 (D1 bespoke bands, D4 icon SVG
  pure vector 3 KB); localize-links --check PASS; npm run lint clean; freeze unchanged.
