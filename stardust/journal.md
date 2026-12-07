
## First page (Track A) — Preserve direction — bounded-single spec synthesized for home (2026-12-07)
- Captured https://strensiq.com/ alone into `stardust/first-page/current/` (crawl --max 1 --dynamics; consent "Accept All";
  cap-probe: content caps 1190/1160/1050/980, shell fluid; the 1316 cap is a hidden Wistia popover — spurious).
- Lifted values (measure.mjs 1440/360 → `stardust/first-page/lift/`, tokens.json) — palette, type ramp, buttons,
  containers; source box model border-box everywhere (Bootstrap 4 reboot).
- Fonts: azo-sans-web/Azo Sans and Druk Bold are licensed → Mulish / League Gothic (OFL), picked by measured
  width ratio on the live page (1.004/1.010 and 0.973); brand names first in every stack.
- Wrote root PRODUCT.md / DESIGN.md / DESIGN.json (provenance bounded-single), `stardust/direction.md`, empty
  inconsistency register (pure replica).
- Dynamics: 9 curated rows in `stardust/first-page/dynamic-features.md`; the Peer Connects form is regulated-PII →
  UI rebuilt with submission blocked; tags/CMP do not ship until the owner decides.

## discovery — 20-URL inventory from sitemap plus home, no junk, no cap (2026-12-07) [site-scope]
sitemap.xml lists 19 URLs; home was added, giving 20. The junk filter matched nothing, and `--prep` implies `--all`. No locale roots exist, so there are no capture gaps.

**Finding: the source URL form.** The sitemap lists trailing-slash URLs, but the site's nav links are slashless. Pages load CSS and JS through document-relative paths (`Content/…`, `../Content/…`). At the trailing-slash form those assets 404, and 17/20 pages render unstyled. The authoritative capture uses the slashless form, and `state.json` urls are slashless. EDS will serve slashless paths anyway; the sitemap form needs redirects at rollout.

## per-page-extraction — 20/20 live Playwright renders at slashless URLs (2026-12-07) [site-scope]
All 20 pages were captured with `crawl.mjs --pages … --max 0 --dynamics`: wait mode medium (2500 ms), HTTP 200, no failures. Consent ("Accept All", cookiereports.com) was dismissed by text match. The first, trailing-slash pass was discarded.

## vision-verification — 16 ok, 4 suspect, all suspects are source defects (2026-12-07) [site-scope]
A subagent read the thumbnails, including offset thumbs for the 9 tall pages. The four suspects:
- `getting-started-on-strensiq` and `life-with-strensiq` are empty, unstyled section stubs with byte-identical screenshots.
- `what-is-strensiq` is a 4 KB blank shell served by the source.
- `events` has a hero, but its list is client-rendered from a Jitterbit API and was empty at capture.

Three pages overflow horizontally on the source: resources at 1455 px, how-to-use at 1552 px and what-is-hpp at 1495 px. The per-page record is in `_crawl-log.json#visionCheck`.

## detect — 13 source URLs probed, 22 findings (2026-12-07) [site-scope]
`dynamics-detect.mjs --urls` covered the archetypes, every form page, events, faqs, resources and how-to-use, all at the slashless form, with reach taken from the crawl. A first probe at the trailing-slash form was killed: the site JS 404s there, so its evidence would have been invalid. Output: `stardust/current/_dynamics.json` and `dynamic-features.generated.md`.

## classify — classes assigned, unknown hosts inspected (2026-12-07) [site-scope]
Finding counts: A2 · CR5 · F6 · I18N1 · M2 · T4 · V1 · X1.
- jitterbit.net is the events-list feed. I did not call the API with the apikey embedded in the page.
- cookiereports.com is the CMP.
- sentry-cdn is error monitoring.
- ajax.googleapis is the jQuery library (noise).
- The I18N row is noise: locale strings in cookie-policy help links.

## triage — 20 curated rows, regulated forms blocked, 9 named assumptions (2026-12-07) [site-scope]
`dynamics-plan.mjs --target-origin https://main--strensiq.com--sanyasandal.aem.page` found 0 host-bound rows, because the site has no first-party APIs. I curated the result into `stardust/dynamic-features.md` and `stardust/dynamic-features-plan.md`.
- **Forms.** All six Sitecore forms are `regulated-pii`: they collect name, email, ZIP and phone, plus a Caregiver / living-with-HPP disclosure or a prescription starter-kit request. The UI is rebuilt and submission blocked (A1).
- **Added rows.** ISI tray, exit-link interstitial, home carousel and quiz, URL-form redirects and empty stubs, none of which the detector covered.
- **Hands-off assumptions A1–A9.** Interim tiers ship. Nothing is decided-out.

## First page (Track A) — Recreate — home prototype authored (2026-12-07)
- `stardust/prototypes/index-proposed.html` + `canon.css` (tokens, fonts, chrome, side rail, ISI, footer, exit modal) +
  `index.css` (anniversary hero, Let's Connect quiz, getting started, life with). Content verbatim from the capture;
  the ISI body is the captured markup reduced to p/strong/ul/li/a/br (sticky and in-page copies differ on the live
  site and are both kept verbatim).
- Omitted as dead: `.hpp-dtc-lets-connect_results` (every row `d-none`; its JS is commented out in scripts/main.js).
- Quiz step 2/3 + the Peer Connects form are authored hidden (step 1 is the captured state); form submission blocked.

## brand-surface-extraction — census, fonts, media, logo, 27 module candidates (2026-12-07) [site-scope]
- **Census.** `style-census.mjs` ran at 1440 and 360 on 20 pages. It was run from a scratch layout copy because the project copy could not find `live-session.mjs` at its flat path.
- **Palette.** ink #343434, teal #005d55, sky #00a8e1, lime #dfdf00, ISI navy #1b274d.
- **Rendered faces:**
  - Druk-bold, Druk Web, Azo Sans and A750-Sans are self-hosted. They are saved to `assets/fonts` and are licensed.
  - azo-sans-web and cubano come from Adobe Fonts kit zfd3sco and are licensed.
  - Font Awesome 4.7 is open.
- **Media and logo.** 174 media files went to `assets/media` with `_manifest.json`. Logos are white and green SVG.
- **cap-probe** over the 7 archetypes: containerMaxWidth 1200 (interior), probeWidth 2560, 4 capRegister notes. The home page is fluid; videos and 404 are capped at 1160.
- **Output.** `_brand-extraction.json`, `DESIGN.json` (pageTypes, modules[], breakpoints) and typed `slots` in every page JSON.

## seed — current-state PRODUCT.md and DESIGN.md written (2026-12-07) [site-scope]
Both are descriptive, in impeccable format, under `stardust/current/`. DESIGN.md has the frontmatter tokens and the 8 canonical sections. The source layout breakpoints are 768 and 1024, with 992/1200 secondary.

## brand-review — brand-review.html rendered with 7 tensions (2026-12-07) [site-scope]
The mechanical detectors fired: T-scale, T-cta-vocab, T-logo-variants, T-color-imbalance, T-tokens-unused, T-img-alt-empty (37.6%) and T-temporal-mark (anniversary hero). The review is rendered in the brand's own teal, lime and Druk.

## state-and-report — state.json pages[] typed, provenance 20/20 live (2026-12-07) [site-scope]
`state.json` now holds 20 rows with status `extracted`, a page type, `archetype: true` on 7 rows, and notes on the source defects. The top-level keys `_provenance`, `site`, `handsOff`, `flow`, `flowChosenAt` and `flowSource` are kept. `site` gained extractedAt, pageCap null (all), totalDiscovered 20, crawled 20, captureGaps [] and urlForm.

Page types: landing 1 · article 4 · program 2 · listing 3 · form 4 · static 2 · unique 4.

Correction to the brand-surface ledger line: 6 of the 8 recorded faces are licensed; Font Awesome and Inter are open.

**Not recorded:** the header contract (`chrome-explore.mjs` → `stardust/chrome/header-contract.json`), because that path is outside this track's write boundary. It is left for the coordinator or Track A.

## prep — extract --prep complete (2026-12-07) [site-scope]
- Inventory: 20 pages.
- Provenance: 20/20 live.
- Module candidates: 27, in `DESIGN.json#extensions.modules`.
- Typed slots are in every `pages/<slug>.json#slots`.
- Capture gaps: none.

## Extract (replica Phase 1, Track B) — 20-page --prep --dynamics capture, typed and triaged (2026-12-07) [site-scope]
Track B is complete. The roster is 20/20 pages. There are 7 archetypes, one per page type:
- landing: index
- article: what-is-hpp
- program: how-strensiq-works
- listing: strensiq-videos
- form: request-a-starter-kit
- static: important-safety-information
- unique: 404

There are 27 module candidates and 20 dynamic-feature rows; the six regulated forms are blocked. The ledger shows `extract prep end` without a start: the prep umbrella phase was not opened separately, and each sub-phase has its own start/end. Findings that need code wait for RECONCILE:
- the URL-form redirects;
- the ISI tray and exit-interstitial runtime;
- the empty stubs.

## First page (Track A) — Source-fidelity gate — home passes pixel/content/cap at 1440 + 360 (2026-12-07)
- 3 iterations per width. 1440: 4.70% → 5.09% → **4.99%**; 360: 21.48% → 7.27% → **6.57%**. content-diff 0 🔴 / 0
  nothing-lost; clip-probe 0; overflow ok; cap-probe PASS at 2560 (5/5 module caps).
- Fixes that came off the instruments: missing Bootstrap row gutters (360 quiz −30 px wide → +110 px tall), hidden
  `<br>` rule at <768, the page's inline `<style>` (legal links + privacy-choices icon), ISI per-position margins,
  role parity (promo/video-link are divs on live), FA angle glyph, hidden results section restored for parity.
- Fonts: Azo Sans only ships 400/700, so Mulish runs as two static faces (500→400, 600→700 like the live
  matching) with measured size-adjusts and normalised line metrics — every section above the ISI is Δh 0.
- Residual (permanent, font): |Δh| 26 px at both widths — single-line wrap flips in long ISI text. Logged in
  `stardust/replica/progress.json`.
- Interaction parity: motion observed live + build at 1440/360; implemented every fired behaviour (mobile header
  morph, menu, floating sub-nav, ISI hide/expand, quiz state machine, nav/CTA/rail hovers); pixel returned to the
  gated numbers. Approved hands-off.

## Reconcile first page — Track B spec promoted, home approved (2026-12-07)
- Promoted `stardust/current/{PRODUCT,DESIGN}.md` + `DESIGN.json` verbatim to the root (bounded spec archived in
  `stardust/first-page/bounded-spec/`); `direction.md` rewritten with the roster (20 of 20).
- 7 checks in `stardust/reconcile-first-page.md` (blocks mapped to catalog modules; dynamics rows merged/added:
  #9→#10, #21 header chrome, #22 floating sub-nav).
- `index` → approved (approvedBy hands-off), prototype `stardust/prototypes/index-proposed.html`.
