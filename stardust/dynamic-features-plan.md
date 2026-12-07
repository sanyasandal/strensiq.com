<!-- stardust:provenance writtenBy=stardust:dynamics writtenAt=2026-12-07T10:22:00Z readArtifacts=stardust/dynamic-features.md,stardust/dynamics/dynamic-features.generated-plan.json synthesizedInputs=[] handsOff=true -->
# Dynamic features — plan (strensiq.com → main--strensiq.com--sanyasandal.aem.page)

Static first (triage rule 7): every page ships as working static content before any phase wires behaviour. Row numbers refer to `stardust/dynamic-features.md § Features`. Reconcile against `stardust/migrated/` (`dynamics-plan.mjs --migrated`) before scheduling any phase; none exists yet.

## Phase D1 — chrome runtime (self; ships with the first page)
- **Deliverables:**
  - #7 ISI tray: the `scripts/` runtime for the fixed bottom bar with +/- expand that hides when the in-flow `#ISI` enters the viewport. The ISI copy is authored once, as a fragment, not per page.
  - #8 exit interstitial: one modal loader keyed on outbound `https://` links without an opt-out class. Internal-HCP and external variants, Continue / Stay buttons, PDFs exempt.
- **Authoring contract:**
  - The ISI text lives in `/fragments/isi`.
  - Interstitial copy lives in `/fragments/leaving-site` and `/fragments/leaving-site-hcp`.
  - Authors mark exempt links with the same opt-out the source used (`ignore-popup` → an authored allowlist of hosts: alexion.com, alexiononesource.com, hppregistry.com, social).
- **Verify:**
  - The ISI bar is visible at the first viewport on every page and expands and collapses.
  - Clicking an outbound link opens the modal and Continue opens the target. Verified with `dynamics-check` modal checks.
- **Effort:** S.

## Phase D2 — in-page interactions (self)
- **Deliverables:**
  - #9 home carousel (block).
  - #10 "Let's connect" quiz (widget; client-only step logic, no network).
  - #11 sub-nav jump links / mobile accordion (block behaviour over authored rows).
  - #12 skeleton hotspot modals (block; modal copy authored as rows).
- **Authoring contract:**
  - The modules from `stardust/current/DESIGN.json#extensions.modules`: `card-carousel`, `lets-connect-quiz`, `page-subnav`, `skeleton-hotspots`.
- **Verify:**
  - Interaction parity per module. No content is fabricated; every string comes from `pages/<slug>.html`.
- **Effort:** M.

## Phase D3 — media (self)
- **Deliverables:**
  - #13 Wistia players, authored as player URLs and decorated into the Wistia embed (passthrough). They keep the thumbnail, the blue play button and popover behaviour.
- **Verify:**
  - Each `fast.wistia.com/embed/medias/<id>.json` id from the capture resolves on the target page.
- **Effort:** S.

## Phase D4 — forms (regulated; scaffolded-awaiting-owner)
- **Deliverables:**
  - #1–#6 rebuilt as one `form` block, definition-driven from the live controls:
    - labels, required marks and validation copy from live;
    - the *I am a* select with its placeholder;
    - the opt-in and 18+ checkboxes with their full legal text;
    - a honeypot in place of `__RequestVerificationToken`;
    - empty submission refused.
  - **Submission is blocked.** Submit shows "This form is not connected yet — nothing was sent". There is no sheet intake, no generic handler, and no local storage of entries.
- **Owner decision A1:**
  - The secured endpoint and its field mapping. After that, configure `Action` per form and verify the flow end to end on a staging CRM.
- **Effort:** M (UI) + owner-gated wiring.

## Phase D5 — events (interim)
- **Deliverables:**
  - #14: the /events hero plus a static "upcoming events" empty state, as captured (the list was empty at capture), linking to the source registration flow.
- **Owner decision A2:**
  - Either Jitterbit feed access from the EDS host (then `data-fed` client fetch), or an authored events sheet (`data-fed` from the code bus).
- **Effort:** S interim; M if wired.

## Phase D6 — martech (opt-in only)
- **Deliverables:**
  - #15–#17, scaffolded off (`--martech` only when the owner asks).
  - The "Your Privacy Choices" footer link stays as a link.
- **Owner decisions A3/A4:**
  - The CMP domain and the tag container and property ids.
- **Effort:** S once ids are known.

## Phase D7 — URL hygiene (self, at rollout)
- **Deliverables:**
  - #19: trailing-slash → slashless redirects for all 19 sitemap URLs.
  - #20: redirects for the three empty stubs to their first child (assumption A6).
  - `/sign-up.html` → `/sign-up` (linked from the source home).
- **Verify:**
  - The rollout link audit shows no 404 on any source URL form.
- **Effort:** S.

## Gate status
All 20 feature rows carry a disposition, so the replica Phase 2 gate passes. Open owner decisions are A1–A9 (hands-off assumptions recorded). Hard blockers: none; no interim tier captures regulated data.
