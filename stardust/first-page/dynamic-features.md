# Dynamic features — strensiq.com (Track A: home page)

Draft: `stardust/first-page/dynamics/dynamic-features.generated-plan.md` (dynamics-plan.mjs over
`stardust/first-page/current/_dynamics.json`), curated here; rows 1–5 were found by reading the source
JS/HTML (the detector saw the exit modal only as "target outside DOM at capture").
Target host: main--strensiq.com--sanyasandal.aem.page. Hands-off: every non-self row ships its interim tier.

## Listings contract
none — the home page carries no listing blocks.

## Features
| # | id | feature | class | reach | disposition | target | reproducibility | status | pattern | decision / owner | evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | m-exit-link-modal | "You are leaving Strensiq.com" interstitial on every `a[href*="https://"]:not([href$=".pdf"]):not(.ignore-popup)`; `.external-social-link` → third-party copy, others → HCP/internal copy; Continue opens the target, "Stay on Strensiq.com" closes | M | site-wide (header HCP link, side rail, footer social, ISI links) | rebuild-native | runtime | self | planned | modal-loader | none | scripts/main.js @775616; raw HTML `#cookieModal` (copy verbatim in `stardust/.work/home-raw.html`) |
| 2 | c-lets-connect-quiz | "Let's Connect" 3-step selector: step 1 audience cards (3) → step 2 interest checkboxes (per audience, 2–4) → step 3 recommendations + quote; BACK/NEXT + 2-dot pagination | C | home | client-only | block (authored cards, options, results) | self | planned | stepper | none | `.hpp-dtc-lets-connect` (scripts/main.js, 116 refs) |
| 3 | f-peer-connects-form | Sitecore Experience Forms form inside quiz step 3 (8 fields: names, email, select, text, 2 consent checkboxes; anti-forgery token) → origin `/formbuilder` | F | home (+ sign-up / starter-kit pages, Track B) | rebuild-native | block | needs-business-decision | interim | regulated-pii | **mandatory**: secured endpoint + consent/PHI handling for health-related contact data. Interim: UI rebuilt, submission blocked (no endpoint wired) | `_dynamics.json` row f-form-fxb-… |
| 4 | r-isi-sticky-tray | ISI tray fixed to the viewport bottom (50px bar + 162px scroll), +/− expand toggle, hidden once the in-page ISI enters the viewport | R | site-wide | rebuild-native | runtime | self | planned | chrome-interaction | none | `.isi-sticky` (core.bundle.min.js, 19 refs) |
| 5 | r-header-nav | desktop sub-nav hover dropdowns; mobile hamburger side-nav with accordion groups; fixed mobile header | R | site-wide | rebuild-native | runtime (header block) | self | planned | chrome-interaction | none | `.hasSubNav .subnav`, `.mobile-header__sidenav` |
| 6 | v-video-hosted-player | Wistia popover video `nbtg3apoiz` (hero "Hear about the journey forward…") | V | home | embed-passthrough | content (player URL) | self | planned | media-as-url | none (player ids are public) | `wistia_async_nbtg3apoiz popover=true` |
| 7 | t-tags | Google Tag Manager GTM-KDSJKZV (+ GA4 G-FB5QMV6DGC, DoubleClick DC-15140623), Meta pixels ×3, Mouseflow, Sentry | T | site-wide | embed-passthrough | embed | needs-business-decision | interim | consent-gated-tags | which tags run on the new host; property ids. Interim: no tags on the EDS host | detector rows t-tag-manager-…, t-unknown-…-sentry |
| 8 | t-cmp-cookiereports | Cookie Reports CMP (policy.cookiereports.com panel 42ea041a) + "Cookie Policy" footer link | T | site-wide | embed-passthrough | embed | needs-business-decision | interim | consent-gated-tags | CMP on the new host. Interim: no CMP (no tags ship); footer link kept verbatim | detector row t-unknown-…-cookiereports |
| 9 | a-datalayer | `dataLayer` settings object | A | site-wide | static-snapshot | content | self | interim | read-settings | reason: feeds only the tags of row 7; unfreeze when row 7 is decided | detector row a-cms-app-settings-object-datalayer |

Curated out (noise): `i18n-locale-variants-en-us-en-gb-en-us` — the three URLs are browser-help links inside the
CMP's cookie panel, not a locale tree.

## Decision batch (one message to the owner; hands-off records each as a named assumption)
- **Forms (row 3)** — the Peer Connects / sign-up form collects health-related contact data: provide the secured
  submission endpoint (or forms service) and confirm the consent copy. Assumption: UI rebuilt, submission blocked.
- **Tags & consent (rows 7–9)** — which tags and which CMP run on the new host, with property ids. Assumption: none
  ship on the EDS host until decided.

## Register (decided-out)
| feature | reason | production statement |
|---|---|---|
| — | — | — |
