<!-- stardust:provenance writtenBy=stardust:dynamics writtenAt=2026-12-07T10:20:00Z readArtifacts=stardust/current/_dynamics.json,stardust/dynamics/dynamic-features.generated-plan.json,stardust/current/_crawl-log.json,stardust/current/pages/*.html synthesizedInputs=[] handsOff=true -->
# Dynamic features — strensiq.com

Source: https://strensiq.com/ (Sitecore XP on IIS/.NET, jQuery + Bootstrap 4.5). Target: `main--strensiq.com--sanyasandal.aem.page`.

Detect probed 13 URLs at the slashless form: every archetype, all form pages, events, faqs, resources and how-to-use. Reach comes from the 20-page crawl. Hands-off is ON. Every owner gate below ships its interim tier and is recorded as a named assumption (A1–A9). No row is `decided-out` by assumption.

## Listings contract
None. The site has no index-backed listings: the video and resource grids are authored static content, and there is no site search. The events list is fed by a third-party API (D-EVENTS below), not by the query index.

## Features
| # | id | feature | class | reach | disposition | target | reproducibility | status | pattern | decision / owner | evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | form-signup | "Sign up for STRENSIQ updates" — Sitecore Experience Form (first/last name, email, ZIP, *I am a* = Caregiver / Someone living with HPP, phone, marketing opt-in, 18+ confirm). **regulated-pii** (health-condition disclosure) | F | /sign-up | rebuild-native | block | needs-backend | scaffolded-awaiting-owner | forms (regulated) | A1: UI rebuilt from live definition, submission **blocked** with an explicit "not connected" notice; owner names the secured endpoint (Sitecore/Salesforce relay) | `_dynamics.json` f-form-fxb-9b9a8bbf…; POST /formbuilder + `__RequestVerificationToken` |
| 2 | form-home-lets-connect | Home "Let's connect / Which best describes you?" result-step sign-up form (same 8-field signature as #1). **regulated-pii** | F | / | rebuild-native | block | needs-backend | scaffolded-awaiting-owner | forms (regulated) | A1 (same endpoint decision) | f-form-fxb-eaf88b2e… |
| 3 | form-peer-connects | Peer Connects "Speak to someone impacted by HPP" request (8 fields incl. *I am a*, phone). **regulated-pii** | F | /getting-started-on-strensiq/peer-connects | rebuild-native | block | needs-backend | scaffolded-awaiting-owner | forms (regulated) | A1 | f-form-fxb-25ad3feb… |
| 4 | form-hpp-star | HPP STAR "Share your HPP journey" (8 fields incl. *I am a*, phone; opt-in required). **regulated-pii** | F | /life-with-strensiq/hpp-star | rebuild-native | block | needs-backend | scaffolded-awaiting-owner | forms (regulated) | A1 | f-form-fxb-72e5d6f7… |
| 5 | form-starter-kit | "Request a STRENSIQ patient starter kit" (first/last, email, ZIP, opt-in, 18+). **regulated-pii** (a request for a prescription-drug starter kit implies treatment status) | F | /getting-started-on-strensiq/request-a-starter-kit | rebuild-native | block | needs-backend | scaffolded-awaiting-owner | forms (regulated) | A1 | f-form-fxb-87670f45… |
| 6 | form-resources-support | Resources "HPP patient support" form (6-field signature as #5). **regulated-pii** | F | /getting-started-on-strensiq/resources | rebuild-native | block | needs-backend | scaffolded-awaiting-owner | forms (regulated) | A1 | f-form-fxb-a4a9c80b… |
| 7 | isi-tray | Sticky Important Safety Information tray (fixed bottom bar, +/- expand toggle, collapses as in-flow full ISI scrolls in) — regulatory chrome | M | 19/20 | rebuild-native | runtime | self | pending | chrome interaction | none — must ship (fair-balance requirement) | `.isi-sticky`, `.isi-banner`, `.isi-expand-toggle`, `#ISI` |
| 8 | exit-interstitial | "You are leaving Strensiq.com" modal on every `a[href*="https://"]` (non-PDF) without `.ignore-popup`; internal variant (HCP site) vs external variant (third party) | M | 19/20 (195 trigger links) | rebuild-native | runtime | self | pending | modal-loader | none | `_dynamics.json` m-modal-trigger-ignore-popup…; `#cookieModal` in raw HTML; main.js handler |
| 9 | home-carousel | Home "Which best describes you?" card carousel (prev/next arrows; swiper) | M | / | rebuild-native | block | self | pending | carousel | none | vision check; `swiper-icons` icon font |
| 10 | home-quiz | Home "Let's connect" step flow (`hpp-dtc-lets-connect`, step-1/step-2, "I WOULD LIKE TO…" → RESULTS) that leads into form #2 | M | / | client-only | widget | self | pending | client-compute | none | main.js `lets-connect_cards` logic; `#quiz`, `#quiz-result` |
| 11 | subnav-accordion | In-page sub-nav jump links collapsing to an accordion (mobile), plus accordion panels | CR | 7/13 probed | rebuild-native | block | self | pending | settled-dom-snapshot → accordion | none: content is in the settled DOM, so only the toggle behaviour is rebuilt | cr-client-rendered-slot-pagesubnavlinks…, …js-accordion__panel… |
| 12 | skeleton-hotspots | what-is-hpp interactive skeleton diagram (Skull and brain / Teeth / Ribs and lungs / Kidneys / Muscles and joints) opening symptom modals | M | /what-is-hpp | rebuild-native | block | self | pending | modal-loader (in-page) | none: modal copy is in the settled DOM | cr-…skeletonarea, …skeletonmodal, …col-lg-5… |
| 13 | wistia-video | Wistia players (inline and popover; captions) on 9 pages, 15 on strensiq-videos | V | 9/20 | embed-passthrough | content | self | pending | media-as-url | none: player ids are public | fast.wistia.com/embed/medias/<id>.json; 25+ media ids in `_crawl-log.json#dynamicSurface.endpoints` |
| 14 | events-feed | Upcoming events list, client-rendered from a third-party Jitterbit API (`snowcompan400821.jitterbit.net/apis/1.0.0/events`, client-side apikey). The list was empty at capture; the "Register" modal target (`data-jd-modal-trigger`) was outside the DOM | A | /events | data-fed | block | needs-business-decision | interim | off-origin-data | A2: the interim ships the authored hero plus a static "check back for upcoming events" state with the source's register link; the owner decides whether the Jitterbit feed (and its CORS allowlist) can serve the EDS host | a-unknown-third-party-host-snowcompan400821…; m-modal-trigger-data-jd… |
| 15 | consent-cmp | Cookie Reports CMP (policy.cookiereports.com): "Privacy Preferences" banner, "Accept All", "Your Privacy Choices" footer link, CookieReportsPanel | T | 19/20 | embed-passthrough | embed | needs-business-decision | scaffolded-awaiting-owner | consent-gated-tags | A3: scaffolded off (martech opt-in only); the footer link is kept as a plain link | t-unknown-third-party-host-policy-cookiereports-com |
| 16 | tags-gtm | GTM + dataLayer feeding GA4/UA, Google CCM, DoubleClick Floodlight, Facebook pixel, Mouseflow session replay, Wistia GTM tracking | T | 19/20 | embed-passthrough | embed | needs-business-decision | scaffolded-awaiting-owner | consent-gated-tags | A4: no tags on the new host until the owner supplies container ids and consent wiring | t-tag-manager-google-tag-manager; a-cms-app-settings-object-datalayer; dynamicSurface.thirdPartyScriptHosts |
| 17 | sentry-rum | Sentry browser SDK (browser.sentry-cdn.com) error monitoring | T | 9/20 | embed-passthrough | embed | needs-business-decision | scaffolded-awaiting-owner | consent-gated-tags | A4 (same tags decision) | t-unknown-third-party-host-browser-sentry-cdn-com |
| 18 | onesource-account-link | Links to the authenticated Alexion OneSource portal (`/strensiq/account`, `/get-started`). Plain external links, routed through #8 | X | 1/13 (link) | static-snapshot | content | self | pending | deep-link | none: the link is migrated and no auth is manufactured | x-sign-in-account-links |
| 19 | url-form-redirects | The sitemap lists trailing-slash URLs that render unstyled on the source; EDS serves slashless paths | R | 19 sitemap URLs | rebuild-native | content | self | pending | redirects | A5: emit `/path/` → `/path` redirects in the EDS redirects sheet at rollout | `_crawl-log.json#discovery.urlForm` |
| 20 | empty-section-stubs | `/getting-started-on-strensiq`, `/life-with-strensiq` (empty, unstyled stubs) and `/what-is-strensiq` (blank 4 KB shell), all linked from the top nav | CR | 3 pages | static-snapshot | content | needs-business-decision | interim | client-rendered-page (empty) | A6: never fabricate copy (triage rule 2). The interim redirects each stub to its first child (`/getting-started-on-strensiq/request-a-starter-kit`, `/life-with-strensiq/how-to-use-strensiq`, `/what-is-strensiq/how-strensiq-works`); the owner confirms or supplies content | `_crawl-log.json#visionCheck` |

Dropped as noise: `i18n-locale-variants-en-us-en-gb-en-us` (I18N). The locale strings are in the browser-help links of the cookie policy copy (support.microsoft.com/en-us …); the site is single-locale en-US. `t-unknown-third-party-host-ajax-googleapis-com`, cdn.jsdelivr.net, code.jquery.com, stackpath and cdnjs are source libraries (jQuery, Bootstrap, Font Awesome), not features; the EDS build does not load them.

## Decision batch
One message to the owner. Hands-off records each one as a named assumption and continues.
- **Backend (needs-backend):**
  - **A1 — regulated form endpoint.** Six Sitecore Experience Forms (#1–#6) post PII and health-condition data to `/formbuilder`. They are rebuilt from their live definitions with submission blocked. Name the secured production endpoint (or relay) and the CRM mapping; until then, no data leaves the page.
- **Business decisions (needs-business-decision):**
  - **A2 — events feed.** May the EDS host call the Jitterbit events API (CORS/apikey scope), or should events become an authored sheet? Interim: a static empty state.
  - **A3 — consent manager.** Is Cookie Reports kept on the new host, under which domain/policy id? Interim: off.
  - **A4 — tags.** GTM container, GA, Floodlight, Facebook, Mouseflow and Sentry ids for the new host. Interim: none.
  - **A5 — URL form.** Confirm the slashless canonical URLs plus trailing-slash redirects.
  - **A6 — empty section stubs.** Confirm the redirect to the first child for the three stub URLs, or supply content.
- **Fonts (outside the dynamics scope, recorded for the owner):**
  - **A7 — Adobe Fonts.** Allowlist the EDS hosts on the Adobe Fonts kits (`zfd3sco` carries azo-sans-web and cubano).
  - **A8 — self-hosted licences.** Confirm the licences for the self-hosted Druk, Druk Web, Azo Sans and A750-Sans files on the EDS origin.
- **Source copy defects (outside the dynamics scope; preserved in a pure replica):**
  - **A9.** hpp-star's `<title>` reads "Request a Starter Kit". The site-map's title reads "NMOSD HCP Website". The 404 page's title reads "About the Disease".

## Register (decided-out)
| feature | reason | production statement |
|---|---|---|
| — | none (hands-off assumptions never decide out; regulated forms stay blocked, not decided-out) | — |

## RECONCILE corrections (first page first, 2026-12-07)
- **#9 home-carousel → merged into #10.** On home the "Which best describes you?" cards are step 1 of the Let's Connect
  quiz; BACK/NEXT are the quiz's own step controls (no swiper fired in motion-observe at 1440 or 360). Status: built
  (prototype) — `stardust/prototypes/index.js`.
- **#10 home-quiz → target `block`** (was widget): the step cards, step-2 options and the recommendation copy are
  authored content (much of it lives in the source JS); authors fill rows. Status: built (prototype); form #2 stays
  submission-blocked.
- **#21 header-chrome (new, from Track A)** — mobile header scroll morph (down past 150 px → hidden, up → white
  "visible" state with green logo), hamburger side-nav with accordion groups, desktop sub-nav hover dropdowns | R |
  19/20 | rebuild-native | runtime (header block) | self | built (prototype) | chrome-interaction | none |
  motion-observe index.json / index-360.json.
- **#22 floating-subnav (new, from Track A)** — on <1024 a fixed white "What is HPP?" bar (+ Sign Up, jump-link
  dropdown) slides in on scroll-down while the in-page ISI header is in view; global component, same copy on home |
  R | 19/20 | rebuild-native | runtime | self | built (prototype) | chrome-interaction | none | scripts/main.js
  ISIObserver + scroll handler; motion-observe index-360.json `floating-subnav--opened`.
