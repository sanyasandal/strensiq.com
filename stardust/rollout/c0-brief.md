# C0 — foundation unit brief (strensiq.com replica → AEM Edge Delivery)

Project root /Users/ssandal/repos/dummy_repos/strensiq.com (aem-boilerplate; branch `replica-migration`, pushed;
preview host replica-migration--strensiq-com--sanyasandal.aem.page; DA org `sanyasandal`, repo `strensiq.com`).
Plugin skills (read-only): /Users/ssandal/adobe-skills/plugins/stardust/skills. Project script copies:
stardust/scripts/{deploy,rollout,replica,diff,stardust}/. AGENTS.md rules apply (never edit scripts/aem.js; scope CSS
to `.blockname`; `-wrapper`/`-container` are section classes; no build step; fragment/fragment.js is the only
cross-block import; every committed file is served — use .hlxignore).

## Read (by section — `node stardust/scripts/replica/section.mjs <doc> --list`, one heading per call)
- skills/replica/reference/handoff-contract.md § 2 (deploy per page) and § 3 row C (C0) + "Fan-out discipline".
- skills/deploy/SKILL.md: Target runtime; Runtime-detection probe; The one rule; The ENCODE contract (+ Images);
  Steps 1, 2, 2b, 3, 4, 5, 6, 8 (incl. the EW1–EW10 editability contract); Local QA before deploy; Anti-patterns.
- stardust/replica/progress.json `types.*.captureState[].restoreAtDelivery` (promises the delivery must keep) and
  `stardust/dynamic-features.md` (+ RECONCILE corrections) for chrome behaviour.

## Sources of truth
- The gated prototypes: stardust/prototypes/<slug>-proposed.html + canon.css + canon.js + <slug>.css/.js for the 7
  archetypes (index, what-is-hpp, what-is-strensiq-how-strensiq-works, getting-started-on-strensiq-strensiq-videos,
  getting-started-on-strensiq-request-a-starter-kit, important-safety-information, 404). canon.css/canon.js ARE the
  foundation spec: tokens, fonts (substitute faces incl. per-glyph unicode-range faces), chrome, ISI, footer, exit
  modal, cookie bar, floating sub-nav, side rail, `body.header-alt` interior header variant.
- Captured content: stardust/current/pages/<slug>.json/.html; DESIGN.json; stardust/journal.md (lessons per page).

## Deliverables (you write ONLY these; no other agent is running)
1. `stardust/runtime-contract.json` (runtime-detection probe on the boilerplate).
2. **Block library lock** — `stardust/eds-block-library.md`: one row per EDS block for the WHOLE site (7 templates):
   name (kebab-case), catalog module ids it covers (DESIGN.json extensions.modules), variants (classes), decode tier
   (template-slotted for fixed compositions / reconstructive for repeat groups), authored row model, the archetype
   that converts it first, pages using it. Chrome is header/footer/isi blocks + scripts runtime; content blocks come
   from the catalog (hero-home, hero split, page-subnav, icon-columns, quote-band, lets-connect quiz incl. its step
   cards + blocked form, form block for the 4 Sitecore forms, video-promo-band, video-grid (Wistia), card-grid, faq,
   data-table, skeleton-hotspots, do-dont, journey-timeline, cta-band, patient-support-promo, callouts…). Default
   content (headings, text, buttons) stays default content. Use the live site's/catalog's names, never Sitecore
   container names (HeroModule/FullStack in stardust/rollout/coverage/blocks.json are NOT the library).
3. Foundation code: `styles/styles.css` (+ `styles/fonts.css`, `styles/lazy-styles.css` per the boilerplate) carrying
   the canon tokens/base; self-hosted fonts under `fonts/` (Mulish Azo faces + per-glyph faces, League Gothic Druk,
   Lilita Cubano, Public Sans A750, FontAwesome) — brand family first in every stack; `blocks/header/` (desktop
   header, mobile header with the observed scroll morph + menu, floating sub-nav, side rail, interior white variant
   keyed by page metadata → body class), `blocks/footer/`, the ISI chrome (tray + in-page block, content from ONE
   authored fragment document; suppressed where live suppresses it — the ISI page; tray off-screen on /404 as live),
   exit-link interstitial + cookie-disclaimer bar in `scripts/` (scripts.js / delayed.js — never aem.js). Tags/CMP do
   NOT ship (dynamics rows 15–17, owner decision). Every behaviour in canon.js ships with the same state machine.
4. Authored chrome documents as DA-ready body fragments under `content/`: `nav.html`, `footer.html`,
   `fragments/isi.html` (+ any other chrome doc your header/footer read) — content verbatim from the captures.
5. `npm run lint` clean (airbnb-base + stylelint standard; lines ≤ 100; kebab-case) — run `npm run lint:fix` first.
6. Local structural QA on the harness for the chrome (build-harness.mjs + qa-gate.mjs; no pixel verdicts locally).

## Delivery (DA) — token gate
DA_TOKEN is NOT available yet (it will be at stardust/.work/da-token). Prepare everything, then STOP before any DA
PUT or admin preview/publish call and report. Do not commit or push — the coordinator commits, pushes (Code Sync),
deploys the chrome documents and runs the published-origin shell gate. Never print a token, never write one to a file.

## Ledger / journal
`node stardust/scripts/stardust/ledger.mjs deploy 3-foundation start --track c0` … `end`; `deploy 6-chrome …`; journal
section `## C0 foundation — … (2026-12-07)` appended to stardust/journal.md.

## Report (≤ 30 lines)
Files written (grouped), block library summary (n blocks, which archetype converts each), lint result, local QA result,
deviations from the canon and why, open questions for the coordinator.
