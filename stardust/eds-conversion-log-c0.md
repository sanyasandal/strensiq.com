
## Delivery-lint exceptions (coordinator, 2026-12-07)
- `/nav-isi` P0 h1: a nav document (the ISI page's older nav, read by the header block via `nav: /nav-isi`) carries no
  `<h1>` by design — the lint's chrome exemption covers `/nav` only.
- `/fragments/isi` P1 one-cta-per-p: "Please see the full Prescribing Information and Patient Information …" — two
  links inside one `<strong>` run of regulatory copy (verbatim). decorateButtons only buttonises a link that is the
  sole child of its `<strong>`, so neither link becomes a CTA; splitting would alter the copy.
