<!-- stardust provenance: skill=stardust:dynamics · phase=plan draft · 2026-12-07T10:16:44.681Z · input stardust/current/_dynamics.json (13 pages, 22 findings) · target probe https://main--strensiq.com--sanyasandal.aem.page -->
# Dynamic features — draft inventory (curate into `stardust/dynamic-features.md`)

One row per detected finding. Merge duplicates, drop noise, keep every axis honest. Columns: disposition = what we do · target = the delivery form (widget where no authored rows remain) · reproducibility = what it needs · status = where it stands (reference/triage.md).

| # | id | class | feature | pages | disposition | target | reproducibility | status | pattern | decision needed | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | a-cms-app-settings-object-datalayer | A | CMS / app settings object dataLayer | 13/13 | static-snapshot | content | self | pending | read-settings | — (keys name endpoints, ids, vendors) |  |
| 2 | a-unknown-third-party-host-snowcompan400821-jitterbit-net | A | unknown third-party host snowcompan400821.jitterbit.net | 1/13 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 3 | cr-client-rendered-slot-pagesubnavlinks-js-accordion-accordi | CR | client-rendered slot pagesubnavlinks js-accordion accordion | 7/13 | static-snapshot | content | self | pending | settled-dom-snapshot | inspect the consumer |  |
| 4 | cr-client-rendered-slot-js-accordion-panel-accordion-panel | CR | client-rendered slot js-accordion__panel accordion__panel | 6/13 | static-snapshot | content | self | pending | settled-dom-snapshot | inspect the consumer |  |
| 5 | cr-client-rendered-slot-container-col-lg-5-col-md-12 | CR | client-rendered slot container col-lg-5 col-md-12 | 1/13 | static-snapshot | content | self | pending | settled-dom-snapshot | inspect the consumer |  |
| 6 | cr-client-rendered-slot-skeletonarea | CR | client-rendered slot skeletonarea | 1/13 | static-snapshot | content | self | pending | settled-dom-snapshot | inspect the consumer |  |
| 7 | cr-client-rendered-slot-skeletonmodal | CR | client-rendered slot skeletonmodal | 1/13 | static-snapshot | content | self | pending | settled-dom-snapshot | inspect the consumer |  |
| 8 | f-form-fxb-eaf88b2e-cc60-47d8-b019-825ea4f9f85f-6ee0f5d9-723 | F | form "fxb_eaf88b2e-cc60-47d8-b019-825ea4f9f85f_6ee0f5d9-7238-4609-878f-b049b1eb9f79" → origin /formbuilder (8 fields, tokens: __RequestVerificationToken) | 1/13 | rebuild-native | block | needs-backend | pending | forms | production endpoint; interim capture ships now |  |
| 9 | f-form-fxb-87670f45-2100-45a2-9a02-d80a71abdbeb-5feb6290-b5f | F | form "fxb_87670f45-2100-45a2-9a02-d80a71abdbeb_5feb6290-b5f6-4576-94ff-fcf73ed1d794" → origin /formbuilder (6 fields, tokens: __RequestVerificationToken) | 1/13 | rebuild-native | block | needs-backend | pending | forms | production endpoint; interim capture ships now |  |
| 10 | f-form-fxb-9b9a8bbf-340c-416b-b35f-37bd76d5916c-33d08398-b4a | F | form "fxb_9b9a8bbf-340c-416b-b35f-37bd76d5916c_33d08398-b4a5-44e9-a0c7-47c63cc7ee14" → origin /formbuilder (8 fields, tokens: __RequestVerificationToken) | 1/13 | rebuild-native | block | needs-backend | pending | forms | production endpoint; interim capture ships now |  |
| 11 | f-form-fxb-25ad3feb-4bc7-49b5-9966-680490d9f0e4-1de38225-501 | F | form "fxb_25ad3feb-4bc7-49b5-9966-680490d9f0e4_1de38225-5017-457e-8963-29fa25ab0acd" → origin /formbuilder (8 fields, tokens: __RequestVerificationToken) | 1/13 | rebuild-native | block | needs-backend | pending | forms | production endpoint; interim capture ships now |  |
| 12 | f-form-fxb-72e5d6f7-616a-48c6-bc31-ae80d79ef7b1-395e006b-651 | F | form "fxb_72e5d6f7-616a-48c6-bc31-ae80d79ef7b1_395e006b-6515-4622-b8e7-d7ed2cde2bf7" → origin /formbuilder (8 fields, tokens: __RequestVerificationToken) | 1/13 | rebuild-native | block | needs-backend | pending | forms | production endpoint; interim capture ships now |  |
| 13 | f-form-fxb-a4a9c80b-b8c8-44ed-87be-48de29800577-9929674c-f43 | F | form "fxb_a4a9c80b-b8c8-44ed-87be-48de29800577_9929674c-f43d-42a4-953d-f740a33b04a2" → origin /formbuilder (6 fields, tokens: __RequestVerificationToken) | 1/13 | rebuild-native | block | needs-backend | pending | forms | production endpoint; interim capture ships now |  |
| 14 | i18n-locale-variants-en-us-en-gb-en-us | I18N | locale variants en-us,en-gb,en-US | 13/13 | rebuild-native | runtime | needs-business-decision | pending | locale-tree | scope of the locale trees |  |
| 15 | m-modal-trigger-ignore-popup-target-outside-dom-at-capture | M | modal trigger ignore-popup → target outside DOM at capture | 13/13 (reach 195/20) | rebuild-native | runtime | self | pending | modal-loader | none |  |
| 16 | m-modal-trigger-data-jd-modal-trigger-target-outside-dom-at- | M | modal trigger data-jd-modal-trigger → target outside DOM at capture | 1/13 (reach 1/20) | rebuild-native | runtime | self | pending | modal-loader | none |  |
| 17 | t-tag-manager-google-tag-manager | T | tag manager: Google Tag Manager | 13/13 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 18 | t-unknown-third-party-host-policy-cookiereports-com | T | unknown third-party host policy.cookiereports.com | 13/13 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 19 | t-unknown-third-party-host-ajax-googleapis-com | T | unknown third-party host ajax.googleapis.com | 11/13 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 20 | t-unknown-third-party-host-browser-sentry-cdn-com | T | unknown third-party host browser.sentry-cdn.com | 6/13 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 21 | v-video-hosted-player | V | video: hosted player | 8/13 | embed-passthrough | content | self | pending | media-as-url | none (player ids are public) |  |
| 22 | x-sign-in-account-links | X | sign-in / account links | 1/13 | decided-out | — | needs-backend | pending | decided-out | auth / commerce on the new host? |  |

## Triage

- **Ships autonomously (reproducibility `self`):** 9 row(s) — read-settings, settled-dom-snapshot, modal-loader, media-as-url.
- **One owner decision batch:** 12 row(s) — inspect the XHR, add a vendor row · production endpoint; interim capture ships now · scope of the locale trees · which tags run on the new host; property ids.
- **Already delivered by the capture pipeline:** 0 row(s) — no work.
- **Host-bound on the target:** 0 of 0 probed API paths — the off-origin data work.

## Phases

- **forms** — 6
- **capture** — 5
- **tags** — 4
- **detect** — 2
- **interactive** — 2
- **locale wave** — 1
- **media** — 1
- **register** — 1
