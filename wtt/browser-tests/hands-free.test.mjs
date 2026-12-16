import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { launch } from '../shared/browser.mjs';
import { PROJECT_DIR } from '../shared/config.mjs';

// Safari (WebKit) may refuse to start speech recognition without a fresh tap or key press (its
// microphone setting for the site is "Ask"). The fake recognizer does the same, unless
// window.__allow is set (the setting is "Allow"): a start without either fails with "not-allowed".
const fakeRecognition = () => {
  window.__gesture = false;
  window.__allow = false;
  window.__recs = [];
  ['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, (e) => {
    if (e.isTrusted) window.__gesture = true;
  }, true));
  class FakeSR {
    constructor() { this.live = false; window.__recs.push(this); }

    fire(type, props = {}) { this[`on${type}`]?.({ type, ...props }); }

    start() {
      if (this.live) throw new DOMException('already started', 'InvalidStateError');
      const allowed = window.__gesture || window.__allow;
      window.__gesture = false;
      setTimeout(() => {
        if (allowed) { this.live = true; this.fire('start'); } else {
          this.fire('error', { error: 'not-allowed' });
          this.fire('end');
        }
      }, 10);
    }

    stop() { this.abort(); }

    abort() {
      if (!this.live) return;
      this.live = false;
      setTimeout(() => this.fire('end'), 0);
    }

    silence() { this.live = false; this.fire('end'); }

    say(text) {
      const res = [{ transcript: text }];
      res.isFinal = true;
      this.fire('result', { resultIndex: 0, results: [res] });
    }
  }
  window.SpeechRecognition = FakeSR;
};

const state = (page) => page.evaluate(() => ({
  pressed: document.querySelector('.wtt-pilot-handsfree')?.getAttribute('aria-pressed'),
  stored: sessionStorage.getItem('wtt-hands-free'),
  live: window.__recs.filter((r) => r.live).length,
  waiting: document.querySelector('.wtt-pilot').classList.contains('is-hands-free-paused'),
  status: document.querySelector('.wtt-pilot [role="status"], .wtt-pilot [aria-live]')?.textContent || '',
}));

// What a phrase made the pilot do: the request it put in the box ('' = ignored).
const said = (page, text) => page.evaluate((t) => {
  const input = document.querySelector('.wtt-pilot input');
  input.value = '';
  window.__recs.find((r) => r.live).say(t);
  return input.value;
}, text);

test('hands-free: only the wake phrase acts, and it keeps listening without a tap', async () => {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 844 } });
    await context.addInitScript(fakeRecognition);
    await context.route('http://fixture.test/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      if (pathname === '/' || pathname === '/next') {
        await route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><html><head><title>Hands-free fixture</title></head>
            <body><main><div><h1>Coffee</h1><p>Plain text to tap.</p></div></main>
            <script type="module" src="/scripts/wtt-pilot.js"></script></body></html>`,
        });
      } else if (pathname === '/scripts/wtt-config.js') {
        await route.fulfill({
          contentType: 'text/javascript',
          body: 'export default { pilot: { fillText: false, handsFree: true, wakeWords: ["hey site"] }, profile: {} };',
        });
      } else if (/^\/scripts\/wtt-[a-z]+\.js$/.test(pathname) || pathname === '/styles/wtt.css') {
        await route.fulfill({
          contentType: pathname.endsWith('.css') ? 'text/css' : 'text/javascript',
          body: await readFile(path.join(PROJECT_DIR, pathname.slice(1)), 'utf8'),
        });
      } else await route.abort();
    });
    const page = await context.newPage();
    await page.goto('http://fixture.test/');
    await page.waitForFunction(() => window.walkTheTalk);
    await page.evaluate(() => window.walkTheTalk.open(true));
    const toggle = page.locator('.wtt-pilot button', { hasText: 'Hands-free' });
    await toggle.click();
    await page.waitForFunction(() => window.__recs.some((r) => r.live));

    // 1. Only what starts with the wake phrase acts ("hey site" or "ok site").
    assert.equal(await said(page, 'scroll down'), '', 'a command without the wake phrase is ignored');
    assert.equal(await said(page, 'the weather is nice today'), '');
    assert.equal(await said(page, 'hey site, scroll down'), 'scroll down');
    await page.waitForTimeout(300);
    assert.equal(await said(page, 'go to the top'), '', 'no wake-free follow-up after a command');
    assert.equal(await said(page, 'OK site go to the top'), 'go to the top');
    await page.waitForTimeout(300);
    // "hey site" on its own, then the request as the next phrase.
    assert.equal(await said(page, 'hey site'), '');
    assert.match((await state(page)).status, /listening/i);
    assert.equal(await said(page, 'scroll down'), 'scroll down');
    await page.waitForTimeout(300);

    // 2. The watchdog is Chrome-only: a continuous session is not aborted after speech starts.
    await page.evaluate(() => window.__recs.find((r) => r.live).fire('speechstart'));
    await page.waitForTimeout(7500);
    assert.equal((await state(page)).live, 1, 'continuous recognition is not aborted 7 s after speech starts');

    // 3. Silence ends the session and the browser refuses the restart: hands-free stays on, asks
    //    for nothing, and comes back by itself once the browser allows it.
    await page.evaluate(() => window.__recs.find((r) => r.live).silence());
    await page.waitForTimeout(600);
    let s = await state(page);
    assert.equal(s.pressed, 'true', 'hands-free stays on after a refused restart');
    assert.equal(s.stored, '1');
    assert.equal(s.waiting, true);
    assert.doesNotMatch(s.status, /tap/i, 'nobody is asked to tap');
    await page.evaluate(() => { window.__allow = true; });
    await page.waitForFunction(() => window.__recs.some((r) => r.live), null, { timeout: 5000 });
    s = await state(page);
    assert.equal(s.waiting, false);
    assert.equal(s.live, 1);
    assert.equal(await said(page, 'hey site scroll down'), 'scroll down', 'the retried recognizer hears the wake phrase');

    // 4. A tap or key press, when it happens anyway, restarts it at once.
    await page.evaluate(() => { window.__allow = false; window.__recs.find((r) => r.live).silence(); });
    await page.waitForTimeout(400);
    await page.locator('main p').click();
    await page.waitForFunction(() => window.__recs.some((r) => r.live), null, { timeout: 500 });

    // 5. A command opened another page: hands-free stays on there too and retries.
    await page.goto('http://fixture.test/next');
    await page.waitForFunction(() => window.walkTheTalk);
    await page.waitForTimeout(400);
    s = await state(page);
    assert.equal(s.pressed, 'true', 'hands-free stays on after a page change');
    assert.doesNotMatch(s.status, /tap/i);
    await page.evaluate(() => { window.__allow = true; });
    await page.waitForFunction(() => window.__recs.some((r) => r.live), null, { timeout: 5000 });

    await page.evaluate(() => window.walkTheTalk.open(true)); // a retry does not pop the panel open
    // 6. The Hands-free button turns it off; a start the visitor asked for that is refused means
    //    the mic really is blocked.
    await toggle.click();
    s = await state(page);
    assert.equal(s.pressed, 'false');
    assert.equal(s.live, 0);
    await page.evaluate(() => { window.SpeechRecognition.prototype.start = function start() { setTimeout(() => { this.fire('error', { error: 'not-allowed' }); this.fire('end'); }, 10); }; });
    await toggle.click();
    await page.waitForTimeout(300);
    s = await state(page);
    assert.equal(s.pressed, 'false');
    assert.equal(s.stored, null);
    assert.match(s.status, /blocked/i);
    await context.close();
  } finally {
    await browser.close();
  }
});
