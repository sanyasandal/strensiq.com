import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { launch } from '../shared/browser.mjs';
import { PROJECT_DIR } from '../shared/config.mjs';

// A sign-up form whose dropdown starts on a "Select one" placeholder, as many do.
const PAGE = `<!doctype html><html><head><title>Dropdown fixture</title></head><body><main><div>
  <form class="sign-up">
    <label for="first">First name*</label><input id="first" name="firstName" type="text">
    <label for="who">I am a*</label>
    <select id="who" name="iAmA"><option>Select one</option><option>Caregiver</option><option>Someone living with HPP</option></select>
    <label for="role">Role</label>
    <select id="role" name="role"><option></option><option value="Select one">Select one</option><option>Nurse</option></select>
    <label for="phone">Phone Number</label><input id="phone" name="phone" type="text">
  </form></div></main>
  <script type="module" src="/scripts/wtt-pilot.js"></script></body></html>`;

test('a dropdown: the placeholder is not an option, and the pilot lists the real ones to pick', async () => {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 844 } });
    await context.route('http://fixture.test/**', async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      if (pathname === '/') await route.fulfill({ contentType: 'text/html', body: PAGE });
      else if (pathname === '/scripts/wtt-config.js') {
        await route.fulfill({ contentType: 'text/javascript', body: 'export default { pilot: { handsFree: false }, profile: {} };' });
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

    const select = await page.evaluate(async () => {
      const { scan } = await import('/scripts/wtt-affordances.js');
      return scan({}).affordances.filter((a) => a.kind === 'select');
    }).then((all) => {
      assert.deepEqual(all[1].options, ['Nurse'], 'an empty option, then "Select one": both placeholders');
      return all[0];
    });
    assert.deepEqual(select.options, ['Caregiver', 'Someone living with HPP']);
    assert.equal(select.state.filled, false, '"Select one" is not a choice made');

    const panel = () => page.evaluate(() => {
      const box = document.querySelector('.wtt-pilot-option')?.parentElement;
      return {
        shown: Boolean(box && !box.hidden),
        heading: box?.querySelector('p')?.textContent || '',
        options: [...(box?.querySelectorAll('.wtt-pilot-option') || [])].map((b) => b.textContent),
        value: document.querySelector('#who').value,
        focus: document.activeElement?.id,
      };
    });

    await page.evaluate(() => window.walkTheTalk.open(true));
    // By voice there is no tap, so the native list cannot open: the dropdown opens in place.
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'userActivation', { value: { isActive: false }, configurable: true });
    });
    await page.evaluate(() => window.walkTheTalk.say('select I am a'));
    let s = await panel();
    assert.equal(s.focus, 'who');
    assert.equal(await page.evaluate(() => document.querySelector('#who').size), 3, 'opened in place as a list');
    assert.equal(s.shown, true, 'the options are listed in the panel');
    assert.match(s.heading, /I am a:/);
    assert.deepEqual(s.options, ['Caregiver', 'Someone living with HPP']);

    // Saying one of them picks it.
    await page.evaluate(() => window.walkTheTalk.say('Caregiver'));
    await page.waitForFunction(() => document.querySelector('#who').value === 'Caregiver', null, { timeout: 5000 });
    s = await panel();
    assert.equal(s.shown, false);
    assert.equal(await page.evaluate(() => document.querySelector('#who').size), 0, 'back to a dropdown once picked');

    // Picking on the page itself also clears the list in the panel.
    await page.evaluate(() => window.walkTheTalk.say('select I am a'));
    await page.selectOption('#who', 'Someone living with HPP');
    assert.equal((await panel()).shown, false);

    // Said the way speech engines write it.
    await page.evaluate(() => window.walkTheTalk.say("I'm a caregiver"));
    await page.waitForFunction(() => document.querySelector('#who').value === 'Caregiver', null, { timeout: 5000 });

    // Naming the option straight away needs no list.
    await page.evaluate(() => window.walkTheTalk.say('choose someone living with HPP'));
    assert.equal((await panel()).value, 'Someone living with HPP');

    // Clicking an option in the list works too.
    await page.evaluate(() => window.walkTheTalk.say('open I am a'));
    await page.locator('.wtt-pilot-option', { hasText: 'Caregiver' }).click();
    await page.waitForFunction(() => document.querySelector('#who').value === 'Caregiver', null, { timeout: 5000 });
    assert.equal((await panel()).shown, false);
    await context.close();
  } finally {
    await browser.close();
  }
});
