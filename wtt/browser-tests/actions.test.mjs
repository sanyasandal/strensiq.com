// Browser tests (Playwright): every action kind on a fixture page with the widgets a generic
// EDS site may have (accordion, tabs, carousel, slider, hover menu, dialog, form).
//   npm run test:browser
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, wttSource } from '../shared/browser.mjs';

const FIXTURE = `<!doctype html><html lang="en"><head><title>Fixture | Widgets</title>
<style>
  header nav li ul { display: none; } header nav li:hover ul, header nav li:focus-within ul { display: block; }
  .carousel .track { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; width: 300px; }
  .carousel .slide { flex: 0 0 300px; height: 80px; scroll-snap-align: start; }
  main > div { min-height: 500px; }
  [role=tabpanel][hidden] { display: none; }
</style></head><body>
<header><nav><ul><li><a href="/products">Products</a><ul><li><a href="/products/espresso">Espresso machines</a></li></ul></li></ul></nav></header>
<main>
  <div><div class="accordion block" data-block-name="accordion">
    <details><summary>Shipping times</summary><p>Orders ship within two business days.</p></details>
    <details><summary>Returns</summary><p>Return anything within 30 days.</p></details>
  </div></div>
  <div><div class="tabs block" data-block-name="tabs">
    <div role="tablist"><button role="tab" id="t1" aria-selected="true" aria-controls="p1">Beans</button><button role="tab" id="t2" aria-selected="false" aria-controls="p2">Grinders</button></div>
    <div role="tabpanel" id="p1" aria-labelledby="t1"><h3>Our beans</h3><p>Single origin.</p></div>
    <div role="tabpanel" id="p2" aria-labelledby="t2" hidden><h3>Our grinders</h3><p>Burr grinders only.</p></div>
  </div></div>
  <div><div class="carousel block" data-block-name="carousel"><h2>Featured</h2>
    <div class="track"><div class="slide">One</div><div class="slide">Two</div><div class="slide">Three</div></div>
    <label for="strength">Strength</label><input id="strength" type="range" min="0" max="10" value="5">
  </div></div>
  <div><div class="cards block" data-block-name="cards">
    <h2>Gift card</h2><button aria-haspopup="dialog" id="open-gift">Gift card details</button>
    <dialog id="gift" aria-label="Gift card"><p>Any amount from 10 to 500.</p><button aria-label="Close">x</button></dialog>
  </div></div>
  <div><div class="hotspots block" data-block-name="hotspots"><h2>Inside the box</h2>
    <a href="#" id="spot">Travel pouch</a><button id="dead">Does nothing</button>
    <div class="spot-card"><span class="close" role="button" tabindex="0" aria-label="Close"></span><p>A pouch for travel.</p></div>
  </div></div>
  <div><div class="form block" data-block-name="form"><h2>Contact us</h2>
    <form aria-label="Contact">
      <label for="fn">First name</label><input id="fn" name="firstName" required>
      <label for="em">Email</label><input id="em" name="email" type="email" required>
      <label for="topic">Topic</label><select id="topic"><option value="">Choose</option><option value="o">Orders</option><option value="r">Returns</option></select>
      <fieldset><legend>Contact me by</legend><label><input type="radio" name="by" value="e"> Email</label><label><input type="radio" name="by" value="p"> Phone</label></fieldset>
      <label><input type="checkbox" name="consent" required> I agree to the privacy terms</label>
      <button type="submit">Send request</button>
    </form>
  </div></div>
  <div><div class="products block" data-block-name="products"><h2>Shop</h2>
    <ul>
      <li class="product-card"><h3>Blue ceramic mug</h3><form class="add"><button type="submit">Add to cart</button></form></li>
      <li class="product-card"><h3>Red travel mug</h3><form class="add"><button type="submit">Add to cart</button></form></li>
    </ul>
    <p>Cart: <span id="count">0</span> items</p>
    <button id="pay">Place order</button>
  </div></div>
</main><footer></footer>
<style>.hotspots{position:relative}.spot-card{display:none;position:absolute;left:20px;top:20px;padding:20px;background:#fff;border:1px solid}.spot-card.active{display:block}.spot-card .close{display:inline-block;width:24px;height:24px}</style>
<script>
  document.getElementById('open-gift').addEventListener('click', () => document.getElementById('gift').showModal());
  document.querySelector('#gift [aria-label=Close]').addEventListener('click', () => document.getElementById('gift').close());
  document.getElementById('spot').addEventListener('click', (e) => { e.preventDefault(); document.querySelector('.spot-card').classList.add('active'); });
  document.querySelector('.spot-card .close').addEventListener('click', () => document.querySelector('.spot-card').classList.remove('active'));
  document.querySelectorAll('[role=tab]').forEach((t) => t.addEventListener('click', () => {
    document.querySelectorAll('[role=tab]').forEach((x) => { x.setAttribute('aria-selected', String(x === t)); document.getElementById(x.getAttribute('aria-controls')).hidden = x !== t; });
  }));
  window.cart = []; window.paid = 0;
  document.querySelectorAll('form.add').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault(); window.cart.push(f.closest('li').querySelector('h3').textContent);
    document.getElementById('count').textContent = String(window.cart.length);
  }));
  document.getElementById('pay').addEventListener('click', () => { window.paid += 1; });
  window.submitted = 0; document.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); window.submitted += 1; });
</script></body></html>`;

let browser;
let page;
before(async () => {
  browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' });
  await ctx.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html', body: FIXTURE }));
  page = await ctx.newPage();
  await page.goto('http://fixture.test/');
  await page.evaluate(await wttSource());
});
after(async () => { await browser?.close(); });

const scan = () => page.evaluate(() => window.__wtt.scan({}));
const run = (steps) => page.evaluate((s) => window.__wtt.createExecutor({ profile: {}, showCursor: true }).run(s, { interruptible: false }), steps);
const id = async (kind, name) => (await scan()).affordances.find((a) => a.kind === kind && a.name.startsWith(name))?.id;

test('scanner finds every widget kind, with visitor-only controls marked', async () => {
  const s = await scan();
  const kinds = new Set(s.affordances.map((a) => a.kind));
  ['menu', 'toggle', 'tab', 'scroller', 'slider', 'dialog', 'field', 'select', 'radio', 'checkbox', 'submit'].forEach((k) => assert.ok(kinds.has(k), `has ${k}`));
  assert.ok(s.affordances.find((a) => a.kind === 'submit').visitorOnly);
  assert.ok(s.affordances.find((a) => a.kind === 'checkbox').visitorOnly, 'privacy consent box');
  const hidden = s.affordances.find((a) => a.name === 'Espresso machines');
  assert.equal(hidden.via, s.affordances.find((a) => a.kind === 'menu').id, 'hidden menu link is reached by hovering its menu');
  const grinders = s.passages.find((p) => p.heading === 'Our grinders');
  assert.equal(grinders.via, s.affordances.find((a) => a.name === 'Grinders').id, 'a passage in a hidden tab panel is reached through its tab');
  assert.equal(s.forms[0].fields.length, 5);
});

test('expand and collapse an accordion item; highlight its passage', async () => {
  const t = await id('toggle', 'Returns');
  await run([{ do: 'expand', target: t }]);
  assert.equal(await page.evaluate(() => document.querySelectorAll('details')[1].open), true);
  await run([{ do: 'collapse', target: t }]);
  assert.equal(await page.evaluate(() => document.querySelectorAll('details')[1].open), false);
});

test('reveal through a tab, then highlight', async () => {
  const s = await scan();
  const p = s.passages.find((x) => x.heading === 'Our grinders');
  const r = await run([{ do: 'reveal', target: p.via }, { do: 'highlight', target: p.id }]);
  assert.equal(r.status, 'done');
  assert.equal(await page.evaluate(() => document.getElementById('p2').hidden), false);
  assert.equal(await page.evaluate(() => CSS.highlights.get('wtt') ? [...CSS.highlights.get('wtt')][0].toString().includes('Our grinders') : false), true);
});

test('hover a menu (focus-within) so its link shows', async () => {
  await run([{ do: 'hover', target: await id('menu', 'Products') }]);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('header nav li ul')).display), 'block');
});

test('drag a carousel and a slider', async () => {
  await run([{ do: 'drag', target: await id('scroller', ''), direction: 'next' }]);
  assert.ok(await page.evaluate(() => document.querySelector('.track').scrollLeft) > 100);
  await run([{ do: 'drag', target: await id('slider', 'Strength'), direction: 'next' }]);
  assert.equal(await page.evaluate(() => document.getElementById('strength').value), '6');
  await run([{ do: 'set', target: await id('slider', 'Strength'), value: 2 }]);
  assert.equal(await page.evaluate(() => document.getElementById('strength').value), '2');
});

test('open a dialog and close it ("close it")', async () => {
  await run([{ do: 'expand', target: await id('dialog', 'Gift card') }]);
  assert.equal(await page.evaluate(() => document.getElementById('gift').open), true);
  await run([{ do: 'close' }]);
  assert.equal(await page.evaluate(() => document.getElementById('gift').open), false);
});

test('"close it" closes a modal the visitor opened themselves, and the pilot moves into it', async () => {
  await page.click('#open-gift');
  assert.equal(await page.evaluate(() => document.getElementById('gift').open), true);
  const r = await run([{ do: 'close' }]);
  assert.equal(r.status, 'done');
  assert.equal(await page.evaluate(() => document.getElementById('gift').open), false);
});

test('"close it" closes a custom card (no dialog role) through its close control', async () => {
  await page.click('#spot');
  assert.equal(await page.evaluate(() => document.querySelector('.spot-card').classList.contains('active')), true);
  await run([{ do: 'close' }]);
  assert.equal(await page.evaluate(() => document.querySelector('.spot-card').classList.contains('active')), false);
  const again = await run([{ do: 'close' }]);
  assert.equal(again.status, 'failed', 'nothing open: say so instead of "Done"');
});

test('a press with no visible effect is reported, not called done', async () => {
  const r = await run([{ do: 'click', target: await id('button', 'Does nothing') }]);
  assert.equal(r.status, 'failed');
  assert.equal(r.noEffect, true);
});

test('fill, choose and radio; consent and submit stay the visitor\'s unless they ask', async () => {
  const s = await scan();
  const f = (n) => s.affordances.find((a) => a.name.startsWith(n)).id;
  const r = await run([
    { do: 'fill', target: f('First name'), value: 'Ana' },
    { do: 'fill', target: f('Email'), value: 'ana@example.com' },
    { do: 'choose', target: f('Topic'), option: 'Returns' },
    { do: 'choose', target: f('Contact me by'), option: 'Phone' },
    { do: 'check', target: f('I agree') },
    { do: 'click', target: f('Send request') },
  ]);
  const v = await page.evaluate(() => ({
    fn: document.getElementById('fn').value, em: document.getElementById('em').value, topic: document.getElementById('topic').value, by: document.querySelector('input[name=by]:checked')?.value, consent: document.querySelector('input[name=consent]').checked, submitted: window.submitted,
  }));
  assert.deepEqual(v, {
    fn: 'Ana', em: 'ana@example.com', topic: 'r', by: 'p', consent: false, submitted: 0,
  });
  assert.equal(r.status, 'your-turn', 'the send button is the visitor\'s turn');
});

test('asked by name: tick the terms and send; an empty required field stops the send', async () => {
  const s = await scan();
  const f = (n) => s.affordances.find((a) => a.name.startsWith(n)).id;
  await page.evaluate(() => { document.getElementById('em').value = ''; });
  const blocked = await run([{ do: 'check', target: f('I agree'), asked: true }, { do: 'click', target: f('Send request'), asked: true }]);
  assert.equal(blocked.status, 'your-turn');
  assert.deepEqual(await page.evaluate(() => ({ consent: document.querySelector('input[name=consent]').checked, submitted: window.submitted, focus: document.activeElement.id })), { consent: true, submitted: 0, focus: 'em' });
  await page.fill('#em', 'ana@example.com');
  const sent = await run([{ do: 'click', target: f('Send request'), asked: true }]);
  assert.equal(sent.status, 'done');
  assert.equal(await page.evaluate(() => window.submitted), 1);
});

test('add to cart by name (the right card); paying asks "yes?" first', async () => {
  const added = await page.evaluate(async () => {
    const { parseCommand, scan: sc, createExecutor } = window.__wtt;
    const plan = parseCommand('add the red travel mug to my cart', sc({}));
    const r = await createExecutor({ profile: {} }).run(plan.steps, { interruptible: false });
    return { status: r.status, cart: window.cart.slice() };
  });
  assert.deepEqual(added, { status: 'done', cart: ['Red travel mug'] });
  const pay = await id('button', 'Place order');
  const tryPay = (yes) => page.evaluate(async ({ t, y }) => {
    let asked = '';
    const ex = window.__wtt.createExecutor({ profile: {}, ui: { confirm: async (q) => { asked = q; return y; } } });
    const r = await ex.run([{ do: 'click', target: t, asked: true }], { interruptible: false });
    return { status: r.status, asked, paid: window.paid };
  }, { t: pay, y: yes });
  const no = await tryPay(false);
  assert.equal(no.paid, 0);
  assert.match(no.asked, /Place order/);
  assert.equal((await tryPay(true)).paid, 1);
  // not asked by name (a plan the pilot inferred): the visitor's turn, nothing pressed
  const inferred = await run([{ do: 'click', target: pay }]);
  assert.equal(inferred.status, 'your-turn');
  assert.equal(await page.evaluate(() => window.paid), 1);
});

test('the panel: several commands in one sentence run one after another', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' });
  const dir = new URL('../../scripts/', import.meta.url);
  const css = new URL('../../styles/wtt.css', import.meta.url);
  const { readFile } = await import('node:fs/promises');
  await ctx.route('http://fixture.test/**', async (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/scripts/wtt-config.js') return r.fulfill({ contentType: 'text/javascript', body: 'export default { pilot: { handsFree: false }, profile: {} };' });
    if (u.pathname.startsWith('/scripts/')) return r.fulfill({ contentType: 'text/javascript', body: await readFile(new URL(u.pathname.slice(9), dir), 'utf8') });
    if (u.pathname === '/styles/wtt.css') return r.fulfill({ contentType: 'text/css', body: await readFile(css, 'utf8') });
    return r.fulfill({ contentType: 'text/html', body: FIXTURE.replace('</body>', '<script type="module" src="/scripts/wtt-pilot.js"></script></body>') });
  });
  const p3 = await ctx.newPage();
  await p3.goto('http://fixture.test/');
  await p3.waitForFunction(() => window.walkTheTalk);
  const r = await p3.evaluate(() => window.walkTheTalk.say('open shipping times and then show grinders, then add the blue mug to cart'));
  assert.equal(r.status, 'done');
  assert.equal(r.clauses, 3);
  const state = await p3.evaluate(() => ({
    shipping: document.querySelector('details').open,
    tab: document.getElementById('t2').getAttribute('aria-selected'),
    cart: window.cart,
    status: document.querySelector('.wtt-pilot-status').textContent,
  }));
  assert.deepEqual(state, {
    shipping: true, tab: 'true', cart: ['Blue ceramic mug'], status: 'Done: 3 steps.',
  });
  // a typed "yes" answers "are you sure?"
  const paying = p3.evaluate(() => window.walkTheTalk.say('press place order'));
  await p3.waitForSelector('.wtt-pilot-options:not([hidden])', { state: 'attached' });
  await p3.evaluate(() => window.walkTheTalk.say('yes'));
  await paying;
  assert.equal(await p3.evaluate(() => window.paid), 1);
  await ctx.close();
});

test('the visitor stops a plan: a real key press interrupts it', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, reducedMotion: 'no-preference' });
  await ctx.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html', body: FIXTURE }));
  const p2 = await ctx.newPage();
  await p2.goto('http://fixture.test/');
  await p2.evaluate(await wttSource());
  const fid = await p2.evaluate(() => window.__wtt.scan({}).affordances.find((a) => a.name.startsWith('First name')).id);
  const pending = p2.evaluate((t) => window.__wtt.createExecutor({ profile: {} }).run([{ do: 'fill', target: t, value: 'A very long name that takes a while to type' }]), fid);
  await p2.waitForFunction(() => document.getElementById('fn').value.length >= 3);
  await p2.keyboard.press('Escape');
  const r = await pending;
  assert.equal(r.status, 'stopped');
  const typed = await p2.evaluate(() => document.getElementById('fn').value);
  assert.ok(typed.length > 0 && typed.length < 44, `stopped part-way (${typed.length} chars)`);
  await ctx.close();
});
