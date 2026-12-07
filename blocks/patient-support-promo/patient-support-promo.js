/**
 * patient-support-promo — "HPP PATIENT SUPPORT": OneSource enrolment copy + CTA + the
 * OneSource / STRENSIQ logo pair on the left, a case manager's speech-bubble quote on the
 * right, the case manager's photo anchored bottom-left (live hpp-dtc-m-hpp-patient-support).
 * Template-slotted (prototype what-is-hpp .hpp-dtc-m-hpp-patient-support).
 *
 * Authored rows (one flat node list, in this order):
 *   - the photo (<picture>/<img> in its own paragraph) — anything image-only BEFORE the heading
 *   - <h2> (HPP PATIENT SUPPORT)
 *   - the body <p> (a tel: link inside stays a plain link)
 *   - the CTA <p><strong><a></a></strong></p> (primary = the live outline .cta)
 *   - the logos: image-only paragraphs after the heading (first = OneSource, second = STRENSIQ)
 *   - the quote: text paragraphs after the CTA / logos; the last one is the attribution
 *     ("–Deana,<br>ONESOURCE CASE MANAGER") when there are two or more
 * Between 768 and 991 px the live page shows the logo pair under the quote instead — that copy
 * is a presentational clone (instrumentation stripped, alt="", aria-hidden — EW4, #100).
 */

function wrap(className, ...nodes) {
  const w = document.createElement('div');
  w.className = className;
  w.append(...nodes);
  return w;
}

function collectNodes(block) {
  const out = [];
  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    let kids = [...cell.children];
    if (kids.length === 1 && kids[0].tagName === 'P' && kids[0].querySelector('picture, img')
      && kids[0].children.length > 1) {
      kids = [...kids[0].children];
    }
    if (kids.length) {
      out.push(...kids);
    } else if (cell.textContent.trim()) {
      // HARNESS-ONLY fallback (EW5): move the text nodes into a <p>, never copy them
      const p = document.createElement('p');
      p.append(...cell.childNodes);
      out.push(p);
    }
  });
  return out;
}

function stripInstrumentation(el) {
  el.querySelectorAll('[data-prose-index], [data-image-index]').forEach((n) => {
    n.removeAttribute('data-prose-index');
    n.removeAttribute('data-image-index');
  });
  el.removeAttribute('data-prose-index');
  return el;
}

const mediaOf = (el) => (el.matches('picture, img') ? el : el.querySelector('picture, img'));
const isHeading = (el) => /^H[1-6]$/.test(el.tagName);
const isCta = (el) => {
  const a = el.querySelector('a');
  if (!a) return false;
  if (a.classList.contains('button')) return true;
  return !!el.querySelector(':scope > strong > a, :scope > em > a')
    && el.textContent.trim() === a.textContent.trim();
};

function logoRow(pictures, className) {
  const row = wrap(`logos ${className}`);
  pictures.forEach((pic, i) => {
    if (i) row.append(wrap('division'));
    row.append(wrap(`logo logo-${i + 1}`, pic));
  });
  return row;
}

export default function decorate(block) {
  if (block.querySelector(':scope > .ps-content')) return; // EW9

  const photos = [];
  const body = [];
  const actions = [];
  const logos = [];
  const quote = [];
  let heading = null;

  collectNodes(block).forEach((el) => {
    const media = mediaOf(el);
    const imageOnly = media && !el.textContent.trim();
    if (!heading && isHeading(el)) {
      heading = el;
    } else if (!heading) {
      if (imageOnly) photos.push(media.closest('picture') || media);
      else body.push(el);
    } else if (imageOnly) {
      logos.push(media.closest('picture') || media);
    } else if (isCta(el)) {
      actions.push(el);
    } else if (actions.length || logos.length) {
      quote.push(el);
    } else {
      body.push(el);
    }
  });

  const text = wrap('ps-col-text');
  if (heading) text.append(wrap('ps-title', heading));
  if (body.length) text.append(wrap('ps-body', ...body));
  if (actions.length) text.append(wrap('ps-actions', ...actions));
  let altLogos = null;
  if (logos.length) {
    const main = logoRow(logos, 'logos-main');
    text.append(main);
    altLogos = stripInstrumentation(main.cloneNode(true));
    altLogos.className = 'logos logos-alt';
    altLogos.setAttribute('aria-hidden', 'true');
    altLogos.querySelectorAll('img').forEach((img) => {
      img.alt = '';
    });
  }

  const quoteCol = wrap('ps-col-quote');
  if (quote.length) {
    const manager = quote.length > 1 ? quote.pop() : null;
    const box = wrap('quote-box', wrap('quote-text', ...quote));
    if (manager) box.append(wrap('manager', manager));
    box.append(wrap('arrow arrow-down'));
    quoteCol.append(wrap('quote-container', wrap('quote-box-shadow', wrap('arrow arrow-down')), box));
  }
  if (altLogos) quoteCol.append(altLogos);

  const row = wrap('ps-row');
  if (photos.length) row.append(wrap('ps-img-container', ...photos));
  row.append(wrap('ps-content-container', text, quoteCol));
  block.replaceChildren(wrap('ps-content', row));
}
