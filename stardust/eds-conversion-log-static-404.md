# EDS conversion log — cluster static-404 (2026-12-07)

Templates `static` (archetype important-safety-information) and `404` (code file). Local structural
chain only; stopped before any DA PUT.

## important-safety-information → content/important-safety-information.html

| prototype section | EDS | decode tier | notes |
|---|---|---|---|
| `section.isi-page` (`.isi-header` + `.isi-block` ×2 + `.isi-indication`) | 3 default-content sections, section-metadata `style` `isi-lead` / `isi-details` / `isi-indication` | default content + `templates/static/static.css` (no block — library row `isi-page`) | schema `stardust/eds-schema/important-safety-information.json` marked `defaultContent: true` |

- Page metadata: Title (source `<title>` verbatim), Description (capture), `template: static`,
  `theme: header-alt`, `nav: /nav-isi` (cookie bar), `isi: off`.
- Regulatory copy is the prototype's rendered text (verbatim; same wording as C0's `/fragments/isi`).
  `®` written as `&#174;` (ASCII-only document).
- Deviations:
  - The source `<h2>` boxed-warning title is authored as the page `<h1>` (the source page has no h1;
    one-h1 rule). Styled identically, so no pixel change.
  - The source's standalone `<br>` lines (22 px body line between blocks, one list line after each
    `.isi-graph` list) are modelled as margins/padding in the template CSS: whitespace does not
    survive authoring.
  - Dropped the `isi-br--mobile-only` / `isi-br--contact-alexion` breaks. They are `display: none`
    outside 370–383 px, so there is no change at 360 or 1440 (C0 did the same in `/fragments/isi`).
  - Template name: the library's `static` (`templates/static/static.css`), not a
    `templates/important-safety-information/` folder. Site-map shares the template.
- Harness geometry (template metadata injected locally) matches the prototype element for element:
  1440 every h1/p/ul top and height identical, main 1811 px. 360 is identical after the 108 px cookie
  bar offset, which needs `/nav-isi` and so shows only on the published origin.
- EW: `ew-editability-probe --simulate-editor` 13/13 editable, 0 dead, 0 drift, block Δh 0. This holds
  after a scoped override for the foundation's edit-mode CTA repaint, which also matched the inline
  Prescribing Information link inside `<strong>` (foundation request filed).
- Gates: localize-links 0 to rewrite + `--check` PASS; delivery-lint 0/0/0; davids-model-lint 0 🔴 0 🟡;
  qa-gate 10 ok / 1 fail (`header renders non-empty h=0`, the C0 overlay chrome, which C0 recorded as an
  expected fail); block-roundtrip n/a (no block on the page: "no block divs found").

## 404 → 404.html (code bus) + blocks/page-not-found

| prototype section | EDS | decode tier | notes |
|---|---|---|---|
| `section.pushdown[data-module=404]` | `page-not-found` block authored in `404.html` `<main>` | template-slotted (`pushdown-inner > pushdown-col > headline / body / actions`; authored nodes moved) | schema `stardust/eds-schema/404.json` |
| `section.isi` | `isi` auto-block (C0) | — | parked tray via `window.isErrorPage` (C0) |

- `404.html`: source `<title>` kept verbatim (`STRENSIQ&#174; (asfotase alfa) | About the Disease`),
  og:title the same, plus the description. CSP now matches `head.html`. Removed: the stock
  "Go back" script (the gated design has no back button, and it targeted the removed
  `.button-container`) and the stock `main.error` inline styles. Kept: `window.isErrorPage`, the
  RUM `404` sample, and the styles.css / lazy-styles.css links.
- No `content/404.html`: the library and runtime contract make 404 a code-bus file; nothing loads
  an authored document.
- Deviation: HOMEPAGE href `/Strensiq-Home` → `/`. On live, `/Strensiq-Home` is a Sitecore alias of home
  (200); on EDS that path would 404. The redirect sheet can map `/Strensiq-Home` → `/` for inbound
  links.
- Harness geometry (`localhost:3000/404.html`) matches the prototype: 1440 is identical, docH 2318 =
  2318, pushdown 247, h1 194, p 253, button 316 (132×46), ISI 247, footer 1902. At 360 everything
  matches through the footer top (3944). The footer itself is 1081 vs 1136 px, the same on the ISI
  harness, so this is C0 footer/harness behaviour to re-check on the published origin.
- Gates: block-roundtrip `--blocks page-not-found --ew` ✓ (3/3 editable) and whole-page ✓, run on a
  body-fragment copy because the tool needs a bare `<main>`. qa-gate 14 ok / 2 fail, both C0-expected:
  header h=0 overlay, and the cap probe on a content-less page sees the ISI 1160 cap. The 2560
  full-bleed warning on page-not-found is correct, because the source column is 100% wide with no cap.
- Media: none (`stardust/deploy/media-static-404.json` = `[]`).
