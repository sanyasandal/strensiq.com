// Compile-time probe: perform each opener on a rendered page and record what it reveals.
// "Show me the medical alert card" can then map to the hotspot that opens it, even though the
// card text is hidden until clicked. Also lists elements that look interactive (pointer
// cursor, click handlers by convention) but that the scanner does not know: candidates for
// the site profile.

const PROBE_KINDS = new Set(['toggle', 'dialog', 'tab', 'option', 'menu', 'button']);

async function visibleSet(page) {
  return new Set(await page.evaluate(() => window.__wtt.visibleText()));
}

async function pageState(page, id = null) {
  return page.evaluate((target) => ({
    self: (() => {
      const el = target && window.__wtt.resolve(target);
      return el ? ['aria-pressed', 'aria-selected', 'aria-checked', 'aria-expanded', 'class'].map((k) => el.getAttribute(k)).join('|') : '';
    })(),
    url: window.location.href,
    expanded: [...document.querySelectorAll('[aria-expanded="true"]')].length,
    dialogs: [...document.querySelectorAll('dialog[open], [role=dialog], [aria-modal=true]')].filter((d) => d.getBoundingClientRect().height > 0).length,
    locked: getComputedStyle(document.documentElement).overflow === 'hidden' || getComputedStyle(document.body).overflow === 'hidden',
  }), id);
}

async function undo(page, a, baseline) {
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(150);
  let s = await pageState(page);
  if (s.expanded > baseline.expanded || s.dialogs > baseline.dialogs) {
    await page.evaluate((id) => {
      const el = window.__wtt.resolve(id);
      if (el?.getAttribute('aria-expanded') === 'true') el.click();
      const dlg = [...document.querySelectorAll('dialog[open], [role=dialog], [aria-modal=true]')].find((d) => d.getBoundingClientRect().height > 0);
      const close = dlg?.querySelector('[aria-label*="close" i], .close, [data-dismiss], button');
      if (close) close.click();
      if (dlg?.close) dlg.close();
    }, a.id).catch(() => {});
    await page.waitForTimeout(250);
    s = await pageState(page);
  }
  if (a.kind === 'menu') await page.mouse.move(2, 2);
  return s.expanded <= baseline.expanded && s.dialogs <= baseline.dialogs && !(!baseline.locked && s.locked);
}

/**
 * Probe one page. Mutates the affordances: sets `probed` and `reveals`.
 * @returns {Promise<{ probed: number, ok: number, noEffect: number, reloads: number }>}
 */
export async function probePage(page, scanResult, { profile, reopen, maxProbes = 60 }) {
  const stats = {
    probed: 0, ok: 0, noEffect: 0, reloads: 0,
  };
  const targets = scanResult.affordances.filter((a) => PROBE_KINDS.has(a.kind) && a.visible && !a.visitorOnly && !a.state?.disabled
    && !(a.kind === 'button' && a.form)
    && !(a.kind === 'toggle' && a.unit === 'header' && /menu/i.test(a.name))).slice(0, maxProbes);
  let p = page;
  for (const a of targets) {
    stats.probed += 1;
    try {
      /* eslint-disable no-await-in-loop */
      const baseline = await pageState(p, a.id);
      const before = await visibleSet(p);
      if (a.kind === 'menu') {
        const box = await p.evaluate((id) => {
          const el = window.__wtt.resolve(id);
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          return { x: r.left + Math.min(r.width / 2, 40), y: r.top + r.height / 2 };
        }, a.id);
        await p.mouse.move(box.x, box.y);
      } else {
        await p.evaluate((id) => { const el = window.__wtt.resolve(id); el.scrollIntoView({ block: 'center' }); el.click(); }, a.id);
      }
      await p.waitForTimeout(500);
      const after = await pageState(p, a.id);
      if (after.url !== baseline.url) {
        a.probed = 'ok';
        a.effect = a.effect || 'navigates';
        stats.ok += 1;
        p = await reopen(p);
        stats.reloads += 1;
        continue; // eslint-disable-line no-continue
      }
      const now = await visibleSet(p);
      const fresh = [...now].filter((t) => !before.has(t) && t.length > 1);
      // An option/card that only changes its own state (aria-pressed, .selected) worked too.
      const changed = fresh.length || after.expanded !== baseline.expanded || after.dialogs !== baseline.dialogs || after.self !== baseline.self;
      if (changed) {
        a.probed = 'ok';
        stats.ok += 1;
        if (fresh.length) a.reveals = fresh.join(' ').replace(/\s+/g, ' ').slice(0, 500);
      } else {
        a.probed = 'no-effect';
        stats.noEffect += 1;
      }
      const clean = a.kind === 'option' || after.self !== baseline.self ? false : await undo(p, a, baseline);
      if (!clean) { p = await reopen(p); stats.reloads += 1; }
      /* eslint-enable no-await-in-loop */
    } catch (e) {
      a.probed = 'error';
      p = await reopen(p); // eslint-disable-line no-await-in-loop
      stats.reloads += 1;
    }
  }
  scanResult.affordances.filter((a) => !a.probed).forEach((a) => {
    if (PROBE_KINDS.has(a.kind)) a.probed = 'skipped';
  });
  return { stats, page: p };
}

/** Elements that look clickable but are not affordances: review them for the site profile. */
export async function unknownInteractive(page) {
  return page.evaluate(() => {
    const known = new Set();
    const scan = window.__wtt.lastScanResult();
    scan.affordances.forEach((a) => { const el = window.__wtt.resolve(a.id); if (el) known.add(el); });
    const out = [];
    document.querySelectorAll('main *, header *').forEach((el) => {
      if (known.has(el) || [...known].some((k) => k.contains(el) || el.contains(k))) return;
      if (el.tagName === 'LABEL' && (el.control ? known.has(el.control) : el.querySelector('input'))) return;
      const cs = getComputedStyle(el);
      if (cs.cursor !== 'pointer' || el.getBoundingClientRect().width < 4) return;
      if (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer') return;
      const block = el.closest('.block')?.dataset.blockName || (el.closest('header') ? 'header' : 'default');
      const cls = [...el.classList].slice(0, 2).map((c) => `.${c}`).join('');
      out.push({ block, selector: `${el.tagName.toLowerCase()}${cls}`, text: (el.textContent || '').trim().slice(0, 60) });
    });
    return out.slice(0, 50);
  });
}
