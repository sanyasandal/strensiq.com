# Cluster unit brief — C-archetype conversion (strensiq.com replica → AEM Edge Delivery)

Project root /Users/ssandal/repos/dummy_repos/strensiq.com (aem-boilerplate, branch `replica-migration`, pushed;
preview replica-migration--strensiq-com--sanyasandal.aem.page; DA org `sanyasandal`, repo `strensiq.com`). Plugin
skills (read-only): /Users/ssandal/adobe-skills/plugins/stardust/skills. Project script copies under stardust/scripts/.
AGENTS.md rules apply. Several cluster agents run AT THE SAME TIME on disjoint blocks and pages.

## Read (by section only — `node stardust/scripts/replica/section.mjs <doc> --list`, then one heading per call)
- skills/replica/reference/handoff-contract.md § 2 (the whole per-page chain, EW1–EW10, decode tiers, DA media
  protocol, lint) and § 3 "Fan-out discipline".
- skills/deploy/SKILL.md: The ENCODE contract (+ Section heads, Images); Steps 2b, 5, 8 (+ EW contract), 9; Local QA
  before deploy; Anti-patterns; Checklist (per page).
- stardust/eds-block-library.md (THE block names/owners — build only blocks your cluster owns; reuse the others),
  stardust/runtime-contract.json, stardust/journal.md § "C0 foundation" (page metadata contract: `template` on every
  page, `theme` per page, `nav`, `isi` …), the C0 blocks (blocks/header, blocks/footer, blocks/isi) as code style.
- Your archetype's prototype: stardust/prototypes/<slug>-proposed.html + canon.css + <slug>.css/.js (the gated
  design spec), its record in stardust/replica/progress.json `types.<slug>` — implement EVERY
  `captureState[].restoreAtDelivery` entry — and the capture stardust/current/pages/<slug>.json/.html (verbatim copy).

## You write (only)
- `blocks/<block>/` for the blocks your cluster OWNS in the library (JS + CSS, scoped to `.<block>`, lint-clean).
- Template CSS `templates/<template>/<template>.css` when the page needs page-level styling (C0 loads it from the
  `template` metadata).
- `content/<path>.html` for your archetype page (DA body fragment; path = the EDS path, lowercase, no `.html` in links;
  home = `content/index.html`), with a metadata block per the C0 contract.
- `stardust/eds-schema/<slug>.json` (section-schema.mjs), `stardust/eds-conversion-log-<cluster>.md` (decode tier per
  section, deviations), media manifest `stardust/deploy/media-<cluster>.json` (editorial images to upload: local file
  in stardust/current/assets/media or stardust/prototypes/assets/media → scope `<cluster>`). Author image src as
  `https://content.da.live/sanyasandal/strensiq.com/media/<cluster>/<file>` (deterministic upload URL).
- Scratch: stardust/.work/rollout/<cluster>/. A foundation finding = ONE line appended to
  stardust/rollout/foundation-requests.md (`- <cluster> | <what> | <evidence> | <templates>`) + a scoped override in
  YOUR block/template CSS. NEVER edit frozen files (styles/, fonts/, head.html, scripts/, blocks/header|footer|isi/,
  icons/) — `node stardust/scripts/replica/foundation-freeze.mjs check` must exit 0 at your end.
- Never commit/push, never write stardust/state.json or stardust/rollout/progress.json, never call DA/admin APIs.

## Chain (per page, stop before PUT)
section-schema.mjs <protoURL> → rows + decorate() (template-slotted fixed compositions, reconstructive repeat groups,
EW1–EW10 node-slotting) → `localize-links.mjs --source-host strensiq.com` then `--check` → `delivery-lint.mjs` →
`davids-model-lint.mjs` → build-harness.mjs + `qa-gate.mjs` + `block-roundtrip.mjs <protoURL> content/<path>.html
--blocks <name> --ew` per block (exit 0), then once without --blocks → `npm run lint` clean. Prototype server:
http://localhost:8791/ (stardust/prototypes). No pixel verdict on the local harness — pixels are judged on the
published origin after the coordinator deploys.

## Ledger / journal
`node stardust/scripts/stardust/ledger.mjs deploy 7-blocks start --track <cluster>` … `end`; `deploy 9-content …`.
Append `## <cluster> cluster — … (2026-12-07)` to stardust/journal.md.

## Report (≤ 25 lines)
`<cluster>: blocks k (names), content n page(s), roundtrip ✓/✗, qa-gate ✓/✗, lint ✓, media m files, requests r`; then
the page metadata you set, restoreAtDelivery items implemented, deviations, and what the coordinator must do at PUT.
