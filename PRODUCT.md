<!-- stardust:provenance
  writtenBy: stardust:extract
  writtenAt: 2026-12-07T10:30:00Z
  readArtifacts:
    - stardust/current/pages/*.json
    - stardust/current/_brand-extraction.json
    - stardust/current/_crawl-log.json
    - stardust/current/_dynamics.json
  synthesizedInputs: []
  stardustVersion: 0.10.0
-->
# Product

<!-- impeccable:product-schema 1 -->

## Platform

web. The site runs on Sitecore XP (IIS/.NET), jQuery and Bootstrap 4.5, with Sitecore Experience Forms. It is moving to AEM Edge Delivery Services, design unchanged (replica flow).

## Users

_provenance: inferred. Basis: the "I am a" selector offers *Caregiver* and *Someone living with HPP*, and the copy addresses "you" and "your child".

- People living with perinatal/infantile- or juvenile-onset hypophosphatasia (HPP) who are prescribed, or considering, STRENSIQ.
- Their caregivers, usually parents of infants and children.
- A secondary audience of healthcare professionals, who are routed away to the HCP site (`strensiq-hcp.com`, the "Visit HCP Site" link).

## Product Purpose

This is the official US patient website for STRENSIQ® (asfotase alfa), Alexion Pharmaceuticals' enzyme replacement therapy and the "first and only prescription medicine used to treat people with perinatal/infantile- and juvenile-onset hypophosphatasia". The site:
- explains the disease (what-is-hpp) and how the drug works and helps (what-is-strensiq/*);
- moves people toward starting treatment (starter kit, resources, videos, peer connects);
- supports adherence (how to use, tips, FAQs);
- captures sign-ups and events registrations.

## Positioning

The site presents the brand as a long-standing partner: "11 Years of supporting patients with HPP" (the home anniversary hero). It leads with courage and real patient stories ("REAL PATIENT STORIES. REAL SUPPORT.", "STARTING STRENSIQ WITH COURAGE"). Alexion OneSource™ personalised patient support is promoted on at least 5 pages.

## Capabilities and Constraints

- **Regulated content.** A boxed-warning Important Safety Information (ISI) appears on every page, both as a fixed bottom tray and in full in-flow. The utility bar links to the Prescribing Information, Patient Prescribing Information and Instructions for Use PDFs. Fair balance must survive the migration unchanged.
- **Leaving-site interstitial** on outbound links ("You are leaving Strensiq.com"), with internal-HCP and third-party variants.
- **Six PII forms.** Sign-up, home "Let's connect", starter-kit request, peer connects, HPP STAR and resources support all post to Sitecore `/formbuilder`. They carry health-status disclosure and an 18+ confirmation, so they are regulated: rebuilt, with submission blocked until the owner names an endpoint (`stardust/dynamic-features.md` A1).
- **Events** are fed by a third-party Jitterbit API (empty at capture).
- **Video** is Wistia: 9 pages, 15 videos on the videos page.
- **Martech:** GTM, GA, Floodlight, Facebook, Mouseflow, Sentry and the Cookie Reports CMP. All are scaffolded off on the new host until the owner opts in.
- **Source defects preserved by the pure replica (decisions A5, A6, A9):**
  - The sitemap lists trailing-slash URLs that render unstyled.
  - Three top-nav section URLs are empty or blank.
  - Some `<title>`s are wrong: hpp-star, site-map and 404.

## Brand Commitments

- **Register:** `brand`. A marketing / patient-education site, not a tool.
- **Observed personality:** warm, encouraging, community-led ("Here for you", "Paying it forward", "Live with confidence"). Clinically careful in the data sections (study tables, the 6-minute walk test). Bold, poster-like display type: Druk condensed all-caps in lime on deep teal.
- **Observed anti-references:** no stock-clinical blue/white minimalism, no rounded "app" buttons (every button is square), no dark mode, no gradients beyond the header scrim.

## Evidence on Hand

- `stardust/current/pages/<slug>.json` and `.html`: 20 live Playwright captures at slashless URLs. Each JSON carries `slots`; the screenshots are in `assets/screenshots/`.
- `stardust/current/_computed-styles.json`: style census at 1440 and 360.
- `stardust/current/_brand-extraction.json`: palette, type, motifs, system components and voice.
- `stardust/current/_crawl-log.json`: discovery, `urlForm` finding, `visionCheck[]` and the dynamic surface.
- `stardust/current/_dynamics.json`, `stardust/dynamic-features.md` and `stardust/dynamic-features-plan.md`.
- `stardust/current/assets/`:
  - `logo.svg` (white) and `logo-green.svg`;
  - `favicon.ico`;
  - `fonts/`: self-hosted Druk, Druk Web, Azo Sans, A750-Sans and Inter;
  - `media/`: 174 images plus `_manifest.json`.

## Product Principles

_provenance: inferred. Basis: the content structure and the regulatory furniture.

1. Safety information is never more than one glance away.
2. Lead with people living with HPP (named patients and caregivers), then the science.
3. Every page ends in a next step (starter kit, support, sign-up).

## Accessibility & Inclusion

Observed:
- 15 `prefers-reduced-motion` queries.
- Alt text on the logos.
- Body copy at 18/30 px.

Risks to preserve or fix only through the register:
- Three pages overflow horizontally at 1440 px (resources, how-to-use, what-is-hpp).
