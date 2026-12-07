# Canon requests (from archetype agents; applied once by the coordinator)

## 404
1. **[applied — canon merge]** **Desktop nav labels wrap to two lines (header 169 px vs 132 px live) — affects index too.** Measured at 1440
   (`measure.mjs`, live /404 and live / vs both prototypes): `.navbar-collapse` 67 px live → 130 px build, every
   `.nav > li > a` 130 px tall (2 × 65 px lines); `header.site-header` 132.375 → 169 px. Cause: Mulish runs a few px
   wider over the four labels than Azo Sans, the 844 px nav row overflows, the flex items shrink and the inline-block
   labels break. Visible in `gates/index-1440/build.png` top band; chrome-parity reports the header as "0/0 texts"
   so it never flagged it. Proposed rule (canon.css, ≥1024): `.site-header .nav > li > a { white-space: nowrap; }`
   — measured on /404: header Δh 0, nav row 845.7 vs 841.7 px (+4 px, no visible shift).
2. **[applied — canon merge]** **Mobile logo renders 0 × 0 at < 1024 — affects index too.** Live markup carries `width="167"` on both
   `.mobile-header__logo` imgs (max-width 102 px caps it → 102 × 60); the canon markup dropped the attribute, so the
   img (max-width:100 % inside a shrink-to-fit flex `<a>`) collapses to 0 × 0 (`measure.mjs` 360: live 102×60 at
   55,67; index + 404 build 0×0). Proposed: add `width="167"` to both logo imgs in the chrome markup and
   `.mobile-header__logo { height: auto; }` (core.css `img { height:auto }`).
3. **[applied — canon merge]** **Mobile header background/right padding are anniversary-only.** Live `.mobile-header` green gradient + 1 px white
   border-bottom and `.right-content { padding-right:10px }` come from `anniversary.css` (`body.anniversary
   header.mobile-header`, `@media (max-width:1023px)`); every page without `body.anniversary` (/404 measured: bg
   `linear-gradient(#000 0%, transparent 100%)`, border 0, `.right-content` padding 0 → Sign Up/Events Δx −10 px)
   renders the default. Proposed: scope canon lines 154–155 and 182 under `body.anniversary`, default
   `background: linear-gradient(180deg,#000 0%,rgb(0 0 0/0%) 100%); border-bottom:0;` and `padding-right:0`
   (keep `.mobile-header--visible` white). 404.css carries the override meanwhile.
4. **[applied — canon merge]** **Header details from `css/main.css?v=6` the canon misses — affects index too.** `.get-cta a { white-space:
   nowrap }` (build "SIGN UP" wraps to two lines inside the 78 px button at 1440 — crop-compare header band 4.7 %
   thick) and `.hcp-site .fa { padding-left:7px; color:#00a8e1; font-size:16px; position:relative; top:2px }`
   (measure 1440: live chevron 12.7×16 cyan, build 5×14 white → the whole top menu sits Δx +11 px). Proposed: add
   both to canon.css ≥1024 (404.css carries them meanwhile).
5. **[applied — canon merge]** **Desktop nav row metrics + dropdown anchor (css/main.css) — affects index too.** `.navbar-collapse .nav li
   { line-height:65px }` with an INLINE label (canon: inline-block a, li lh 22px) makes the live row 67 px (canon
   65 px) → Sign Up/Events sit 1 px high; and `.hasSubNav .subnav { right:0; width:100%; min-width:315px }` (canon
   `left:-7px; width:315px`) — measured 1440: live first dropdown x 290, canon x 440 (Δx +150, visible on hover).
   Proposed (≥1024): `.site-header .nav > li { line-height:65px } .site-header .nav > li > a { display:inline }
   .site-header .subnav { right:0; left:auto; width:100%; min-width:315px }` — measured on /404: row 67 = 67,
   CTA Δy 0, dropdown Δx 0.
6. **[declined — page-specific inline head style; stays in 404.css]** (info, no canon change) /404's head carries `<style> .isi-header {z-index: initial;}.isi-sticky.isi-fullHome
   {bottom: -40vh;}</style>` — the ISI tray sits permanently 40vh below the viewport. Ported in 404.css only.

## important-safety-information
1. **[applied — canon merge]** **Cookie-disclaimer bar is missing from the canon chrome (every non-home page carries it).** Server HTML of
   /important-safety-information has `.cookie-disclaimer > .cookie-banner > .t-white + .cookie-closer` as the first
   child of BOTH `header.mobile-header` and `header.site-header`; `scripts/main.js` ("Cookie Code") shows it on a fresh
   visit, sets `[role=main]` margin-top to the FIRST bar's outerHeight (the mobile one → 108 px at 360, 0 at ≥1024
   where that header is hidden) and hides it on a `[data-cookie]` click (sets `cookieDisclaimer=true`). Measured live:
   1440 bar 1440×52 at y 0 (header 225 px tall), 360 bar 360×108 (mobile header 240 px), main margin-top 108 px.
   Proposed: move `.cookie-*` rules + the JS from important-safety-information.css/.js into canon.css/canon.js
   (markup in the shared chrome only for pages whose server HTML has it; home has none).
2. **[applied — canon merge]** **Inner-page white header variant (from the page's own important-safety-information.css).** ≥1024: header white,
   logo `logo-alt` (served as PNG 572×281 under a `.svg` name — rehosted as `assets/media/logo-alt.png`), logo
   margin-left 0 and shrunk to 165.64 px, topmenu + nav links `#005d55`, `.hedright > .d-flex` `space-around`, the nav
   wraps ("LIFE WITH STRENSIQ" on a second row, header 225 px). <1024: mobile header transparent, green logo, green
   bars. Lives in important-safety-information.css; other inner pages likely share it — consider a canon variant
   class instead of per-page copies.
3. **[applied — canon merge]** Co-sign /404 #2 (mobile logo `width="167"` — measured the same 0×0 → 102×60 here) and /404 #3 (mobile header
   border-bottom 0 + `.right-content` padding-right 0 off home; Sign Up/Events Δx −10 px here before the override).
4. **[applied — canon merge]** Co-sign /404 #4: `.get-cta a { white-space: nowrap }` (carried here) and the `.hcp-site .fa` chevron (NOT
   carried here: measured top menu Δx +7…+10 px at 1440, logged as a residual for the canon fix).
5. **[applied — canon merge]** **Side rail height is anniversary-only.** styles_main.css ≥992 `.hpp-dtc-m-sidebar { height: 36.6rem }` = 366 px
   (measured live here: 1392,194 48×366); the canon's 548 px is the home's anniversary.css value. Proposed: canon
   366 px, index.css 548 px.
6. **[applied — canon merge]** **Site-wide `a:hover` rules missing.** css_main.css `a:focus, a:hover { color:#343434 }` + `a:hover
   { text-decoration:none }` — observed live (motion-observe hover: `.isi__link`, side-rail `a` color → #343434 over
   .5 s). Carried here at element specificity (`a:where(:hover,:focus)`) so canon class rules still win.
7. **[declined — page-specific (the page stylesheet); stays in important-safety-information.css]** (info) Footer on this page: important-safety-information.css ≥1024 `.hpp-dtc-footer__content { padding-inline:
   2.15rem }` and live `.alexion-logo` capped at 175 px — page-specific, carried in important-safety-information.css.

## what-is-hpp
1. **[applied — canon merge]** **Mobile header carries home-only values.** canon `.mobile-header` gradient #002b27→#005a52 + 1px white border-bottom
   and `.mobile-header .right-content { padding-right: 10px }` come from styles_anniversary.css L406/L411, scoped there to
   `body.anniversary`. Every other page runs styles_main.css L27: `background: transparent linear-gradient(180deg, #000 0%,
   #00000000 100%) 0% 0% no-repeat padding-box`, no border, right padding 0. Evidence (360): live right-content padding 0 vs
   build 10 (Sign Up/Events Δx −10), live header 132 px vs 133, live top band shows the hero photo under a transparent bar
   (0–500 band 13.6 % → 4.2 % once overridden). Proposed: scope the three values to `body.anniversary`; base = the fade.
2. **[applied — canon merge]** **Mobile logo renders 0 × 0.** `STRENSIQ_logo--white.svg` is viewBox-only; inside the shrink-to-fit flex `<a>` it gets
   no width (also on home: index-360 chrome-parity `ICON #0 102→0`). Live 102 × 60. Proposed: `.mobile-header__logo { width: 102px; }`.
3. **[applied — canon merge]** **ISI tray header is covered by the scroll body at < 768.** Live `.isi-sticky .isi-header` has z-index 111; canon lets
   `.isi-scroll` (top 28px) paint over the 72 px header (one truncated line, no "+" visible; home has the same crop).
   Proposed: `.isi-sticky .isi-header { z-index: 111; }`.
4. **[applied — canon merge]** **Root overflow clip is site-wide.** styles_core.css L29 `html { overflow-y: scroll }` + css_main.css L397
   `body { overflow-x: hidden }`. Without them the build overflows wherever the source relies on the clip (this page:
   skeleton modal × legend at right:-85% → scrollWidth 1495 at 1440; hero row 371 px at 360). Proposed: add both to canon base.
5. **[applied — canon merge]** **Floating sub-nav.** (a) `section.floating-subnav .floating-subnav__menu a.active { color: #d0d023; transition: all .3s ease }`
   (styles_main.css L419) is missing. (b) canon.js's `showStickySubnav` flag lacks the page's `.subnav-intersected`
   observer (scripts/main.js L14895: true once the PageSubnav is scrolled out, rootMargin 10px) — observed live
   (motion/what-is-hpp-360.json: `floating-subnav--opened` ×5 from y 1079); implemented page-side in what-is-hpp.js with the
   shared-flag semantics. Proposed: move the observer into canon.js so every PageSubnav article inherits it.
6. **[applied — canon merge]** **Display face size-adjust 102 % is ~1.4 % too wide.** Raw League Gothic / druk-bold canvas width ratio: mean 1.014 over
   19 what-is-hpp display strings (HYPOPHOSPHATASIA 1.003, HOW A DOCTOR MAY DIAGNOSE HPP 1.028 …) and 1.013 over 8 home
   strings, so 102 % renders ≈ 3.4 % wide. Re-declaring the face at 100 % reproduces the live 360 geometry exactly (hero
   721 px, diagnose 1342 px vs 695 / 1374 at 102 %) — those two wraps are most of this page's 360 offset. Proposed:
   size-adjust 100 % (ascent/descent overrides rescaled), then re-gate home.
7. **[applied — canon merge]** **Desktop nav current-page underline.** styles_main.css L1313 `.in-flex .activeli:after` (2 px #dfdf00 at the item's
   bottom, ≥ 992) on the current page's item (scripts/main.js adds `.activeli`). Page-side now; proposed canon rule
   `.nav > li.activeli::after` with the class authored per page.
8. **[applied — canon merge]** **Substitute faces for two more licensed families** (declared in what-is-hpp.css): cubano (Adobe kit) → "Lilita Cubano"
   (lilita-one-latin.woff2, uppercase width ratio 1.002, spread 0.006, ascent/descent 100/20 = cubano's); A750-Sans Bold
   (self-hosted, licensed; PageSubnav "Jump to" < 1024) → "Public Sans A750" (public-sans-700-latin.woff2, ratio 1.030 →
   size-adjust 97.1 %). Proposed: move both @font-face blocks + `--font-cubano` / `--font-a750` into canon.css.

## getting-started-on-strensiq-request-a-starter-kit
1. **[applied — canon merge]** **Co-sign /404 #1, #4, #5 (desktop header).** Measured here at 1440 (chrome-parity `--region desk=header.site-header`,
   the default probe never sees the desktop header): nav labels 65 → 18 px text boxes / Δy −25 once
   `.nav > li { line-height:65px }` + inline `a` + `white-space:nowrap` (nav + `.get-cta a`), `.topmenu .fa`
   12.7×16 with 7 px lead (live) vs 5×14 → top menu Δx +11 → +4. Carried in this page's CSS meanwhile. Header crop
   band (y 0–120) 6.03 % → 4.48 %; the rest is Mulish vs Azo widths in the top menu + hero photo under the fade.
   Also: the current-page dropdown link is bold on live (`.subnav a.active` 700 at ≥ 1024; canon 400).
2. **[applied — canon merge]** **Co-sign /404 #2–#3 + what-is-hpp #1–#2 (mobile header).** Same numbers here (360: logo 0×0 → 102×60, Sign Up/Events
   Δx −10, fade background, no border). Carried as `.mobile-header:not(.mobile-header--visible)` so the scrolled white
   state still wins.
3. **[applied — canon merge]** **Co-sign what-is-hpp #3 — at 1440 too.** Live `.isi-sticky .isi-header` z-index 111; at 1440 the canon tray's scroll
   body (y 738) paints over the lower 22 px of the 50 px header in the first viewport (gate crop y 690–800). Carried.
4. **[applied — canon merge]** **Co-sign what-is-hpp #4** (`html{overflow-y:scroll}` `body{overflow-x:hidden}`): this page's submit button is
   452 px wide at 360 on live and is clipped by the body exactly like that. Carried.
5. **[applied — canon merge]** **Co-sign what-is-hpp #5** (floating sub-nav flag must also observe `.subnav-intersected`): implemented page-side
   here with the shared-flag semantics (getting-started-on-strensiq-request-a-starter-kit.js) — every PageSubnav page
   needs it, so canon.js is the right home.
6. **[applied — canon merge]** **Co-sign what-is-hpp #6 (League Gothic size-adjust 102 % → 100 %).** Here "TAKE THE NEXT STEP WITH STRENSIQ"
   (42 px, ls 2 px) measures 428.6 px raw vs Druk 410.7 px and wraps by 0.1 px in its 492.5 px column (Δh +42).
   Compensated page-side with `letter-spacing: 1.95px` on `.sc-form .title` (≥ 992) — drop it once canon goes 100 %.
7. **[applied — canon merge]** **Co-sign what-is-hpp #7** (`.nav > li.activeli::after`) — carried here, authored on the GETTING STARTED item.
8. **[applied — canon merge]** **A750-Sans substitute — pick one.** This page declares "Roboto A750" (Roboto 900, measured at the rule's weight 900:
   width ratio 0.974 spread 0.025, cap 71.1 vs 70.9 → size-adjust 102.7 %); what-is-hpp declared "Public Sans A750"
   (700, ratio 1.030). One canon face for "Jump to" is enough — coordinator to choose and drop the other.
9. **[applied — canon merge]** **Side rail height varies per page.** Live here 1392,194 48×413 (ul 333 + padding 38/42); ISI page measured 366,
   home 548. Carried 413 px here; canon should not hard-code the home value (consider a per-page custom property).
10. **[applied — canon merge]** (info) **In-page ISI ±26 px wrap residual is site-wide.** Here 1440: `.isi-block > :nth-child(6)` ("The most common
   side effects…") 104 → 78 px (4 → 3 lines); 360: `.isi-block > ul:nth-of-type(2)` 884 → 910 px (+1 line). Same canon
   markup/CSS on every page, so it is every page's |Δh| 26 — a canon-level compensation would let all archetypes pass
   the 8 px bar.

## what-is-strensiq-how-strensiq-works
1. **[applied — canon merge]** **Side rail height is computed, not a constant — resolves request-a-starter-kit #9 / ISI #5.** scripts/main.js
   `resizeFloatingMenu()` (on ready, again after 1000 ms, and on resize at ≥ 768) sets `.hpp-dtc-m-sidebar` inline
   `height` = the FIRST `.hero-box` outerHeight. Here 413 px (hero-box 608×413 at 1440, matched-rules dump shows
   `[inline] height: 413px`); pages without a `.hero-box` keep the CSS value (styles_main ≥ 992 36.6rem = 366; home's
   anniversary 548). Proposed: canon.js carries the function (implemented page-side in what-is-strensiq-how-strensiq-works.js),
   canon.css base 366 px at ≥ 992, index.css 548 px.
2. **[applied — canon merge]** **Co-sign what-is-hpp #3 + extend the ISI tray fix to 1440.** core.css `.isi-header { position: relative; z-index: 111 }`
   AND `.isi-scroll>.l-grid { position: relative; z-index: 1 }`, plus main.css (≥ 1366) `.isi-scroll > .l-grid
   { padding-right: 0 }` (measure 1440: live padding `40px 0 40px 25.6px` vs canon `40px 25.6px`, tray text column
   +25.6 px wider → the visible first lines re-wrap). Measured on this page: header z-index 111 → auto in the build hid
   the bar under the scroll body at both widths (360 band 500–1000 11.4 % → 5.7 % once fixed). Proposed: all three in canon.css.
3. **[applied — canon merge]** **Co-sign /404 #1/#4 — but nowrap the CTAs too.** With only `.nav > li > a { white-space: nowrap }` the 1440 nav row
   overflows and the flex shrink moves to `.get-cta` ("SIGN UP" broke onto two lines in iter1). core.css carries
   `.get-cta a { … white-space: nowrap }` (live computed `whiteSpace: nowrap`, build `normal`). Proposed: both nowraps.
4. **[applied — canon merge]** **Co-sign what-is-hpp #7 (activeli) + mobile sidenav current item.** Here the desktop item is WHAT IS STRENSIQ?
   (`li.hasSubNav.activeli`) and the mobile `.menu-item--active` moves from HOME to "How STRENSIQ works" (rendered DOM).
   Canon markup hard-codes HOME active — the per-page assembly must move it.
5. **[declined — module CSS is not chrome: it moves into block CSS at deploy; consolidating it now would re-open the specificity tie-breaks this request documents and every page copy is gated]** **Shared module CSS for the canon (hero-split, page-subnav, iq-callout, patient-support-promo, video-promo-band).**
   Authored in what-is-strensiq-how-strensiq-works.css under the live class names (`section.hpp-dtc-m-hero.internal-hero`
   [data-module=HeroModule], `.rwm-hero` variant, `section.pagesubnav[data-module=PageSubnav]`, `section.iq[data-module=
   CalloutBlock]`, `section.hpp-dtc-m-hpp-patient-support` with its Bootstrap utility classes kept verbatim), each lifted
   from the CDP matched-rule cascade at 1440/360 (`.work/replica/what-is-strensiq-how-strensiq-works/m{a,b}-*-d.txt`).
   Gated here at 0.0–1.7 % per band on every one of those sections at 1440 and 360. Proposed: move these blocks + the
   source grid (`.l-grid/.l-row/.l-col/.l-ten`, `:where()`-scoped so specificity stays the source's 0,1,0) and the
   Bootstrap subset into a canon `modules.css`. Specificity matters: a `.page-content` prefix on the utilities broke
   three source tie-breaks (`.custom-max-width` vs `.col-12`, `.strensiq-treats` vs `.mt-0`, `.twoup` vs
   `[data-module]+[data-module]`) and an unscoped `.l-grid` rule reached the canon ISI grids — use `:where()`.
6. **[applied — canon merge]** **Licensed-face substitutes — converge with what-is-hpp #8 (same family names, different descriptors).** This page
   declares the same "Lilita Cubano" / "Public Sans A750" families on the same woff2 files (first harvested here), with
   size-adjust from its own copy: cubano 16.5 px quote string 1.011 → 98.9 % (ascent/descent 101.1/20.2); A750 700
   "Jump to HOW HEALTHY BONES" 1.023 → 97.7 %. what-is-hpp measured 1.002 / 1.030. Coordinator: one descriptor set in
   canon.css (suggest the mean of both pages' ratios), drop both page copies.
7. **[applied — canon merge]** **Hovers the canon lacks (fired here, hover-diff + transition events).** global.css `.cta:hover { background:
   var(--dark-green); color:#fff }` and `.cta.cta__white:hover { background:#fff; color: var(--dark-green) }` (both CTAs
   here, 500 ms); core.css `.hero-box .video-link-container:hover .video-btn { transform: scale(1.2); transition: all .3s
   ease; transform-origin: center; pointer-events: none }` (observed transform 300 ms on the play disc — the home hero
   video link uses the same `.video-link-container` and recorded its hover dead; worth re-probing the inner span there).
   Carried page-side, scoped to this page's modules.
8. **[applied — canon merge]** (info) **Non-anniversary mobile header** — co-sign /404 #3 / what-is-hpp #1 (carried page-side with the 404 values).
9. **[declined — page-specific header width; stays in this page's CSS]** (info) **Page-specific desktop header width.** how-strensiq-works.css `.hpp-dtc-p-how-strensiq-works
   .jcnt-end.align-items-center { width: 1020px }` (≥ 1366) shrinks the logo column to 160 px (header 128.25 px vs
   canon 132.375) and `.logo { margin-left: -5px }` (≥ 992). Page-level only, carried in this page's CSS.

## getting-started-on-strensiq-strensiq-videos
Fixed page-side in `stardust/prototypes/getting-started-on-strensiq-strensiq-videos.css`; each also reproduces on the gated home build.
1. **[applied — canon merge]** **Mobile header background and border are anniversary-only.** live `styles/anniversary.css` L406/L411 scope the dark gradient, the 1px white border-bottom and `.right-content { padding-right: 10px }` to `body.anniversary`. The base rule (`styles/main.css` L27) is `background: transparent linear-gradient(180deg,#000 0%,#0000 100%) 0 0 no-repeat padding-box`, with no border and no padding-right. Evidence: chrome-parity 360 shows Sign Up Δx −10 (188→178) and the header is 133 vs 132 px. Proposed rule: canon carries the base rule and moves the anniversary variant under `body.anniversary`.
2. **[applied — canon merge]** **Mobile logo renders 0×0.** The viewBox-only SVG sits in a shrink-to-fit flex item. chrome-parity 360 shows `ICON #0 Δw −102 Δh −60`, and the home iter3 shows the same. Proposed rule: `.mobile-header__logo { width: 102px }` (live is 102×60).
3. **[applied — canon merge]** **The ISI tray header is covered by `.isi-scroll`.** The scroll body sits at `top: 28px` and the header has no stacking. The live rule is `styles/core.css` L9179 `.isi-header { position: relative; z-index: 111 }`. Measured on the build at 360: header 72 px, scroll from +28 px, so only line 1 of the 3-line banner shows. Proposed rule: add `z-index: 111` to `.isi-header`.
4. **[applied — canon merge]** **Desktop nav labels and the Sign Up button wrap to two lines.** Mulish runs about 1% wider and the li and button boxes are the live widths. The build measured `.nav > li` at 130 px tall vs 67 live, and showed "SIGN / UP". chrome-parity does not see it because the desktop header pairs 0 texts. Proposed rule: `white-space: nowrap` on `.nav > li > a` and `.get-cta a` at ≥1024.
5. **[applied — canon merge]** **Active-section underline is missing.** live `styles/main.css` L1313 `.in-flex .activeli:after` draws a 2px #dfdf00 underline at the li bottom (≥992). Interior pages mark their section li `activeli` and their sub-link `active`. Proposed rule: canon carries it. It has to be pinned with `top: 65px` until the li box is 67 px.
6. **[applied — canon merge]** **canon.js floating sub-nav needs the `.subnav-intersected` observer.** live `scripts/main.js` L14895 shares one `showStikySubnav` flag between the page-subnav observer (`rootMargin 10px`, true once scrolled past) and the in-page ISI observer. canon.js only has the ISI half. motion 360 shows `floating-subnav--opened` at y 2000 on live. This page adds the missing half in its own JS. Proposed rule: move it into canon.js, since every interior page with a PageSubnav needs it.
7. **[declined — advisory — live uses the same IntersectionObserver mechanism (scripts/main.js ISIObserver), no trace of a divergent live state]** **The ISI tray hide is IntersectionObserver-only and misses jump scrolls.** A `scrollTo(bottom)` then `scrollTo(0)` probe left the tray state stale on the build. Advisory only.
8. **[declined — see how-strensiq-works #5]** **Shared interior modules.** hero-split (`HeroModule .internal-hero`, including the `.row.mx-0::after` curve) and page-subnav (`PageSubnav`, which has the sticky `.scrolled` state, scroll-spy, smooth anchors and the `<1024` "Jump to" list) are authored here. Other interior archetypes need them, so they are candidates for a shared module file.
9. **[applied — canon merge]** **Desktop nav wraps at 1440 on the substitute font.** Live `ul.nav` items sit at max-content (111.1 / 156.5 / 254.2 …,
   841.7 of the 844 px nav); with Mulish each item is ~1 px wider, the flex row shrinks and every item plus "SIGN UP"
   breaks onto two lines (build header 169 px vs live 132; home's build has the same 169 px). chrome-parity cannot see it
   at 1440 (it probes the hidden mobile header: "0 paired of 0/0 texts"). Proposed: `.site-header .nav > li > a,
   .site-header .get-cta a { white-space: nowrap; }` (applied page-side in what-is-hpp.css).
9. **[applied — canon merge]** **Glyph-level metric faces for the Mulish substitute.** The live str-width ratios at 16px (Azo vs Mulish) are ® 0.55, ™ 0.68, — 0.78 and ’ 1.17 at 400 (700: 0.54 / 0.68 / 0.78 / 1.07). The whole-face size-adjust leaves these glyphs 30–85% wider. On this page the wider ™ flipped the 360 hero paragraph to 9 lines and put +26 px on everything below it. Pixel went from 19.7% to 4.25% and Δh to 0 once the page added `unicode-range` faces carrying each glyph's ratio. The canon ISI copy is ®-dense, so this probably also explains the home ISI ±26 px residual. Proposed rule: move the faces into canon.css.
10. **[applied — canon merge]** **Desktop top-menu row and HCP chevron (1440).** The header crop is 6.25%. The top-menu links sit about 11 px right of live (live `css/main.css` L537 `.topmenu .in-flex { gap: 10px }` vs the canon's li padding/margin), the nav row sits about 2 px low, and the "Visit HCP Site ›" chevron is white where live is cyan. chrome-parity pairs 0 desktop-header texts, so only the crop sees this. Proposed rule: re-lift the canon `.topmenu` spacing and the chevron colour against live.
