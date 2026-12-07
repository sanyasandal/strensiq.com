# EDS block library — strensiq.com (locked at C0, 2026-12-07)

One row per EDS block for the whole site (7 templates, 20 pages). Names come from the 27-module catalog
(`DESIGN.json` `extensions.modules`) or the live class when the catalog has no module; the Sitecore container
names in `stardust/rollout/coverage/blocks.json` (HeroModule, FullStack, PageSubnav …) are NOT the library.
Default content (headings, prose, single images, buttons) stays default content (D1); a section that needs a
look gets a section `style` from its template's stylesheet (below), never a wrapper block.

**Templates** (page metadata `template` → body class + `/templates/<name>/<name>.css`, loaded by `scripts.js`
before first paint; the file belongs to the template's cluster, outside the frozen foundation):

| template | archetype (gated) | pages |
|---|---|---|
| `home` | index | index |
| `article` | what-is-hpp | what-is-hpp, life-with-strensiq-faqs, life-with-strensiq-how-to-use-strensiq, life-with-strensiq-tips-for-using-strensiq |
| `program` | what-is-strensiq-how-strensiq-works | what-is-strensiq-how-strensiq-works, what-is-strensiq-how-strensiq-helps |
| `listing` | getting-started-on-strensiq-strensiq-videos | getting-started-on-strensiq-strensiq-videos, getting-started-on-strensiq-resources, events |
| `form` | getting-started-on-strensiq-request-a-starter-kit | request-a-starter-kit, getting-started-on-strensiq-peer-connects, life-with-strensiq-hpp-star, sign-up |
| `static` | important-safety-information | important-safety-information, site-map |
| — (code file `404.html`) | 404 | 404 |

The 3 empty source stubs (`/what-is-strensiq`, `/getting-started-on-strensiq`, `/life-with-strensiq`) are
redirects (dynamics #20), not pages.

## Chrome (C0 — frozen foundation)

| block / runtime | catalog ids | variants (body class ← metadata) | decode tier | authored model | converted by | pages |
|---|---|---|---|---|---|---|
| `header` | site-header, social-rail (+ dynamics #21 header-chrome, #22 floating-subnav) | `anniversary` (home mobile bar), `header-alt` (white interior header, logo-alt), `how-strensiq-works` (logo 160 px / hedright 1020 px ≥ 1366) ← `theme` | template-slotted | `/nav` document, 7 sections in order: brand link · utility `<ul>` · desktop nav `<ul>` (nested = dropdown) · mobile side-nav `<ul>` (nested = group, label = text) · tools `<ul>` (Sign Up, Events) · floating sub-nav `<h3>` + jump-link `<ul>` · side-rail `<ul>` of `:icon:` links; optional 8th = cookie-disclaimer copy. `nav: /nav-isi` = the ISI page's variant (no STRENSIQ Videos item, cookie bar) | C0 | all 19 chrome pages |
| `footer` | site-footer | `header-alt` (static template: logo ≤ 175 px, padding-inline 2.15rem) | template-slotted | `/footer` document, 3 sections: quick links `<h3>` + `<ul>` (a `<br>` = the live line break; first/last links break < 768 and ≥ 992, the others ≥ 992) · social `<h3>` + `<p>` of `:facebook-icon:` links · legal `:alexion-logo:` link, copy `<p>`, legal `<ul>` | C0 | all 19 chrome pages |
| `isi` | isi-tray (dynamics #7) | `how-strensiq-helps` (0.77 px ISI lead letter-spacing) ← `theme`; `isi-tray-off` ← `isi: tray-off` metadata or 404 | template-slotted | auto-block: `scripts.js` appends it as the last section (`isi: off` suppresses — the ISI page; `isi: /path` swaps the fragment). `/fragments/isi`: banner `<p><strong>` · tray copy · in-page copy (13 elements each, structure-keyed CSS: first 3 = 16 px boxed-warning lead, first `<ul>` = rounded 2-col) | C0 | 18 pages (all chrome pages except important-safety-information); tray parked off-screen on 404 + site-map |
| exit-link interstitial (`scripts/delayed.js` + `styles/lazy-styles.css`) | exit-interstitial (dynamics #8) | HCP copy vs third-party copy, by host | runtime | `/fragments/exit-modal`: `<h3>` + HCP `<h5>` + third-party `<h5>` · `<p>Continue</p>` `<p>Stay on Strensiq.com</p>`. ignore-popup / external-social-link re-derived from the href (alexiononesource, cookiereports, hppregistry, alexion.com/Legal + /contact-alexion + `https://alexion.com/` → no modal; facebook/instagram/youtube/softbones/rarediseases/kidscaringforkids/globalgenes → third-party copy) | C0 | all pages |
| cookie-disclaimer bar (in `header`) | — (dynamics #15 is the CMP, decided-out) | — | runtime | 8th `/nav` section; shown until × sets `cookieDisclaimer=true`; main margin-top = mobile bar height | C0 | important-safety-information (via `/nav-isi`) |

Chrome contracts content blocks must honour: the interior hero's cell carries `.hero-box` (the side rail sizes
to the first one); the page sub-nav root carries `.subnav-intersected` (the floating sub-nav flag observes it
after `sections:loaded`); blocks never emit a `<header>` element (#107). Tags/CMP do not ship (dynamics 15–17).

## Content blocks (clusters)

Owner = the archetype unit that converts the block first; other templates reuse it after that unit is `done`
(clusters are disjoint by block, so a reuser waits for the owner or ships a scoped variant in its own CSS).

| block | catalog ids | variants (class) | decode tier | authored row model | converted by (owner) | pages using it |
|---|---|---|---|---|---|---|
| `hero-home` | hero-home | — | template-slotted | one cell: eyebrow `<p>`, `<h1>` (11 Years…), body, desktop + mobile `<picture>` | index (home) | index |
| `lets-connect` | lets-connect-quiz, card-carousel, sign-up-form (#2) | — | reconstructive (interactive, state machine) | head as default content; one row per step-1 card (picture, `<h3>`, text); one row per step-2 option; one row per recommendation result (`<h3>`, `<h2>`, links); final row = the blocked sign-up form (field rows as `sign-up-form`). Submission blocked (A1) | index (home) | index |
| `icon-columns` | icon-columns | `getting-started` (home 2-up HPP Support), `symptoms` (lists under each icon), `conditions` | reconstructive (one row per column: icon `<picture>`, `<h3>`/`<h4>`, text or `<ul>`) | head as default content | index (home) | index, what-is-hpp (×2), life-with-strensiq-how-to-use-strensiq, life-with-strensiq-tips-for-using-strensiq |
| `quote-band` | quote-band | `article` (what-is-hpp "power of an HPP diagnosis") — default = home "Life with STRENSIQ" | template-slotted | one cell: `<h2>`, quote `<p>`, attribution `<p>`, portrait `<picture>` | index (home) | index, what-is-hpp, getting-started-on-strensiq-resources, life-with-strensiq-how-to-use-strensiq |
| `hero-split` | hero-split | per-page art direction, live modifiers: `what-is-hpp`, `how-sq-helps`, `starting-strensiq` | template-slotted | one cell: eyebrow `<h3>`/`<p>`, `<h1>`, body, quote, caption, desktop + mobile `<picture>`; cell = `.hero-box` | what-is-hpp (article) | what-is-hpp, how-strensiq-works, how-strensiq-helps, request-a-starter-kit, resources, strensiq-videos, peer-connects, how-to-use, tips, faqs, hpp-star, sign-up, events |
| `page-subnav` | page-subnav (dynamics #11) | — | reconstructive (one link per jump target; "Jump to" accordion < 1024) | `<ul>` of `#anchor` links; root carries `.subnav-intersected`; in-view active-link scroll-spy | what-is-hpp (article) | what-is-hpp, how-strensiq-works, strensiq-videos, request-a-starter-kit, faqs, resources, how-to-use, tips, how-strensiq-helps |
| `skeleton-hotspots` | skeleton-hotspots (dynamics #12) | — | reconstructive (one row per hotspot: label `<h3>`, symptom copy; modal per row) | diagram `<picture>` in the first row | what-is-hpp (article) | what-is-hpp |
| `video-promo-band` | video-promo-band (dynamics #13) | `tips` (starter-kit / tips photo band), `rwm` (how-strensiq-works REPLACE WHAT'S MISSING) | template-slotted | one cell: `<h3>`/`<h2>`, body, Wistia URL as a link (auto-decorated into the popover trigger), background `<picture>` | what-is-hpp (article) | what-is-hpp, how-strensiq-works, request-a-starter-kit, how-to-use, tips |
| `patient-support-promo` | patient-support-promo | — | template-slotted | one cell: `<h2>` HPP PATIENT SUPPORT, body, OneSource logos `<picture>`s, CTA links | what-is-hpp (article) | what-is-hpp, how-strensiq-works, how-strensiq-helps, tips, faqs |
| `cta-band` | cta-band | `strensiq` (how-strensiq-works "STRENSIQ CAN HELP…") — default = "LOOKING FOR HPP RESOURCES/SUPPORT?" | template-slotted | one cell: `<h2>`, body, one CTA | what-is-hpp (article) | what-is-hpp, how-strensiq-works, how-strensiq-helps, request-a-starter-kit, peer-connects, tips |
| `pill-callout` | pill-callout | — | template-slotted | one cell: rounded teal callout copy (+ optional icon) | what-is-hpp (article) | what-is-hpp, request-a-starter-kit, tips |
| `iq-callout` | iq-callout | — | template-slotted | one cell: IQ mark `<picture>`, `<h3>`, body | what-is-strensiq-how-strensiq-works (program) | how-strensiq-works (×2), what-is-hpp, how-strensiq-helps |
| `faq` | faq-list | — | reconstructive (one row per Q/A: question cell + answer cell; expanded at rest as live) | head as default content | article cluster (sibling life-with-strensiq-faqs — no gated archetype) | life-with-strensiq-faqs |
| `do-dont` | do-dont-list | — | reconstructive (one row per list: DO / DO NOT `<h3>` + `<ul>`) | — | article cluster (sibling tips — no gated archetype) | life-with-strensiq-tips-for-using-strensiq |
| `data-table` | data-table | — | reconstructive (genuine table rows, > 4 columns allowed — D10 exception) | caption as default content | program cluster (sibling how-strensiq-helps — no gated archetype) | what-is-strensiq-how-strensiq-helps |
| `video-grid` | video-grid (dynamics #13) | count-driven: 2-up (injection videos) / 3-up | reconstructive (one row per video: thumbnail `<picture>`, `<h4>`, Wistia URL link; popover lightbox) | section `<h2>` as default content; 4 instances on the archetype | strensiq-videos (listing) | getting-started-on-strensiq-strensiq-videos |
| `card-grid` | card-grid | — | reconstructive (one row per card: logo `<picture>`, text, outline CTA) | head as default content | listing cluster (sibling resources — no gated archetype) | getting-started-on-strensiq-resources |
| `journey-timeline` | journey-timeline | — | reconstructive (one row per step: `<h3>`, body, `<picture>`; zig-zag by index) | head as default content | listing cluster (sibling resources — no gated archetype) | getting-started-on-strensiq-resources |
| `events-list` | — (dynamics #14 events-feed, A2 interim) | — | widget-like (authored empty state; no API call until A2) | `<h2>` + empty-state copy as default content | listing cluster (sibling events) | events |
| `starter-kit` | — (live `hpp-dtc-m-starter-kit`; dynamics motion row) | — | reconstructive (one row per kit item: hotspot label, item copy, `<picture>`; `.boxActive` + modal) | head as default content, kit `<picture>` in the first row | request-a-starter-kit (form) | request-a-starter-kit |
| `sign-up-form` | sign-up-form (dynamics #1, #3–#6) | — (field rows define the form) | reconstructive (one row per field: label · type · name · required · options; consent rows) | head + image as default content; submission blocked (A1, regulated PII), client validation as live (`.form-control-invalid`, 18+ checkbox) | request-a-starter-kit (form) | request-a-starter-kit, peer-connects, hpp-star, sign-up, resources (#6) |
| `page-not-found` | — (live `pushdown` 404 module) | — | template-slotted in `404.html` (code file, not DA) | `<h1>` Page Not Found + link | 404 | 404 |
| `isi-page` | — (live `isi-page` FullStack) | — | default content + `static` template CSS (no block) | the ISI page body is authored prose (`<h2>`, `<p>`, `<ul>`) styled by `templates/static/static.css` | important-safety-information (static) | important-safety-information, site-map (own copy) |

Default content, not blocks (D1): `section-heading` (centered condensed heading + intro — a `static`/`article`/
`program` template section style), `chart-figure` (a `<picture>` + caption in a styled section), the
what-is-hpp prose sections (`hpp-alp`, `how-doctor-diagnose`, `specialist-help`, `signs-panel` copy) and the
how-strensiq-works `twoup` / `grey` / `how-sq-works` sections unless their cluster finds a repeat group (then a
block named after the live class, recorded here by the owning cluster).

**Count:** 4 chrome blocks/runtimes (header, footer, isi, exit-link + cookie runtime) + 22 content blocks.

## Added by the article cluster (C-archetype, 2026-12-07)
| block | covers | variants | decode tier | owner | pages |
|---|---|---|---|---|---|
| how-doctor-diagnose | what-is-hpp "How a doctor may diagnose HPP" figure band | — | template-slotted | article | what-is-hpp |
| specialist-help | what-is-hpp "Specialists who can help" grid | — | reconstructive | article | what-is-hpp |

## Variants added by the form cluster (template CSS `templates/form/form.css`, `body.form main`)
- hero-split `starting-strensiq` · page-subnav frame (form) · pill-callout `kit-contact` · video-promo-band `tips` · cta-band `support`

## Added by the program cluster (C-archetype, 2026-12-07)
| block | covers | variants | decode tier | owner | pages |
|---|---|---|---|---|---|
| how-sq-steps | how-strensiq-works #howstrensiqworksinthebody picture steps (grey section repeat group; head stays default content) | `narrow` row word (cell 3) | reconstructive | program | how-strensiq-works |
- iq-callout variant `spaced` (#iq2); its `body.article` look serves what-is-hpp. data-table: genuine `<table>`
  from bold leading header rows (empty header cell = colspan), default = side-effects look, variant `studies`.
- Variants in `templates/program/program.css` (`body.program`): hero-split `how-sq-helps` · page-subnav deltas ·
  video-promo-band `rwm` · cta-band `strensiq` · patient-support-promo deltas · section styles twoup / grey /
  centered (+ chart, treats).

## Listing cluster (C-archetype, 2026-12-07)
- Blocks: video-grid (Wistia popover dialog), card-grid (`two-up`; per-card `logo` / `medium` / `wide`), journey-timeline
  (title + the source's single timeline image; tap-to-zoom < 1024), events-list (interim captured state — no API call).
- Variants (template CSS `templates/listing/listing.css`): hero-split `strensiq-videos`, page-subnav `strensiq-videos`.
