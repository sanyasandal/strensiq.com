# Sibling cluster brief — C1…Cn (strensiq.com replica → AEM Edge Delivery)

Project root /Users/ssandal/repos/dummy_repos/strensiq.com. Code ships from `main` (fast-forwarded from
`replica-migration`; the coordinator commits/pushes — you never do). Published host:
https://main--strensiq-com--sanyasandal.aem.live. **DA org `sanyasandal`, repo `strensiq-com`** (NOT strensiq.com —
the GitHub repo name; the AEM site + DA repo are `strensiq-com`). DA token: `--token-file stardust/.work/da-token`
(never print or copy it). Plugin skills (read-only): /Users/ssandal/adobe-skills/plugins/stardust/skills.

## Read (by section)
- skills/replica/reference/handoff-contract.md § 1 (sibling tier, rows 1–9), § 2 (per-page chain), § 3 Fan-out discipline.
- stardust/rollout/cluster-brief.md (conventions, write boundary, frozen files, lint rules) — they all still apply.
- Your template's archetype: its content document `content/<path>.html`, its conversion log
  `stardust/eds-conversion-log-<cluster>.md`, `stardust/eds-block-library.md`, the C0 metadata contract
  (stardust/journal.md § C0 foundation).

## Per sibling (in order)
1. Variance probe once per template: `node stardust/scripts/replica/sibling-variance.mjs <archetype live url> <sibling
   live urls…> --probe <block>=<sel> … --width 1440` (live URLs are SLASHLESS; `--consent a.wscrOk` if supported).
2. Author `content/<path>.html` from the hydrated capture `stardust/current/pages/<slug>.html` + `.json` (verbatim),
   reusing the archetype's blocks and variants (a delta = a block VARIANT class or a template-CSS rule in your cluster's
   template file, never a block fork; editing an existing block's JS/CSS only for a genuine sibling need, recorded).
   Media: add a manifest `stardust/deploy/media-<cluster>-siblings.json`, upload with
   `da-media-upload.mjs --org sanyasandal --repo strensiq-com --scope <cluster> --manifest … --token-file stardust/.work/da-token`,
   author `https://content.da.live/sanyasandal/strensiq-com/media/<cluster>/<file>`.
3. Chain: localize-links (--check) → delivery-lint → davids-model-lint → media-reconcile (--media-ledger
   stardust/deploy/media-ledger.json) → block-roundtrip --ew (against the capture) → npm run lint.
4. Deploy: list your paths in `stardust/rollout/units/<cluster>.paths`, then
   `DEPLOY_VERIFY_ORIGIN=https://main--strensiq-com--sanyasandal.aem.live node stardust/scripts/deploy/deploy-batch.mjs
   --org sanyasandal --repo strensiq-com --branch main --content content --paths stardust/rollout/units/<cluster>.paths
   --ledger stardust/deploy/ledger-<cluster>.json --log stardust/.work/rollout/<cluster>/deploy.log --concurrency 1
   --token-file stardust/.work/da-token` through run-bg (mkdir the log dir first). If you changed block/template code,
   STOP before deploy and report — the coordinator pushes code first.
5. Gate (published): write `stardust/rollout/gate-state-<cluster>.json` (`{flow:"replica",pages:[{slug,url:<live
   slashless>,status:"deployed",liveUrl:<main aem.live url>}]}`), then `node stardust/scripts/replica/gate-all.mjs --state
   stardust/rollout/gate-state-<cluster>.json --width 1440 --out stardust/replica/gates/all-1440 --only <slugs>
   --eds-concurrency 1 --origin-concurrency 1 --probe-concurrency 1` (and 360) via run-bg — each run under ~15 min;
   bar: pixel ≤ 10 %, |Δh| ≤ 5 %, clip 0, MISSING+HIDDEN 0. Fix rounds cap 3 per page (block/encoder/template, never
   the archetype). Font-substitution wraps are the run's accepted residual (stardust/direction.md) — name them.
   Pages whose live source is empty/broken (dynamics #20) are not yours.

## Report (≤ 20 lines)
`<cluster>: pages n/n live, blocks reused k, gate 1440 x% / 360 y% per page, requests r` + residuals with causes,
code changes the coordinator must push, deviations. Ledger `deploy 9-content start|end --track <cluster>-siblings`;
journal section `## <cluster> siblings — … (2026-12-08)`.
