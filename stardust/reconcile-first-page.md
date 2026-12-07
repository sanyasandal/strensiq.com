# RECONCILE — first page first (home) — 2026-12-07

Track A: https://strensiq.com/ (slug `index`, both tracks). Track B: 20 pages, 7 types, 27 module candidates.

| # | check | result |
|---|---|---|
| 1 | Page type | confirmed — `index` is type `landing`, the only landing page and its archetype (state.json `pages[0]`). |
| 2 | Blocks | corrected (prototype; code lands in C0/C-archetype) — home sections map to catalog modules: `hero-home` (#anniversary), `lets-connect-quiz` (+ `card-carousel`, merged: same widget), `sign-up-form` (quiz step 3, submission blocked), `icon-columns` (getting started — 2-up variant with outline CTA; generalise as a variant of the 3-up circle-icon columns, never a fork), `quote-band` (life with — variant `home`: no portrait ring offset). |
| 3 | Chrome | confirmed — header (desktop absolute over hero / mobile fixed with morph), ISI tray + full ISI, footer, social rail, exit interstitial all match the catalog's chrome modules; floating sub-nav added (dynamics #22) as part of the header block's mobile chrome. Nav/footer documents to be authored once in C0. |
| 4 | Dynamics | corrected — every row of `stardust/first-page/dynamic-features.md` is in `stardust/dynamic-features.md`: exit modal #8, quiz #10 (+#9 merged), form #2, ISI #7, header #21 (new), Wistia #13, tags #16/#17, CMP #15, dataLayer under #16. |
| 5 | Listings | confirmed — home carries no listing block; listings contract applies to events (#14) / videos only. |
| 6 | Scope | deferred (rollout E2) — home links `/what-is-strensiq` and `/life-with-strensiq` nav parents (empty source stubs, dynamics #20: redirect to first child) and `/sign-up.html` (header Sign Up href, served at `/sign-up`); handled by the redirects in C-final, no EDS page is invented for them. |
| 7 | Canon | confirmed with deltas recorded — tokens/breakpoints in the promoted DESIGN.json match the prototype canon (`stardust/prototypes/canon.css`): palette, 1190/1160/1050/980 caps, 768/992/1024 steps. Canon deltas that survive promotion (code, not spec): font substitution (Mulish ×2 static faces, League Gothic, FA 4.7), the inline-style legal-links rules, ISI per-position margins. |

Recorded: `state.mjs advance index --to approved --by hands-off --prototype stardust/prototypes/index-proposed.html`.
Track A ended at the Phase 4 boundary; its Phase 5 (deploy + published-origin gate) runs as the first C-archetype unit.
