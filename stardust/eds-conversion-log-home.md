# EDS conversion log — home cluster (template `home`, archetype index, 2026-12-07)

Prototype `stardust/prototypes/index-proposed.html` (gated) → `content/index.html` + blocks `hero-home`,
`lets-connect`, `icon-columns`, `quote-band`. Schema `stardust/eds-schema/index.json` (section-schema.mjs;
the hidden results section folded into lets-connect, recorded under `folded`).

## Page metadata
Title / Description (source verbatim), `template: home`, `theme: anniversary` (header green mobile bar).
`nav` default (`/nav`), `isi` default (C0 auto-block appends `/fragments/isi`).

## Sections — decode tier
| prototype section | EDS | tier | notes |
|---|---|---|---|
| `section.home-hero#anniversary` | `hero-home` | template-slotted | one cell; promo badge/years = the 2 p's before the heading; lede + video line MOVED between the desktop copy slot (>= 661) and the mobile band (< 661) by matchMedia — one copy, no clone; "®" wrapped in `<sup>` by splitting the text node (text unchanged); artwork = 2 authored images (desktop, mobile) in a `.hero-bg` layer (cover < 461, contain center bottom >= 461 — the source's background-image); both cells carry `.hero-box` (side-rail contract); hero img eager + fetchpriority high |
| `section.hpp-dtc-lets-connect` | head = default content (h4, h1, h2, p) reabsorbed (EW8) + `lets-connect` | reconstructive, interactive (#28) | keyed rows (cell 1 = row key, `@variants`); state machine ported from index.js (stepOneCard / nextBtn / prevBtn / step2Card) over authored nodes |
| `section.hpp-dtc-lets-connect_results` (hidden) | folded into `lets-connect` option rows | — | live: every panel `d-none`, JS commented out. Its 10 OPTION panels = the 10 (card, option) recommendation results; authored ONCE with the copy the source JS actually displays |
| `section.hpp-dtc-getting-started` | `icon-columns (getting-started)` | reconstructive | one row per column: icon, h3, text, `<strong><a>` CTA (= the source `.cta` outline) |
| `section.hpp-dtc-life-with` | `quote-band` | template-slotted | one cell: h2, quote, attribution, portrait |
| `section.isi` | C0 `isi` auto-block | — | not authored on the page |

## Deviations / decisions
- Heading outline kept as the SOURCE's: hero headline `<h2>`, quiz title `<h1>` ("WHICH BEST DESCRIBES YOU?").
  The library row model for hero-home says `<h1>` (11 Years…); live + prototype have the h1 in the quiz, so the
  replica keeps it (exactly one h1 either way).
- Recommendation copy: the source JS strings are authored as rows (they differ from the hidden results panels,
  e.g. question/Peer Connects "…WHO IS TREATING WITH STRENSIQ"). Roundtrip reports them as EXTRA (no proto DOM
  source — they live in proto JS); 0 structural red.
- Generic results rule (equals the source per path): each pick shows its kind's recommendation (DOM order
  event · peer-connects · onesource · starter-kit); one pick → its testimonial + instructions, 2+ → the card's
  `multi` row; a lone `event` pick hides the form; separator 1 shows only when the event option and the option
  before it are both picked, separators 2–3 always show (the source hides only the first `<hr>`).
  Known flattening: question path with both options shows option-2's event copy ("…by HPP as well as…"),
  the source left the static HTML there ("…by HPP, as well as…").
- `(CHECK ALL THAT APPLY)` becomes visible at step 2 (source JS removes `.invisible`); the prototype's base
  rule kept it `visibility:hidden` forever — the at-rest state is unchanged.
- prevBtn restores the title without its `<br>` (source innerHTML) → `.is-returned br { display:none }`.
- Step-2 title "I WOULD LIKE TO...", button labels BACK / NEXT / RESULTS: authored (decorate adds no words).
  Buttons are `div[role=button]` so the authored `<p>` labels stay editable (EW7).
- Form (dynamics #2, regulated PII): SUBMISSION BLOCKED — `preventDefault` + client validation only
  (`.form-control-invalid`, `.is-invalid` shows the authored required message). Field rows `text|select|checkbox`
  (label p | required-message p; required = a message is authored); select `<li>`s render as `<option>`s
  (`@ew-exempt config`, the authored list stays in the DOM, hidden); submit = `<input type=submit value=Submit>`
  (no text node). Checkbox kickers split into their own `<p>` (`<strong>Opt-in*:</strong>`) to satisfy
  delivery-lint one-cta-per-p; rendered inline.
- Hero video (Wistia nbtg3apoiz, live popover): authored as the caption link → `video-link-container`
  (role=button, link unwrapped EW6) opening a `<dialog>` with the Wistia iframe player.
- Fixed decorative assets (arrows, jump button, check mark, square bullet) ship in `blocks/lets-connect/`.
- `templates/home/home.css` not created — the page needs no page-level styling (the loader's 404 is caught).

## Gates (local harness, structural only)
- block-roundtrip `--ew` per block + whole page: exit 0, 0 structural red; EW editable 117/143, dead 0,
  duplicated 0, exempt 26 (= the 26 row-key cells). 🟡 MISSING BODY = prototype duplicates (hero desktop/mobile
  copies), the static "Coping with HP" truncation and the comma variant of the event copy.
- ew-editability-probe `--simulate-editor`: 0 drift, block Δh 0.
- qa-gate: 27 ok / 1 fail = header h=0 (overlay chrome, C0 known); with the stock DESIGN.json the #124 cap row
  also fails (containerMaxWidth 1200 is the static template's shell cap; home is full-bleed — request filed).
- Section box parity prototype vs harness at 1440 / 768 / 360: all four blocks identical w×h.
- Quiz drive (stardust/.work/rollout/home/probes/quiz-drive.mjs): 6 paths + BACK + blocked submit, 0 pageerror.
- localize-links (scratch copy) 0 to localize, --check PASS; delivery-lint 0/0/0; davids-model-lint 0 red,
  4 advisories: D1 hero-home / quote-band (bespoke template-slotted compositions, kept), D3 lets-connect ragged
  rows (keyed interactive rows of 2–4 cells by row type, #28), D4 5 SVGs (all pure vector, 0.5–11.5 KB).
- npm run lint clean; foundation-freeze check unchanged.
