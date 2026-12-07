# EDS conversion log — form cluster (template `form`, archetype request-a-starter-kit)

## Owned blocks — authoring notes (read first if you reuse them)

### `starter-kit` (blocks/starter-kit) — reconstructive, lint + round-trip clean

Section: default-content `<h2>` title (reabsorbed into `.starter-kit-title`, EW8) + the block + the
`pill-callout kit-contact` block; section-metadata `id | whatsinside`.

| row | cell 1 | cell 2 | cell 3 |
|---|---|---|---|
| image row | the kit `<img>` | empty | empty |
| one per item (8) | hotspot label `<p>` | card title `<p>` (a `<br>` = live break) + card copy `<p>` | side word `left` / `right` (default right, `@ew-exempt metadata`) |

Items split into two columns in order (first half / second half); positions over the photo (>= 992) are
per item order (`.hotspot-<n>`). Hotspot = generated `<a href="#">` holding the authored label `<p>`
(the prototype's `a.starter-kit-btns`); click → `.boxActive` + card `.active` + modal/area `.active`
(white 50 % veil); × (CSS glyph) / Enter / Space / Escape close. "TAP TO ZOOM" (< 992) is the decorative
block asset `blocks/starter-kit/tap-to-zoom.svg`.

### `sign-up-form` (blocks/sign-up-form) — reconstructive, ONE block for all four Sitecore forms

REGULATED PII (dynamics rows 1, 3–6): `form[data-submission="blocked"][novalidate]`, no `action`, no
endpoint, every submit path (`submit` event, the control, Enter in a field) is `preventDefault`ed —
the drive recorded 0 non-GET requests. Head = DEFAULT CONTENT before the block, reabsorbed (EW8):
images → `.next-steps-media` (1st `.main-image`, rest `.brands`; none = the one-column centred layout
of sign-up / peer-connects / hpp-star), heading → `.title`, `* Required` paragraph → `.required-text`,
first other paragraph → `.subtitle`, the rest → `.instructions`.

| cell 1 (kind, `@ew-exempt metadata`) | cell 2 | cell 3 |
|---|---|---|
| `first-name` `last-name` `email` `zip` `phone` `text` | label `<p>` ("First name*") | invalid message `<p>` |
| `select` | label `<p>` + `<ul>` of options (first = "Select one") | invalid message `<p>` |
| `opt-in` `age` `checkbox` | consent: `<p><strong>Term:</strong></p>` + copy `<p>` (or one `<p>` led by the `<strong>`) | — |
| `submit` | button label `<p>` | — |

Required = the label carries `*` (the visible legend's convention: "Opt-in:" optional on this page,
"Opt-in*:" required on hpp-star). Rules (`data-validate`): text → non-empty; email → live pattern;
zip → 5 digits; phone → empty or 10 digits (required phone: 10 digits); select → not the first
option; checkbox → checked. Field signatures checked against the four captures: request-a-starter-kit
(4 text + opt-in + 18+), sign-up / peer-connects / hpp-star (4 text + "I am a*" select + phone +
opt-in + 18+); their messages ("I am a is required.", "Please enter a 10 digit number.") are cell 3.
Sibling content and the one-column look are the sibling unit's (only a generic `:not(.has-media)`
frame ships).

## Reused blocks (article cluster) — this template's variants (append-only, templates/form/form.css)

All rules prefixed `body.form main` (template CSS loads before the block CSS; the prefix outranks it).
- `hero-split starting-strensiq` — images 1920 / tablet / mobile (item 1 >= 992, 2 = 768–991, 3 < 768),
  no gradient scrim, 284 px #f2f2f2 photo band + 240 px offset < 992, pre-title/box bottom 12 %, white
  curve + shadow >= 992, caption `<br>` < 992 only.
- `page-subnav` — 112 px min-height at all widths, jump button -72/30 (< 1024) and -70/10, the 1190 px
  / 15 px grid (>= 992) and 30 px gutters below, no 60 px bottom margin.
- `pill-callout kit-contact` — the stacked pill (< 992) / 958 px row pill, 75/85 px logo; carries the
  starter-kit section's bottom padding (70 / 126 px).
- `video-promo-band tips` — image set 1 >= 993 / 2 = 768–992 / 3 < 768, no scrim, -15 px box, 42/44 type
  below 992, box bottom 30 % / left -4 % >= 992.
- `cta-band support` — "LOOKING FOR HPP SUPPORT?": no 10/12 offset column, 60/10 px (< 992) and
  80 0 80 80 px frame, 45/45 title.

## Page — `content/getting-started-on-strensiq/request-a-starter-kit.html`

Metadata: Title / Description (source verbatim), `template: form`; no `theme` (default interior
header), `nav` / `isi` default. Schema: `stardust/eds-schema/getting-started-on-strensiq-request-a-starter-kit.json`.

| prototype section | EDS | tier |
|---|---|---|
| hero (starting-strensiq-hero) | `hero-split (starting-strensiq)` | template-slotted |
| PageSubnav | `page-subnav` | reconstructive |
| #whatsinside kit + hotspots | head default (reabsorbed) + `starter-kit` | reconstructive |
| callout pill | `pill-callout (kit-contact)` | template-slotted |
| #howtorequest form | head + images default (reabsorbed) + `sign-up-form` | reconstructive (interactive, blocked) |
| video band (tips-hero) | `video-promo-band (tips)` | template-slotted |
| looking for support | `cta-band (support)` | template-slotted |

## Deviations (recorded decisions)

- Hero headline authored `<h1>` (prototype `h3`, styled identically); band/kit/form titles `<h2>`.
- `sk-brands.svg` embeds a JPEG (`<image>` data URI) and is 66 KB → rasterized at 2x to
  `stardust/deploy/media-form/sk-brands.png` (808 x 368, shown at 404 px) — the DA preview refuses it.
- Hidden live "Required" spans (`field-validation-valid`, never shown — the live invalid state is the
  label colour) are not authored (roundtrip MISSING BODY 🟡 ×2). The submit `<input value>` becomes a
  `div.submit-btn[role=button]` holding the authored label `<p>` (EW7: no `<button>` hosts authored text;
  roundtrip 🟠 EXTRA eyebrow = that label, an `<input>` value on the prototype side).
- Checked-state tick (#28a745 box + white check) from the live styles_main `input:checked + label`
  rules (the prototype never showed a checked box); checkbox inputs stay focusable (opacity 0) instead of
  `display: none`.
- Opt-in term authored as its own `<p><strong>Opt-in:</strong></p>` (delivery-lint one-cta-per-p reads
  a `<strong>` + 2 links in one `<p>` as two CTAs); the block runs the two paragraphs inline.
- The pill's `mailto: OneSource@…` (leading space in the source href) normalized to `mailto:OneSource@…`.
- Schema: section-schema only reads `<section>`s, and the prototype's kit / form / CTA modules are
  `<div>`s → generated from a scratch copy (`stardust/.work/rollout/form/proto-sections.html`: those
  three as `<section>`, the nested pill moved beside the kit) so qa-gate's order pairing holds.
- Roundtrip map `starter-kit=.starter-kit__area`: the prototype kit `<div>` also holds the pill (its
  own block) — the area excludes it; the reabsorbed title then reports 🟠 EXTRA heading.

## Gates (local, structural only)

- block-roundtrip `--ew` per block exit 0 (7 blocks) and whole page exit 0 (EW 51/66, 0 dead,
  0 duplicated, 15 exempt). Maps: hero-split=section.starting-strensiq-hero,
  page-subnav=section.pagesubnav, starter-kit=.starter-kit__area,
  pill-callout=section.hpp-dtc-callout-fill-block, sign-up-form=.hpp-dtc-m-next-steps-form,
  video-promo-band=section.tips-hero, cta-band=.hpp-dtc-looking-for-resources.
- ew-editability-probe `--simulate-editor`: drift 0, block Δh 0 on every block.
- qa-gate (harness + template meta, `--full-bleed hero-split,video-promo-band,cta-band,sign-up-form,isi`):
  34 ok / 1 fail = header h=0 (overlay chrome, the known C0 harness limitation); schema units 3/3.
- Interaction drive at 360 / 800 / 1000 / 1440 / 1920 (`probes/drive.mjs`): every module box equals the
  prototype's within 1 px; hotspot open/close; empty submit → 4 `.form-control-invalid`, 4 messages,
  focus on ZIP, 18+ label #dc3545; valid fill → 0 invalid; 0 non-GET requests; Wistia popover
  nbtg3apoiz opens / Esc closes; 1 h1; section ids present; 0 page errors.
- delivery-lint 0/0/0; davids-model-lint 0 🔴 / 5 🟡 (D1: bespoke template-slotted bands);
  localize-links `--check` PASS; eslint + stylelint clean on the cluster's files (`npm run lint` fails only
  on blocks/data-table, the program cluster's in-flight file); foundation-freeze check unchanged.
