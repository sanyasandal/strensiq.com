# EDS conversion log: listing cluster (template `listing`, archetype getting-started-on-strensiq-strensiq-videos)

## Blocks owned by this cluster

| block | tier | built from | notes |
|---|---|---|---|
| `video-grid` | reconstructive | gated prototype § patient-stories / injection-videos / os-videos / faqs-videos | 4 instances, 15 cards. Each row is one video: the thumbnail image, `<h3>` title, description `<p>`, and a `<p>` holding only the Wistia URL. The block reads the URL for the media id and removes it (`@ew-exempt metadata`). Layout is count-agnostic (1 / 2 from 768 / 3 from 1100), so the injection grid's 2-up is the 3-col grid with 2 items, as live. Popover: modal `<dialog>` with backdrop rgb(0 0 0 / 50%), a 16:9 iframe (1280 max), a close control, Esc, and backdrop click; the iframe is dropped on close. |
| `card-grid` | reconstructive | resources capture + live CSS (css/resources.css, styles/main.css, css/tablet.css) + computed styles | Rows: image, optional `<h3>`, copy, CTA `<p>` (plain `<a>`; the outlined card button is block CSS), and a variant cell. Block variant `two-up` = the advocacy grid. Card words `logo` / `medium` / `wide` (they combine) carry the live per-card classes (`.strensiq-perspectives` image; soft-bones / global-genes+nord copy measure). No negative gutters. The live `.row` overflows by 15 px at 1440 and 360 (resources-live.json); the build does not overflow at 1440, 768 or 360. The download arrow follows a PDF href. The right arrow is two-up only (the support grid's Facebook link has none, as live). |
| `journey-timeline` | template-slotted | resources capture + live CSS + computed styles | The live section is ONE image (the zig-zag steps are baked into the SVG). There is no step DOM, so the library's "one row per step" model would have meant inventing copy. Instead the block slots a `<h2>` plus one image. The source SVG is 337 KB with an embedded raster, so it was rasterized to `journey-from-prescription-to-treatment.png` at 2x. Below 1024 px: the "tap to zoom" badge, and a tap opens a full-screen viewer at 2x width with scroll-pan (interim port of the live PhotoSwipe). |
| `events-list` | template-slotted (interim, dynamics #14 / A2) | events capture + live css/events-page.css + computed styles | Renders the captured state: title `<h2>` (hidden below 768, as live), intro, All / In-Person / Virtual chips, and the live loader spinner over an empty list. The Jitterbit API is never called (the drive asserts 0 requests). Chips are authored `<li>`s that get role=button + aria-pressed (EW7: no `<button>` hosts authored text). |

The cluster also wrote `templates/listing/listing.css`, which holds append-only variants of the article cluster's blocks plus the section styles:
- `hero-split.strensiq-videos`: deltas over the generic hero (image set 1 at >= 1024 and 2 below; curve + shadow; offsets; 42 / 56 / 72 px headline; the live `</p> <br> <p>` gap modelled as a 22 px paragraph margin that the text box gives back).
- `page-subnav.strensiq-videos`: radius-70 white bar >= 1024, jump button -85, stickpoint +5, grid padding 30 / 20, active colour below 1024. The title paragraph carries the live, never-displayed SIGN UP link (hidden by CSS).
- `.video-grid-container` sections: heads, widths, CTA links.
- `.card-grid-container` / `.journey-timeline-container` section heads and paddings for the resources sibling (live values; still to be tuned against the sibling gate).

## Page `content/getting-started-on-strensiq/strensiq-videos.html`

Metadata:
- Title `STRENSIQ® (asfotase alfa) | STRENSIQ Videos` (composed, title-gap deviation, direction.md).
- No Description. The source has none, so the pipeline derives one from the first long paragraph.
- `template: listing`. No `theme` (default interior header).
- `nav` and `isi` left at their defaults.

Section ids come from section-metadata `id` rows: patient-stories, injection-videos, onesource-videos, strensiq-faqs. Schema: `stardust/eds-schema/getting-started-on-strensiq-strensiq-videos.json`.

| prototype section | EDS | tier |
|---|---|---|
| HeroModule internal-hero how-sq-helps | `hero-split (strensiq-videos)` | template-slotted (article block) |
| PageSubnav | `page-subnav (strensiq-videos)` | reconstructive (article block) |
| patient-stories / injection-videos / os-videos / faqs-videos | head default content + `video-grid` (+ CTA line after the first grid) | reconstructive |

## restoreAtDelivery (progress.json types.getting-started-on-strensiq-strensiq-videos)
- Sub-nav sticky `.scrolled`, scroll-spy and smooth anchors: page-subnav block. Driven: first link active, in-view active, sticky at 1440, jump lands like the prototype. At 1440 the target lands 65 px below the top, identical on the prototype, because the fixed bar leaves the flow.
- Wistia popover lightbox around fast.wistia.net/embed/iframe/<id>: video-grid. Driven at 1440 / 360: open by click and by Enter, media id in the src, Esc / backdrop / close control, iframe dropped. Plays only once the owner adds the aem.page / aem.live hosts to the Wistia account allowlist.
- 360 thumbnails cover-fit and 1440 stretched: the prototype's container query, ported.

## Deviations (recorded decisions)
- Hero headline is authored as `<h1>` (live `h3`, same look). Video titles are authored as `<h3>` (live `h4`) to keep a no-jump outline (h1 → h2 → h3).
- Hero art: 5 live sources → 2 images. The 4x/3x desktop PNGs and the tablet/mobile PNGs are the same art (mean pixel diff < 1/255). The desktop one is downscaled to 2880 px JPG q88 (7.4 MB PNG → 598 KB) and the tablet one is JPG; both are opaque. The pipeline serves at most 2000 px.
- The thumbnail alt stays the verbatim "Wistia video thumbnail". The 15 aria-labels "Play video: <title>" (an attribute, as in the prototype) are the prototype's recorded EXTRA ARIA-LABEL.
- The stray source-defect script text after the footer (prototype `.source-defect-text`: 1 line at 1440, 3 lines / 65 px at 360) is not reproduced. It sits after the footer, so it is a foundation request.
- card-grid: the live `Onesource<sup>™</sup> brochure` is authored without `<sup>` (ENCODE). The roundtrip reports MISSING HEADING "Onesource brochure" against the file:// capture; this is the same fixture artefact the article faq recorded.
- journey-timeline: the live alt "Journey_From_Prescription_to_Treatment" is kept verbatim. The step copy lives only in the image, so a text alternative is an owner decision (AI-readability).
- events-list: the 2 live h1s become 1 (the list title is authored `<h2>`). The one live paragraph with responsive `<br>`s is authored as 2 paragraphs plus one Shift+Enter break, shown >= 1024 only, as live. The hidden next-event hero card and the hidden event-card template are not authored (feed-driven, A2).
- At 1024 the C0 header `.hedright` overflows to 1193 px on the harness, identical on the prototype (live chrome). This is not a block issue.

## Gates (local, structural only)
- strensiq-videos:
  - block-roundtrip `--ew` is exit 0 per block (hero-split, page-subnav, video-grid x4) and for the whole page at 1440 and 360. EW 47/62, 0 dead, 0 duplicated, 15 exempt (the Wistia URL paragraphs).
  - Maps: hero-split=section.hpp-dtc-m-hero, page-subnav=section.pagesubnav, video-grid=section:has(.stories__grid).
  - Edit-mode simulation: drift 0, blockΔh 0.
  - qa-gate: 31 ok, and only the 2 known fails: header h=0 (C0 overlay) and the DESIGN.json 1200 cap (home's request; build cap 1160 = the prototype's module cap).
  - Box parity against the prototype at 1920 / 1440 / 1280 / 1024 / 992 / 768 / 414 / 360: every probed box Δ0.
  - Lints: delivery-lint 0/0/0; davids-model-lint 0 🔴 / 2 🟡 (D1 on the bespoke hero-split and page-subnav); localize-links --check PASS; npm run lint clean; freeze check 0.
- Sibling blocks:
  - Fixtures from the captures (stardust/.work/rollout/listing/{resources,events}-fixture.html).
  - Roundtrip against the file:// capture: journey-timeline 0 🔴, events-list 0 🔴, card-grid two-up 0 🔴, card-grid support 1 🔴 (the `<sup>™</sup>` artefact above).
  - Box parity against live strensiq.com at 1440 / 360: all 10 cards, image, title, copy and CTA boxes Δ0 after the logo aspect fix. The journey figure, title and image are Δ0. Events at 1440 / 1024 / 360: chips ±2 px, list box Δ0.
  - Drive at 1440 / 1024 / 768 / 360: card counts 6 + 4, variant classes, no variant word shown, 6 arrows, zoom only below 1024 plus Esc, chips toggle, 0 Jitterbit requests, no block overflow.
