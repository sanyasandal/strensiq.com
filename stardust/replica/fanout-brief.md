# Archetype prototype brief — strensiq.com replica (Phase 3 + 4 per archetype)

You recreate ONE archetype page of https://strensiq.com/ as a clean HTML/CSS prototype and gate it against the live
page. Project root: /Users/ssandal/repos/dummy_repos/strensiq.com — always use paths from the root; confine any `cd`
to a subshell `( … )`. Plugin skills (read-only): /Users/ssandal/adobe-skills/plugins/stardust/skills. Run only the
project copies of scripts under `stardust/scripts/…`; never edit them. Flow: replica, hands-off, pure replica (empty
inconsistency register: any design delta is a defect). Never commit; never touch DA, `blocks/`, `styles/`, `scripts/`.

## Read first (by section only — `node stardust/scripts/replica/section.mjs <doc> --list`, then one heading per call)
- replica SKILL.md § Phase 3 and § Phase 4 (skills/replica/SKILL.md).
- skills/replica/reference/recreation-procedure.md: § Authoring order, § Cumulative archetype prototypes, § CSS lifting
  (+ its subsections), § Fonts policy, § Asset harvest and the capture-state policy, § Role parity, § Interaction parity,
  § Fixed and sticky chrome.
- skills/replica/reference/source-fidelity-gate.md: § Per-breakpoint procedure, § Pass bar, § Reading the band
  breakdown, § Iteration discipline (hard cap 3 iterations per breakpoint), § Residual logging format.
- skills/replica/reference/reading-discipline.md (whole file is short). Script flags: skills/stardust/reference/scripts-index.md, then `--help`.

## The reference implementation — read it before authoring (the home archetype, gated)
- `stardust/prototypes/index-proposed.html`, `canon.css`, `canon.js` (chrome: mobile + desktop header, floating
  sub-nav, side rail, ISI tray + in-page ISI, footer, exit modal), `index.css` / `index.js` (home-only sections).
- `stardust/journal.md` § "First page (Track A) — Source-fidelity gate" — every lesson there applies to you:
  Bootstrap `.row` gutters (margin 0 −15px) and `col` padding, the page's own INLINE `<style>` blocks (read the server
  HTML — `curl -s -A "<chrome UA>" <url>`), hidden-but-present content is counted by content-diff (keep it, hidden),
  role parity (a `div` on live must not become an `<a>`), per-position margins, licensed fonts.
- `stardust/replica/progress.json` `types.index` — the shape of the record you produce.

## Write boundary (several archetype agents run AT THE SAME TIME)
- YOU write: `stardust/prototypes/<slug>-proposed.html`, `stardust/prototypes/<slug>.css` (+ `<slug>.js` only for
  observed behaviour), NEW files under `stardust/prototypes/assets/media/` and `…/assets/fonts/` (never overwrite an
  existing file), `stardust/replica/gates/<slug>-*/`, `stardust/replica/motion/<slug>*.json`,
  `stardust/replica/progress-<slug>.json` (your `types.<slug>` record only — the coordinator merges it),
  `stardust/.work/replica/<slug>/` (scratch, probes).
- `canon.css` / `canon.js` are READ-ONLY for you. Link them; put page-specific overrides in `<slug>.css`. If the shared
  chrome on your page differs from the canon (header height, ISI copy, footer), fix it in `<slug>.css` AND append a
  request to `stardust/replica/canon-requests.md` under a `## <slug>` heading (what, measured evidence, proposed rule).
- Do NOT write `stardust/state.json`, `stardust/replica/progress.json`, root PRODUCT/DESIGN files, or another slug's files.
- Ledger (project copy, every phase start/end): `node stardust/scripts/stardust/ledger.mjs replica recreate start --track <slug>` … `end`, then `source-fidelity-gate start|end --track <slug>`. Append your own `## <slug> — <what happened> (2026-12-07)` section to `stardust/journal.md` with `cat >>` (never edit other sections).

## Inputs
- Captured content (verbatim source of every string): `stardust/current/pages/<slug>.json` + rendered DOM
  `stardust/current/pages/<slug>.html`; screenshot `stardust/current/assets/screenshots/<slug>.png` (thumbnail with
  `node stardust/scripts/thumb.mjs <png> --out stardust/.work/replica/<slug>/thumb`).
- Live stylesheets already downloaded: `stardust/first-page/current/assets/css/*.css` (same files site-wide) — read with
  `node stardust/scripts/replica/css-rules.mjs <file> '<selector re>' [--media re]`. Box measurements of the live page:
  `node stardust/scripts/replica/measure.mjs <live-url> --selectors "…" --width 1440,360 --consent "a.wscrOk" --out <json>`
  (+ `--against http://localhost:8791/<slug>-proposed.html` to diff live vs prototype).
- Helper probes you may use (read-only, `--help` each): `stardust/.work/replica/probes/` — `outline.mjs` (DOM tree),
  `clean-frag.mjs` (verbatim content of a selector as clean semantic HTML), `crop.mjs` (one band of a PNG),
  `mview.mjs` (compact view of a measure JSON), `str-width.mjs` / `font-match.mjs` (font width ratios on the live page).
- LIVE URLs are SLASHLESS (the trailing-slash form renders unstyled on the source). Cookie banner: always pass
  `--consent "a.wscrOk"` to every live instrument (gate.sh, measure, anchor, motion-observe, chrome-parity, cap-probe).
- Prototype server: `http://localhost:8791/` serves `stardust/prototypes/` (already running — probe with
  `curl -sI localhost:8791/index-proposed.html`; never start or kill another server on 8791).

## Fonts (already decided — reuse)
azo-sans-web / "Azo Sans" → "Mulish Azo" and Druk → "League Gothic Druk" via `var(--font-body)` / `var(--font-display)`
in canon.css. If your page renders another licensed face (e.g. cubano, A750-Sans), never rehost it: pick a metric-matched
OFL substitute with `font-match.mjs` (Google Fonts candidates), self-host its woff2 under `assets/fonts/`, declare it in
`<slug>.css` with the brand family first in the stack, and add a canon request.

## Gate (Phase 4) — per breakpoint 1440 AND 360, through run-bg, never in the foreground
```
LIVE="https://strensiq.com/<path>"; PROTO="http://localhost:8791/<slug>-proposed.html"
node stardust/scripts/replica/run-bg.mjs start --name <slug>-1440-iter1 -- stardust/scripts/replica/gate.sh <slug> "$LIVE" "$PROTO" 1440 iter1 --full --main "<content-root>" --consent "a.wscrOk"
node stardust/scripts/replica/run-bg.mjs start --name <slug>-360-iter1 -- stardust/scripts/replica/gate.sh <slug> "$LIVE" "$PROTO" 360 iter1 --full --main "<content-root>" --consent "a.wscrOk"
node stardust/scripts/replica/run-bg.mjs wait          # exit 75 = still running → wait again as your NEXT call
node stardust/scripts/replica/anchor.mjs "$LIVE" --width 1440 --main "<content-root>" --consent "a.wscrOk" --cache stardust/replica/gates/<slug>-1440/anchor-live.json
node stardust/scripts/replica/anchor.mjs "$PROTO" --width 1440 --main "<content-root>"
node stardust/scripts/replica/cap-probe.mjs "$LIVE" --against "$PROTO" --design DESIGN.json --slug <slug> --main "<content-root>" --build-main "<content-root>" --consent "a.wscrOk"
```
`<content-root>` must match on BOTH sides (on live it is typically `body > div` holding the sections — adopt the live
root's structure, e.g. `div:has(> section)` or the live class, on your prototype's main wrapper). First and last round
`--full`; rounds between are pixel-only. Pass bar per width: content-diff 0 🔴 + 0 nothing-lost 🟡, pixel ≤ 10 %,
|Δh| ≤ 8 px, clip-probe 0, overflow ok, cap-probe PASS. Fix the FIRST section whose anchor `[y,h]` disagrees, top-down.
Hard cap: 3 iterations per breakpoint; then log residuals (cause + band + who inherits) and stop.

## Interaction parity (REQUIRED gate output — evidence rule, verbatim from recreation-procedure.md)
**The evidence rule: motion is OBSERVED at runtime, never inferred from
static classes or CSS rules.** Run `../scripts/motion-observe.mjs` ONCE per
archetype live URL (full down+up scroll traversal; `--click` each
carousel/widget control; `--hover` each distinct card/teaser/button
family; reuse the JSON — observation costs live hits like any probe).
Implement ONLY behaviors that measurably fired, with the recorded trigger
mechanism, durations, and thresholds. Static source CSS is then the
authority for the exact keyframe/easing VALUES of those fired animations.
A behavior implemented without a runtime trace naming it is a fidelity bug
— same severity as an unregistered design change. **Timer-driven media IS
a fired behavior** even though the capture instruments stop it: `autoplay`
/ `loop` on a `<video>`, a `currentTime` that advances between two samples,
a slide index that changes with no interaction — the observe JSON's `media`
block records them before any freeze. "Dead" means never fired on live,
never "stopped by the freeze"; a video or carousel the freeze paused is
implemented and listed in `captureState[].restoreAtDelivery`.


Instruments (project copies): `node stardust/scripts/replica/motion-observe.mjs "$LIVE" stardust/replica/motion/<slug>.json --width 1440 --consent "a.wscrOk" --click "<each widget control>" --hover "<each card/button family>"` (and `--width 360` → `<slug>-360.json`), then the SAME pokes on "$PROTO" → `<slug>-build.json` / `<slug>-360-build.json`, then `node stardust/scripts/replica/motion-compare.mjs <live.json> <build.json>`. Chrome behaviours already in canon.js (header morph, menu, floating sub-nav, ISI tray, exit modal) are reused — only add page-specific behaviour (accordions, modals, video, hotspots) to `<slug>.js`. Re-run one pixel round after motion work; the number must return to the gated value.

## Report back (≤ 25 lines, no file dumps)
One line per width: `<slug> <w>: pixel x% Δh y px · content 🔴 n / nothing-lost n · clip n · cap PASS|FAIL · iterations n`;
then residuals (cause), font substitutions added, portations (CSS/JS fallback, why), canon requests (count + one line each),
dynamic features built vs blocked (e.g. forms: UI rebuilt, submission blocked — regulated PII), motion parity summary line,
and anything that needs the coordinator. Write the same record to `stardust/replica/progress-<slug>.json`.
