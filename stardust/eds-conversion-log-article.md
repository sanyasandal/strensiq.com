# EDS conversion log — article cluster (template `article`, archetype what-is-hpp)

## Shared interior blocks — authoring notes (read first if you reuse them)

### `hero-split` (blocks/hero-split) — template-slotted, lint + round-trip clean

Row model: ONE cell (any number of rows/cells also works — the block reads one flat node list):

| order | authored node | lands in | notes |
|---|---|---|---|
| 1…n | `<p><img …></p>` per image, WIDEST FIRST | `.hero-bg > .hero-bg-item.hero-bg-item-<i>` | the art-direction set (desktop, tablet, phone). `.hero-bg-count-<n>` is on `.hero-bg`. Without a variant only item 1 shows; a variant's CSS maps items to widths. First image gets `loading=eager` + `fetchpriority=high` |
| next | `<p>` caption BEFORE the heading ("RAY, HPP star") | `.content > .pre-title` | white condensed uppercase caption; any number of `<p>` |
| next | the heading — author `<h1>` (the page's single h1) | `.hero-box > .header` | the wrapper carries the type (yellow display face, cyan rule `::before`); the authored h1 inherits. A `<br>` in it is an editorial break |
| rest | every node after the heading (body `<p>`, attribution `<p>`, `<ul>`) | `.hero-box > .hero-text` | white body copy |

DOM: `.hero-split.<variant> > .hero-bg.hero-callout-cntr + .hero-row > .content > (.pre-title, .hero-box)`.
`.hero-box` is the cell the header's side rail sizes to (first `main .hero-box`).

Variants (block class, `Hero Split (what-is-hpp)` in DA):
- (none) — the generic live `internal-hero` cascade (offsets 16.2 / 23.6 / 14.1 rem, box 60 % max at
  >= 992, `.hero-box > p` margins 2.5 / 2.3 rem). Your page's variant adds only its deltas.
- `what-is-hpp` — page CSS of /what-is-hpp: white curve + shadow, flex at every width, `.wishpp`
  offsets (19.5 / 20 / 22.5 / 23.5 / 24.5 / 18 / 13 rem), box max 65.9 rem, image set
  1 = >= 993 + < 375, 2 = 414–992, 3 = 375–413, headline `<br>` only >= 768.
- `how-sq-helps`, `starting-strensiq` (library names) are NOT written yet — the program / form
  owners add them to `blocks/hero-split/hero-split.css` as `.hero-split.<variant>` rule groups
  (append-only, one comment header per variant; never edit the generic or another variant's rules).

### `page-subnav` (blocks/page-subnav) — reconstructive, lint + round-trip clean

Row model: ONE cell: an optional title `<p>` ("WHAT IS HPP?", shown before the links >= 1024 only)
+ a `<ul>` of `<a href="#<id>">` links (links authored one per `<p>` also work). Each target is a
section whose section-metadata carries an `id` row (delivered as `data-id`; the block copies it to
the section `id` — e.g. `id | hppandalp`). The root carries `.subnav-intersected` (header floating
sub-nav flag). The round jump button is generated (CSS background `blocks/page-subnav/jump-btn.svg`,
href = the first link). "Jump to" below 1024 is CSS generated content (live).
Behaviour (restoreAtDelivery): in-view active link at the viewport middle line (100 ms leading +
trailing throttle; mirrors `.active` onto `.floating-subnav-menu a`), first link active at rest;
same-page link clicks animate the scroll (1000 ms swing, -130 px >= 1024 / -56 px below); sticky
`.scrolled` bar >= 1024 from block top + 60 px until `main .isi-in-page-header`, hidden after.
No variants.

### Other shared blocks (row models)

- `video-promo-band` — one cell: 1…n images widest first (default: item 1 >= 768, item 2 below), `<h2>`,
  and ONE `<p>` whose only content is a Wistia link (`https://fast.wistia.net/embed/iframe/<id>`): it becomes
  the play-disc trigger (href read, anchor unwrapped — EW6). Popover = overlay rgb(0 0 0/50%), 1280x720 iframe,
  close / Esc / overlay click. Variants `tips`, `rwm` not written (their owners append them).
- `patient-support-promo` — one cell, in order: photo image, `<h2>`, body `<p>`, CTA `<p><strong><a>`, logo
  images (OneSource, STRENSIQ), quote `<p>`(s), attribution `<p>` last. The 768–991 logo copy is a stripped clone.
- `cta-band` — one cell: `<h2>`, copy `<p>`, CTA `<p><em><a>` (white outline). Copy `<br>`s: 1st shows >= 992,
  2nd only 992–1199. Variant `strensiq` not written (program owner).
- `pill-callout` — one cell: icon image + copy `<p>`; rebuilds the live double container (86 % / 958 px max).
- `skeleton-hotspots` — row 1: diagram image | empty; one row per hotspot: label `<p>` | `<p><strong>Title</strong></p>`
  + `<ul>`. Positions follow row order (1–6). Section default content is reabsorbed into the left column.
- `faq` — one row per Q/A: `<h2>` question | answer `<p>`s (Wistia links in answers open the popover);
  generated `<hr>` separators. Built from the faqs capture + live computed styles (no prototype).
- `do-dont` — one row per list: header artwork image | items as icon-image `<p>` + text `<p>` pairs. Built from
  the tips capture + live computed styles (no prototype).
- NEW (repeat groups the library left to this cluster, named after the live class — add to the library):
  `how-doctor-diagnose` (statement `<h3>` | empty; one row per criterion image | caption; footnote `<p>` | empty)
  and `specialist-help` (one row per specialist: icon | `<h3>` + `<p>`; laid out two per line).

## Page what-is-hpp — `content/what-is-hpp.html`

Metadata: Title / Description (source verbatim), `template: article`; no `theme` (no chrome variant applies — the
interior header is the default), `nav` / `isi` default. Section ids via section-metadata `id` rows (hppandalp,
signsandsymptoms, howitsdiagnosed, specialistswhocanhelp). Schema: `stardust/eds-schema/what-is-hpp.json`.

| prototype section | EDS | tier |
|---|---|---|
| hero (HeroModule what-is-hpp-hero) | `hero-split (what-is-hpp)` | template-slotted |
| PageSubnav | `page-subnav` | reconstructive |
| #hppandalp | default content + style `hpp-alp` + `iq-callout` (program cluster's block) | default / — |
| #signsandsymptoms | `skeleton-hotspots` (reabsorbs the copy) | reconstructive |
| symptoms icons panel | head default + `icon-columns (symptoms)` + `pill-callout`, style `icon-panel, symptoms` | reconstructive / template-slotted |
| #howitsdiagnosed | head default + `how-doctor-diagnose`, style `diagnose` | reconstructive |
| quote (what-is-hpp-quote) | `quote-band (article)` (home's block; article look in templates/article) | template-slotted |
| conditions icons panel | head default + `icon-columns (conditions)`, style `icon-panel, conditions` | reconstructive |
| video band | `video-promo-band` | template-slotted |
| #specialistswhocanhelp | head default + `specialist-help`, style `specialists` | reconstructive |
| patient support | `patient-support-promo` | template-slotted |
| looking for resources | `cta-band` | template-slotted |

`templates/article/article.css` also carries the article looks of home's `icon-columns` (symptoms, conditions) and
`quote-band` (article), as the home cluster's JSDoc delegates.

## Deviations (recorded decisions)

- Hero headline authored `<h1>` (live/prototype `h3`, styled identically); single h1 on the page.
- Skeleton labels are `<p>` (a heading tripped ROLE SWAP vs the live spans); library said `<h3>`.
- do-dont header = the live "Do"/"Do not" artwork image, not a `<h3>` (live has no text heading); the 2nd item of
  each list is centred as live, but the live `mt-lg-n5` raise of "Do not shake…" (-30 px >= 992) is not ported
  (~15 px text offset); the whitespace-only `<p>&nbsp;</p>` after item 3 is dropped (#112; -27 px at 360).
- Diagnose figures: one DOM restyled < 768 instead of the live duplicate mobile copy (roundtrip MISSING BODY 🟡 =
  the duplicate + U+200E marks); the plus sign is a CSS background (decorative).
- Responsive `<br>`s reproduced by CSS on the block / section (hero h1 >= 768, cta-band >= 992 / 992–1199,
  diagnose h3 >= 992, conditions intro >= 992, quote >= 992, quote title < 768); always-hidden live brs omitted.
- `<br><br>` kept inside the diagnose intro paragraph (source copy).
- Media: `skeleton.svg` minified (ids/data-name stripped, 40,604 → 35,497 B, under the ~40 KB preview limit) —
  `stardust/deploy/media-article/skeleton.svg`; 24 files in `stardust/deploy/media-article.json` (scope `article`).
- Wistia: same media ids (1ydl2nws1m; faqs cxyn00hlwy, iaxk7hepy); playback needs the owner's Wistia domain
  allowlist to include the aem.page/aem.live hosts.

## Gates (local, structural only)

- block-roundtrip `--ew` per block exit 0; whole page exit 0 (EW 78/78, 0 dead, 0 duplicated); maps:
  hero-split=section.what-is-hpp-hero, page-subnav=section.pagesubnav, skeleton-hotspots=#signsandsymptoms,
  icon-columns=".hpp-dtc-icons-panel .row.content-holder", pill-callout=section.hpp-dtc-callout-fill-block,
  how-doctor-diagnose=#howitsdiagnosed, quote-band=.hpp-dtc-life-with, video-promo-band=section.live-with-confidence-hero,
  specialist-help=#specialistswhocanhelp, patient-support-promo=.hpp-dtc-m-hpp-patient-support,
  cta-band=.hpp-dtc-looking-for-resources, iq-callout=.hpp-dtc-m-callout.
- faq / do-dont against capture fixtures (stardust/.work/rollout/article/*-fixture.html, file:// capture):
  do-dont exit 0; faq EW 30/30, its 3 🔴 are fixture artefacts (live `<sup>™</sup>` spacing in "OneSource ™").
- qa-gate (harness + template meta): 39 ok, 2 warn (hero/isi full-bleed = correct), 1 fail = header h=0
  (overlay chrome, the known C0 harness limitation).
- Interaction drive (1440 / 360): hotspot open/close, jump scroll + in-view active, sticky `.scrolled`, video popover
  open + Esc, one logo row, 0 page errors. delivery-lint 0/0/0; davids-model-lint 0 🔴 / 9 🟡 (D1 bespoke
  template-slotted bands, D4 14 pure-vector SVGs); localize-links --check PASS; npm run lint clean; freeze check 0.
