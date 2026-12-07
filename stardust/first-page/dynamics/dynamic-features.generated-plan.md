<!-- stardust provenance: skill=stardust:dynamics · phase=plan draft · 2026-12-07T10:03:55.623Z · input stardust/first-page/current/_dynamics.json (1 pages, 8 findings) · target probe https://main--strensiq.com--sanyasandal.aem.page -->
# Dynamic features — draft inventory (curate into `stardust/dynamic-features.md`)

One row per detected finding. Merge duplicates, drop noise, keep every axis honest. Columns: disposition = what we do · target = the delivery form (widget where no authored rows remain) · reproducibility = what it needs · status = where it stands (reference/triage.md).

| # | id | class | feature | pages | disposition | target | reproducibility | status | pattern | decision needed | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | a-cms-app-settings-object-datalayer | A | CMS / app settings object dataLayer | 1/1 | static-snapshot | content | self | pending | read-settings | — (keys name endpoints, ids, vendors) |  |
| 2 | f-form-fxb-eaf88b2e-cc60-47d8-b019-825ea4f9f85f-6ee0f5d9-723 | F | form "fxb_eaf88b2e-cc60-47d8-b019-825ea4f9f85f_6ee0f5d9-7238-4609-878f-b049b1eb9f79" → origin /formbuilder (8 fields, tokens: __RequestVerificationToken) | 1/1 | rebuild-native | block | needs-backend | pending | forms | production endpoint; interim capture ships now |  |
| 3 | i18n-locale-variants-en-us-en-gb-en-us | I18N | locale variants en-us,en-gb,en-US | 1/1 | rebuild-native | runtime | needs-business-decision | pending | locale-tree | scope of the locale trees |  |
| 4 | m-modal-trigger-ignore-popup-target-outside-dom-at-capture | M | modal trigger ignore-popup → target outside DOM at capture | 1/1 (reach 11/1) | rebuild-native | runtime | self | pending | modal-loader | none |  |
| 5 | t-tag-manager-google-tag-manager | T | tag manager: Google Tag Manager | 1/1 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 6 | t-unknown-third-party-host-policy-cookiereports-com | T | unknown third-party host policy.cookiereports.com | 1/1 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 7 | t-unknown-third-party-host-browser-sentry-cdn-com | T | unknown third-party host browser.sentry-cdn.com | 1/1 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 8 | v-video-hosted-player | V | video: hosted player | 1/1 | embed-passthrough | content | self | pending | media-as-url | none (player ids are public) |  |

## Triage

- **Ships autonomously (reproducibility `self`):** 3 row(s) — read-settings, modal-loader, media-as-url.
- **One owner decision batch:** 5 row(s) — production endpoint; interim capture ships now · scope of the locale trees · which tags run on the new host; property ids.
- **Already delivered by the capture pipeline:** 0 row(s) — no work.
- **Host-bound on the target:** 0 of 0 probed API paths — the off-origin data work.

## Phases

- **tags** — 3
- **detect** — 1
- **forms** — 1
- **locale wave** — 1
- **interactive** — 1
- **media** — 1
