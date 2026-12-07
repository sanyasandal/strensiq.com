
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

## important-safety-information — prototype authored and gated, passes 1440 + 360 (2026-12-07)
- `stardust/prototypes/important-safety-information-proposed.html` + `.css` + `.js` on top of canon. Content root
  `div[role=main]` (live structure: `section[data-fullwidth] > div(padding-top 140) > .l-grid > .l-row > .l-col-12 >
  .isi-body`). ISI copy verbatim from the rendered DOM; title kept verbatim.
- Live shows NO ISI tray and NO in-page #ISI on this page — mirrored. Canon `.isi .isi-block > :nth-child` margins
  do not apply (no `.isi` ancestor): children carry 0 margins, spacing is the authored `<br>` lines (kept).
- Chrome differs from home: cookie-disclaimer bar in both headers (main.js shows it, sets main margin-top), white
  desktop header with `logo-alt` (a PNG under a .svg name) + green links + wrapping nav, transparent mobile header,
  page inline `a { color:#113dcb; underline }`, side rail 366 px, footer padding-inline 2.15rem. Carried in the page
  CSS; 7 canon requests appended.
- Gate (3 iterations each): 1440 4.22 % Δh 0, 360 6.04 % Δh 0; content 0 🔴 / 0 nothing-lost; clip 0; overflow ok;
  cap-probe PASS at 2560; anchors identical. Residuals are font-substitution only, plus the canon's missing
  `.hcp-site .fa` chevron (top menu Δx +7…10 px, left for the canon fix).
- Motion: observed live + build at 1440/360; added `a:hover/focus` colour (css_main.css) for element-coloured links;
  everything else is canon behaviour; dead: outline-width/bottom no-op transitions, bootstrap collapse on hidden nav.

## getting-started-on-strensiq-request-a-starter-kit — Recreate — form archetype prototype authored (2026-12-07)
- `stardust/prototypes/getting-started-on-strensiq-request-a-starter-kit-proposed.html` + `.css` + `.js`, linking canon.css/canon.js (chrome, ISI, footer, exit modal reused verbatim; nav active states set per page).
- Modules: internal hero (hero-split), page sub-nav (sticky >= 1024, scroll-spy), starter-kit hotspot image + item modal + pill callout, Sitecore Experience Forms block, video promo band, CTA band. Values from styles_main.css, styles_core.css, the page stylesheet request-for-starterkit.css, the page inline `<style>` (submit padding, field-validation hidden) and computed styles at 1440/360.
- Form (dynamics row #5, regulated PII): labels, messages, opt-in copy and field order verbatim; `data-submission="blocked"`, no action, submit always prevented. The empty-submit validation state observed on live (motion click) is mirrored; validation is data-driven (`data-validate`) so the three sibling forms reuse it.
- Font: "Jump to" (< 1024) renders licensed A750-Sans → Roboto 900 (OFL, width ratio 0.974, size-adjust 102.7 %), brand family first.

## 404 — prototype authored and gated, pixel PASS at 1440/360, ISI font residual inherited (2026-12-07)
- `stardust/prototypes/404-proposed.html` + `404.css` on top of canon.css/canon.js. Content verbatim from
  `current/pages/404.json` (h1 "Page Not Found", body line, HOMEPAGE → /Strensiq-Home); source `<title>` "STRENSIQ®
  (asfotase alfa) | About the Disease" kept verbatim. Live `/404` answers HTTP 200 (soft-404); a real missing URL
  answers 404 with a byte-identical body — EDS 404.html should keep this page's content.
- Lifted model: the `.l-col` grid column FLOATS, so `section.pushdown` is only 247/140 px tall and the in-page ISI bar
  (flex BFC) clears the float — reproduced as-is (anchor: pushdown Δ0 at both widths). The page's inline head style
  (`.isi-sticky.isi-fullHome {bottom:-40vh}`) keeps the ISI tray below the viewport — ported.
- Canon chrome defects found by measure.mjs (affect index too) → 5 canon requests: desktop nav labels wrap (header
  169 vs 132 px), nav row 65 vs 67 px, dropdown anchored left (Δx +150), SIGN UP wraps + HCP chevron unstyled
  (css/main.css rules missing), mobile logo 0×0 (dropped width="167"), anniversary-only mobile header bg/padding.
  All carried in 404.css until the coordinator back-ports them.
- Gate: 1440 6.01 % · 360 8.23 %; content 0 🔴 / 0 nothing-lost; clip 0; overflow ok; cap-probe PASS (2560).
  |Δh| 26 px both widths = the canon's permanent ISI font-wrap residual (same paragraphs as index).
- Motion: observed live+build at 1440/360; only page-specific behaviour is the HOMEPAGE button hover (CSS);
  every other fired behaviour is canon; post-motion pixel round returned to the gated numbers.

## what-is-hpp — Recreate — article archetype prototype authored (2026-12-07)
- `stardust/prototypes/what-is-hpp-proposed.html` + `what-is-hpp.css` + `what-is-hpp.js`; chrome, ISI and footer
  are the home canon verbatim (the live server HTML of header/ISI/footer is byte-identical to home) with this
  page's active states (sidenav `menu-item--active`, desktop nav `activeli` underline).
- Content verbatim from the server HTML (11 sections: hero, page sub-nav, HPP and ALP + IQ callout, signs and
  symptoms + skeleton hotspots, symptoms icon columns + pill callout, diagnose, quote band, conditions, video band,
  specialists, patient support, resources). Rules lifted from the cascade actually used on this page
  (bootstrap-derived globals → core → main → what-is-hpp.css → css_main, order kept), scoped `@scope (.page-content)
  to (.isi)` so the canon ISI is untouched.
- Fonts added: cubano → Lilita One (uppercase width ratio 1.002), A750-Sans Bold → Public Sans 700 (1.030, size-adjust
  97.1%). Live overflow: the skeleton modal's × legend (right:-85%) reaches x 1495 at 1440; the source clips it with
  html{overflow-y:scroll} + body{overflow-x:hidden}, lifted here (no build overflow).

## what-is-strensiq-how-strensiq-works — program archetype recreated and gated, 1440 3.19 % / 360 4.54 % (2026-12-07)
- Prototype `stardust/prototypes/what-is-strensiq-how-strensiq-works-proposed.html` + `.css` + `.js` on top of canon
  (chrome/ISI/footer copied from index — server HTML diffed identical for header, ISI and footer). Content root
  `div[role=main]` on both sides. Values lifted from the CDP matched-rule cascade per element at 1440/360
  (`.work/replica/what-is-strensiq-how-strensiq-works/matched.mjs`) — faster and exact vs reading 180 hero rules by hand.
- Gate (3 iterations + post-motion confirmation): 1440 12.58 % Δ207 → 3.40 % Δ26 → 3.19 % Δ26; 360 17.75 % Δ305 →
  4.77 % Δ0 → 4.54 % Δ0. content-diff 0 🔴 / 0 nothing-lost, clip 0, overflow ok, cap-probe PASS (2560, 13 rows).
  Fixes off the instruments: the source's `Calcium-and-phosphate-workB.svg` URL serves PNG bytes (rehosted as .png;
  −155/−227 px), a `.page-content`-scoped `.l-grid` reached the canon ISI grids (−52 px) — grid/utilities now `:where()`
  so specificity stays the source's, ISI tray header z-index 111, `.get-cta a` nowrap, side rail = hero-box height.
- Residual (permanent, font): 1440 |Δh| 26 — the same ISI paragraph wrap as home; everything above the ISI is Δ0.
- Lesson: loading the same-src Wistia E-v1.js on localhost swaps the CTA for an iframe fallback (domain-restricted
  media) — iter3 regressed to 11.33 % at 360; reverted to the live t=0 DOM and logged the popover as captureState.
- Fonts added: cubano → "Lilita Cubano" (Lilita One), A750-Sans → "Public Sans A750" (same names what-is-hpp chose).
- 9 canon requests appended (side-rail mechanism, ISI tray z-index/padding, CTA nowrap, activeli, module CSS, faces, hovers).

## getting-started-on-strensiq-request-a-starter-kit — Source-fidelity gate — pixel/content/cap pass at 1440 + 360, |Δh| 26 inherited ISI residual (2026-12-07)
- 3 iterations per width. 1440: 6.19 % → 5.03 % → **3.56 %**; 360: 11.19 % → 5.58 % → **5.58 %** (post-motion rounds return the same numbers). content-diff 0 🔴 / 0 nothing-lost; clip 0; overflow ok; cap-probe PASS at 2560 (8 rows).
- Fixes off the instruments: desktop nav labels wrapping (chrome-parity `--region` on `header.site-header` — the default probe never sees it), mobile header fade/logo/padding, ISI tray header z-index 111, rail height 413 px, label line-box strut (+2/+4 px), age label pr-5, one hotspot label's line break, form title wrap by 0.1 px (League Gothic size-adjust).
- Residual (permanent, canon): in-page ISI ±26 px wrap flip at both widths (same as home) — fails the 8 px bar like home; canon request #10. Chrome crops: header 4.48 % (1440) / 3.17 % (360), footer 1.95 % / 2.95 % — glyph widths after parity fixes.
- Interaction parity: 3 live observations (1440, 360, hover-first rerun) vs build: 0 missing / 0 extra. Empty-submit validation mirrored (4 invalid fields + 18+ label); submission blocked. 10 canon requests filed under `## getting-started-on-strensiq-request-a-starter-kit`.

## what-is-hpp — Source-fidelity gate — 1440 passes pixel, 360 11.2 % on font-wrap offsets (2026-12-07)
- 1440: 3.33 → 3.16 → 3.16 → confirm **3.03 %**, Δh −26 (shared ISI font residual), content 0 🔴 / 0 nothing-lost, clip 0,
  overflow ok, cap-probe PASS (2560, 0/14). 360: 11.61 → 11.20 → 11.20 → confirm **11.20 %**, Δh −8, content 0/0, clip 0.
- Fixes off the instruments: HeroModule attribute specificity, utility order (px-lg-0 after px-5), css_main .container last,
  enzyme_level is a PNG, html/body overflow clip, non-anniversary mobile header, logo width, ISI tray z-index, desktop nav
  nowrap (header 169 → 132 px), diagnose h2 clip edge.
- 360 residual: −34 px offset from three substitute-font wraps (hero h3 min-content, diagnose h3, conditions body);
  League Gothic at size-adjust 100 % reproduces the live geometry — canon request what-is-hpp #6.
- Motion: observed live + build at both widths; parity on every fired behaviour. 9 canon requests filed.

## getting-started-on-strensiq-strensiq-videos — listing archetype recreated and gated, 1440 6.16% / 360 4.25% (2026-12-07)
- **Prototype.** `stardust/prototypes/getting-started-on-strensiq-strensiq-videos-proposed.html` + `.css` + `.js`, with the chrome from canon. The modules are hero-split (`HeroModule .internal-hero`, including the `.row.mx-0::after` curve), page-subnav (desktop links, the "Jump to" list below 1024, sticky `.scrolled`, scroll-spy, smooth anchors) and video-grid (4 sections, 15 cards). The values were lifted from `styles/main.css` `.strensiq-videos …`, `core.css` PageSubnav/HeroModule and `how-strensiq-helps.css`.
- **Wistia (dynamics row #13).** E-v1 answers "This video is not authorized to be embedded here" on any non-allowlisted origin. The thumbnails are therefore the harvested E-v1 deliveries (play mark baked in; stretched at 1440, cover at 360, as E-v1 renders them). A click opens the observed popover (overlay rgba(0,0,0,.5), 1280×720) around Wistia's own iframe player, using the same ids. Playback on the new host needs the owner to add the domain to the Wistia allowlist.
- **1440 gate.** gate.sh cannot capture the live page. Its sticky sub-nav goes fixed / `display:none` once scrolled, which makes the document 70 px shorter, so stitch-shot stalls twice. I ran the documented per-breakpoint procedure with `--hide "section.pagesubnav"` on both sides, and ran content-diff, visual-diff, chrome-parity and clip-probe separately.
- **Fixes taken off the instruments.**
  - chrome: the anniversary-only mobile header variants, the 0×0 logo, the ISI header z-index (111) and the nav label wrap;
  - layout: the absolute `.hero-bg` static position;
  - mirrored source defect: the stray script text after the footer, clipped as on live;
  - fonts: per-glyph Mulish faces for ® ™ — ’.
- **Results.** 1440: 6.16%, Δh −2. 360: 4.25%, Δh 0. Both widths: content 0 🔴 / 0 nothing-lost, clip 0, overflow ok, cap-probe PASS at 2560. Residuals are logged in `stardust/replica/progress-getting-started-on-strensiq-strensiq-videos.json`. There are 10 canon requests.

## Canon merge — one canon for 7 archetypes, ISI font residual zeroed on 4 of 7 (2026-12-07)
- **Canon** (`stardust/prototypes/canon.css` + `canon.js`): non-anniversary mobile header as the base (green bar, border and
  10 px gutter under `body.anniversary`), logo 102 px, desktop nav row 67 px with inline nowrap labels + nowrap CTAs,
  dropdown `right:0; min-width:315px`, bold current dropdown link, `.activeli` underline, cyan 16 px HCP chevron, ISI tray
  header z-index 111 + scroll grid z-index 1 + ≥1366 padding-right 0, `html{overflow-y:scroll} body{overflow-x:hidden}`,
  site-wide link outline / `a:hover,a:focus` rules, floating sub-nav `a.active`, CTA + play-disc hovers, cookie-disclaimer
  bar, white-header variant `body.header-alt` (the source switches it with a page-level stylesheet; the body class is
  the EDS template equivalent). canon.js gained the `.subnav-intersected` observer, `resizeFloatingMenu` (rail = first
  `.hero-box`, 366 px CSS default) and the "Cookie Code". Page-side copies removed from all 7 page layers;
  `important-safety-information.js` deleted (fully canon).
- **Decisions on disagreements**: A750 → Public Sans 700 at 97.8 % (live "Jump to" 362.1 px; Public Sans 1.023 + cap
  70.7 vs 70.9 after adjust; Roboto 900 1.019 / cap 69.7 — dropped); Lilita Cubano 100 % (live quote ratio 1.000; the
  1.011 / 1.002 page values were other strings); side rail = JS, not per-page constants. Home live re-probe showed the
  getting-started CTA hover and the hero play disc DO fire (the original trace was a miss) → canon hovers, home hero
  cells now carry `.hero-box` as on live. how-strensiq-works + videos load `how-strensiq-helps.css`, whose stray
  `div>div>div:nth-child(1)>p>strong { letter-spacing:.77px }` reaches all 22 ISI paragraph leads — ported page-side.
- **Fonts**: League Gothic 100 % (line metrics kept at 91.8 / 21.42). Mulish re-swept with the ® ™ — faces in place,
  scored on every visible text block of all 7 archetypes vs cached live reads at 1440 + 360
  (`.work/replica/canon/sa-sweep{2,3,5,6}.mjs`): 400 = 100.7 %, 700 = 101 % lowercase/figures + a capitals-only 700
  face at 99.2 % (bold caps run narrower: nav labels 0.993, so the nav row stays 846.6 vs 841.7 px; one 700 face at
  101 % put the CTAs 13 px right). Rejected: punctuation/space faces (worse, 37 vs 27), the ’ face (fixed no line,
  flipped the home quiz card), the coordinator's 101.0 / 99.4 (50 mismatches on the broad probe).
- **Gate (canon-final, --full)**: index 3.00 % / 0 · 4.69 % / 0 (cap PASS 0/6); 404 3.87 / 0 · 5.91 / 0; starter-kit
  2.42 / 0 · 4.32 / 0; what-is-hpp 2.22 / 0 · 8.68 / +40; how-strensiq-works 2.22 / 0 · 10.61 / −28; videos 6.78 / −28
  (manual, sub-nav hidden) · 3.89 / 0; ISI 4.19 / 0 · 7.91 / +24. Content 0 🔴 / 0 nothing-lost, clip 0, overflow ok
  everywhere. Remaining |Δh| are single razor-thin wraps (0.1–1.2 px of line slack on live) logged per archetype; the
  videos card residual was previously cancelled by the ISI −26. Header crop 1440: 4.13 % (home) / 4.33 % (what-is-hpp),
  glyph texture + CTA Δx +3; footer 1.94 / 1.89 % PASS.
- **Motion** (index, build re-observed with the recorded pokes): 1440 17 parity / 3 missing (bg-position ×2,
  outline-width — 4 before) / 0 extra; 360 20 parity / 5 missing (bg-position, bootstrap collapse on the hidden nav —
  7 before) / 0 extra. 45 canon requests applied, 6 declined (page-specific or advisory) — marked in canon-requests.md.

## Migrate — archetypes rendered into stardust/migrated (2026-12-07)
- Canon merge landed (45 requests applied / 6 declined); all 7 archetypes approved hands-off; prototype tables
  (gate-all --stage prototype): 1440 6 PASS + 1 error (videos stitch stall), 360 6 PASS + 1 FAIL (how-strensiq-works
  11.01 %, font residual accepted — direction.md).
- Prototypes now wrap their content root in `<main>` (migrate strict 2); videos title gap filled from verbatim site
  strings (contentDeviation title-gap). `migrate.mjs render --all` → 7 archetypes rendered, 13 siblings pending.

## A-inventory — 20 pages, 7 templates + 3 redirect stubs (2026-12-07)
- `inventory.mjs --state` (archetypes-only): 7 archetypes pending, 13 content-pending siblings keyed through a
  `representative` field on their state rows (article ×3 → what-is-hpp, program → how-strensiq-works, listing ×2 →
  strensiq-videos, form ×3 → request-a-starter-kit, site-map → important-safety-information). The 3 empty source stubs
  (`/what-is-strensiq`, `/getting-started-on-strensiq`, `/life-with-strensiq`) stay `unique` → redirects (dynamics #20).
- rollout.json: DA org sanyasandal / site strensiq.com / ref replica-migration; hosts
  replica-migration--strensiq-com--sanyasandal.aem.{page,live} (the repo's dot folds to a hyphen in the host).

## B-block — Sitecore container names are not the block library; lock deferred to C0 (2026-12-07)
- `blocks.mjs` + `plan.mjs` deduped 12 "blocks" from the sidecars' `data-module` values (live Sitecore containers:
  HeroModule ×13, PageSubnav ×13, FullStack …). Those are not EDS blocks; the C0 foundation unit locks the real
  library (`stardust/eds-block-library.md`) from the 27-module catalog before any cluster converts.

## C0 foundation (3-foundation + 6-chrome) — canon lifted into styles + header/footer/isi blocks, chrome docs ready, DA gated on token (2026-12-07)
- Runtime probe → `stardust/runtime-contract.json` (vanilla EDS 2026 vintage: `p.button-wrapper`, formatted-only
  buttons, trusted-types default policy, template/theme metadata → body classes, no client section-metadata fold).
- Foundation: `styles/styles.css` (canon tokens + base, Bootstrap border-box reset, `--nav-height: 0` overlay chrome,
  button system = the source `.cta` outline, EW edit-mode repaint, empty-section collapse, Arial/Arial Narrow
  metric fallbacks measured against the substitutes), `styles/fonts.css` (all canon faces incl. ® ™ — and A–Z
  per-glyph faces; Font Awesome subset to U+F105, 452 B), `styles/lazy-styles.css` (exit modal). Fonts self-hosted
  under `fonts/`; the brand family stays first in every stack; no licensed file ships (A7/A8 open).
- Chrome: `blocks/header` (mobile header + scroll morph + side nav, desktop header + hover dropdowns, floating
  sub-nav, side rail, cookie bar; active states from the path), `blocks/footer`, `blocks/isi` (auto-appended last
  section from `/fragments/isi`; `isi: off` / `tray-off` metadata; 404 parks the tray), `scripts/delayed.js`
  (exit interstitial from `/fragments/exit-modal`, ignore-popup/third-party rules re-derived from hrefs, off-site
  targets). Canon BEM/camelCase classes kebab-cased for stylelint; values unchanged. `scripts.js` gained the ISI
  auto-block, a `sections:loaded` event, the template stylesheet loader (`/templates/<t>/<t>.css`) and delayed.js.
- Logos/icons are code-origin fixed assets under `/icons` (the STRENSIQ SVG logos embed raster data, 38–43 KB —
  over the DA media limit); authored docs use `:icon:` for rail/social/Alexion marks. Boilerplate demo blocks
  (cards, columns, hero), roboto fonts and search icon removed. `@babel/core` peer added to the lockfile (lint had
  no parser); `.eslintignore` excludes `stardust/`; `content/` added to `.hlxignore`; `lint:breakpoints` wired.
- Chrome documents: `content/nav.html`, `content/nav-isi.html` (ISI page: older nav without STRENSIQ Videos + the
  cookie bar), `content/footer.html`, `content/fragments/isi.html` (tray + in-page copies verbatim; the live
  370–383 px-only `<br>`s dropped), `content/fragments/exit-modal.html` — all `Robots: noindex`, David's-Model lint
  0/0, ASCII-only.
- Block library locked: `stardust/eds-block-library.md` — 4 chrome units + 22 content blocks with owners.
- QA (harness, structural only): `npm run lint` clean; chrome probe 46/46 (1440/360: header rows, 67 px nav row,
  dropdown hover, rail 366 px, ISI 13+13, tray hide/expand, menu toggle, scroll morph, floating sub-nav + dropdown,
  exit modal both copies + ignore-popup new tab, header-alt + cookie bar + margin, 404 tray); qa-gate 11 ok / 2
  expected fails (header block h=0 = overlay chrome; cap probe on a content-less page sees only the ISI 1160 cap).
- Stopped before any DA PUT / preview (DA_TOKEN not yet issued).

## static-404 cluster — ISI page as default content + static template CSS, 404.html with page-not-found block (2026-12-07)
- `content/important-safety-information.html`: 3 default-content sections (`isi-lead` / `isi-details` /
  `isi-indication` section styles), regulatory copy verbatim, metadata Title (source title verbatim) ·
  Description · `template: static` · `theme: header-alt` · `nav: /nav-isi` · `isi: off`. The source h2 title is
  authored as the page h1 (one-h1 rule; same look). `templates/static/static.css` models the source `<br>` lines
  as margins. Harness geometry is identical to the prototype at 1440, and at 360 after the cookie-bar offset.
- `404.html` (code bus): `page-not-found` block (template-slotted), source title verbatim, CSP matches head.html,
  stock Go-back script and inline styles removed, ISI tray parked by C0. HOMEPAGE `/Strensiq-Home` → `/`
  (live alias; redirect row suggested). Harness geometry is identical at 1440 (docH 2318).
- Gates (local, structural): lint clean; davids-model / delivery-lint / localize-links `--check` 0;
  EW probe 13/13 (ISI), roundtrip 3/3 (404); qa-gate fails only on the C0-expected header h=0 / ISI cap.
  1 foundation request: the EW edit-mode CTA repaint matches inline `strong > a`. Media 0. Stopped before PUT.

## home cluster (7-blocks + 9-content) — hero-home, lets-connect, icon-columns, quote-band + content/index.html, stopped before PUT (2026-12-07)
- 4 blocks (owner index): `hero-home` (template-slotted; lede + video line moved between desktop/mobile slots,
  artwork as an authored `.hero-bg` layer, Wistia caption → player dialog), `lets-connect` (keyed interactive
  rows; quiz state machine ported over authored nodes; recommendation copy from the source JS authored as 10
  option rows + 3 `multi` rows; hidden results section folded in; form submission-blocked with client
  validation), `icon-columns` (getting-started look; symptoms/conditions left to the article template),
  `quote-band` (home default; `article` variant left to its template).
- `content/index.html`: metadata Title/Description + `template: home`, `theme: anniversary`; source heading
  outline kept (quiz h1, hero h2); ASCII-only after sanitise. 13 editorial images → `stardust/deploy/media-home.json`.
- Local structural gates: roundtrip --ew exit 0 (117/143 editable, 26 exempt row keys), edit-mode drift 0,
  qa-gate 27/1 (header overlay h=0), box parity 1440/768/360 exact, quiz drive 6 paths 0 pageerror, lint clean.
- Request filed: DESIGN.json containerMaxWidth (static shell cap) fails qa-gate's cap row on full-bleed templates.

## article cluster — what-is-hpp converted, 11 blocks + article template, local gates green (2026-12-07)
- Blocks: hero-split + page-subnav first (authoring note in stardust/eds-conversion-log-article.md), then
  skeleton-hotspots, video-promo-band (Wistia popover, same media id), patient-support-promo, cta-band, pill-callout,
  faq + do-dont (from the sibling captures + live computed styles), and two new repeat-group blocks named after the
  live classes: how-doctor-diagnose, specialist-help. templates/article/article.css: section styles hpp-alp /
  icon-panel / diagnose / specialists + the article looks of home's icon-columns and quote-band.
- content/what-is-hpp.html (template article, section ids via section-metadata `id`); media manifest
  stardust/deploy/media-article.json (24 files, scope article; skeleton.svg minified under the 40 KB limit).
- restoreAtDelivery: sub-nav in-view active state machine (100 ms throttle, mirrors the floating sub-nav), ISI tray
  (C0), Wistia popover on click (overlay, 1280x720, close/Esc). Roundtrip 0 🔴 whole page, EW 78/78; qa-gate only the
  known header h=0; lint clean; freeze unchanged. Pending: program's iq-callout block for #hppandalp.

## form cluster — request-a-starter-kit converted, 2 blocks + form template, local gates green, stopped before PUT (2026-12-07)
- Blocks (owner form): `starter-kit` (reconstructive; 8 hotspot rows label | card | side word, kit image
  row, title reabsorbed; hotspot → `.boxActive` + card + veil, ×/Esc close) and `sign-up-form` (ONE
  reconstructive block for the four Sitecore forms: kind | label | message rows, head + images reabsorbed,
  required = the label's `*`, `data-validate` rules required/email/zip5/phone10/select/checked,
  `data-submission="blocked"`, no action, no network call). Notes: stardust/eds-conversion-log-form.md.
- templates/form/form.css: append-only looks of the article blocks — hero-split `starting-strensiq`,
  page-subnav frame, pill-callout `kit-contact`, video-promo-band `tips`, cta-band `support`.
- content/getting-started-on-strensiq/request-a-starter-kit.html (template form, ids whatsinside /
  howtorequest); media stardust/deploy/media-form.json (9 files, scope form; sk-brands.svg rasterized to PNG).
- restoreAtDelivery: hotspot card state machine; empty-submit validation (4 invalid + messages, focus last,
  18+ #dc3545), submission blocked; ISI tray (C0); Wistia popover (article block). Roundtrip 0 🔴 whole page,
  EW 51/66 (15 exempt), edit drift 0; qa-gate only header h=0; harness boxes = prototype ±1 px at 5 widths.

## program cluster — how-strensiq-works converted, iq-callout + data-table + how-sq-steps + program template, local gates green (2026-12-07)
- Blocks owned: iq-callout (program CalloutBlock default + the what-is-hpp `body.article` look, variant `spaced`),
  data-table (genuine table from the sibling's SVG table artwork, default side-effects look + `studies`, zoom-to-fit),
  and NEW how-sq-steps (grey-section repeat group, `narrow` row word). Reused hero-split / page-subnav /
  video-promo-band / patient-support-promo / cta-band with append-only variants in templates/program/program.css.
- content/what-is-strensiq/how-strensiq-works.html (template program, theme how-strensiq-works, ids
  howhealthybonesareformed / howstrensiqworksinthebody); media stardust/deploy/media-program.json (15 files, scope
  program; 6 oversized/raster SVGs rasterised to PNG). ISI 0.77 px lead letter-spacing scoped in program.css.
- restoreAtDelivery: Wistia popover ob77y2e82u on click (video-promo-band; overlay, 1280x720, Esc/overlay close);
  ISI tray (C0); sub-nav in-view active + sticky (page-subnav). Roundtrip 0 🔴 whole page (EW 23/24, 1 exempt),
  qa-gate only header h=0, harness boxes = prototype ±2 px at 17 widths, typography sweep clean, lint clean.

## listing cluster — strensiq-videos converted, 4 blocks + listing template, local gates green (2026-12-07)
- Blocks: video-grid (4 instances, 15 Wistia ids, `<dialog>` popover; Wistia URL paragraph = exempt config),
  card-grid (resources; `two-up` variant + per-card `logo` / `medium` / `wide` words; no negative gutters — the live
  row overflows 15 px, the build does not), journey-timeline (one image + title: the live steps are baked into the
  SVG, rasterized to PNG; tap-to-zoom viewer < 1024), events-list (interim A2: captured header + chips + loader, the
  Jitterbit API is never called). Built the siblings from captures + live computed styles (fixtures in .work).
- templates/listing/listing.css: append-only `hero-split.strensiq-videos` + `page-subnav.strensiq-videos` variants of
  the article blocks, video / card / journey section styles. content/getting-started-on-strensiq/strensiq-videos.html
  (template listing, composed title, section ids); media manifest stardust/deploy/media-listing.json (28 files).
- restoreAtDelivery: sticky sub-nav + scroll-spy + smooth anchors (page-subnav), Wistia popover (video-grid), 360
  cover / 1440 stretched thumbnails. Box parity Δ0 vs the prototype at 8 widths; roundtrip --ew 0 🔴 (EW 47/62, 15
  exempt); qa-gate only the known header h=0 + DESIGN cap; lint clean; freeze unchanged. 1 foundation request (the
  source-defect text after the footer). Stopped before PUT.

## C-deliver — 7 archetypes converted, delivery blocked on DA_TOKEN (2026-12-07)
- Units converted (code pushed on `replica-migration`, Code Sync serving): foundation (C0, frozen 36 files), home,
  article, static-404, program, listing, form — 25 content blocks + header/footer/isi chrome; lint clean; freeze check 0.
- Waiting on DA: media uploads (home 13, article 24, program 15, listing 28, form 9 — manifests in stardust/deploy/),
  chrome docs (nav, nav-isi, footer, fragments/isi, fragments/exit-modal), 6 archetype documents, then the
  published-origin gates (gate-all --only + crop-compare + chrome parity), siblings (13), redirects sheet.
- Hard blocker: no DA token (stardust/.work/da-token absent; no DA_TOKEN in env).
