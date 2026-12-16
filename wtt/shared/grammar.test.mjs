// The pilot's local grammar (scripts/wtt-grammar.js): plain commands that need no model call.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand, nameScore, splitClauses } from '../../scripts/wtt-grammar.js';

const page = {
  affordances: [
    { id: 'h|menu|gs', unit: 'header', kind: 'menu', name: 'GETTING STARTED', visible: true },
    { id: 'h|link|kit', unit: 'header', kind: 'link', name: 'Request a starter kit', href: '/kit', visible: false, via: 'h|menu|gs' },
    { id: 'm|link|kit', unit: 'header', kind: 'link', name: 'Request a starter kit', href: '/kit', visible: false },
    { id: 's1|dialog|mac', unit: 's1-b0', kind: 'dialog', name: 'MEDICAL ALERT CARD', visible: true },
    { id: 's2|toggle|isi', unit: 's2-b0', kind: 'toggle', name: 'Expand Important Safety Information', visible: true },
    { id: 's3|scroller|c', unit: 's3-b0', kind: 'scroller', name: 'Featured', visible: true, inView: true },
    { id: 's4|submit|send', unit: 's4-b0', kind: 'submit', name: 'Send request', visible: true, visitorOnly: true },
    { id: 's4|checkbox|agree', unit: 's4-b0', kind: 'checkbox', name: 'I agree to the terms', visible: true, visitorOnly: true },
  ],
};
const steps = (t) => parseCommand(t, page)?.steps?.map((s) => `${s.do}${s.target ? `:${s.target}` : ''}${s.to ? `:${s.to}` : ''}`);

test('stop, scroll, back, close: no model call', () => {
  assert.deepEqual(parseCommand('Stop!', page), { stop: true });
  assert.deepEqual(parseCommand('never mind', page), { stop: true });
  assert.deepEqual(steps('scroll down please'), ['scroll:down']);
  assert.deepEqual(steps('go to the top'), ['scroll:top']);
  assert.deepEqual(steps('take me to the bottom of the page'), ['scroll:bottom']);
  assert.deepEqual(steps('go back'), ['back']);
  assert.deepEqual(steps('close it'), ['close']);
  assert.deepEqual(steps('next'), ['drag:s3|scroller|c']);
});

test('named controls on this page', () => {
  assert.deepEqual(steps('show me the medical alert card'), ['expand:s1|dialog|mac']);
  assert.deepEqual(steps('open the important safety information'), ['expand:s2|toggle|isi']);
  assert.deepEqual(steps('collapse the important safety information'), ['collapse:s2|toggle|isi']);
  assert.deepEqual(steps('show me the getting started menu'), ['hover:h|menu|gs']);
  assert.deepEqual(steps('go to request a starter kit'), ['reveal:h|menu|gs', 'highlight:h|link|kit', 'navigate:h|link|kit']);
});

test('submit and consent only when asked by name (asked: true); vague requests go to the model', () => {
  assert.deepEqual(steps('click send request'), ['click:s4|submit|send']);
  assert.equal(parseCommand('click send request', page).steps[0].asked, true);
  assert.deepEqual(steps('check i agree to the terms'), ['check:s4|checkbox|agree']);
  assert.deepEqual(steps('accept the terms'), ['check:s4|checkbox|agree']);
  assert.deepEqual(steps('submit the form'), ['click:s4|submit|send']);
  assert.deepEqual(steps('send it'), ['click:s4|submit|send']);
  assert.equal(parseCommand('how do I get a starter kit for my son?', page), null);
  assert.equal(parseCommand('open something', page), null);
  assert.ok(nameScore('medical alert card', 'MEDICAL ALERT CARD') === 1);
});

test('every way of saying "close" closes what is open, locally', () => {
  ['close', 'Close dialog.', 'close the popup', 'close pop up', 'Close dialogue', 'clothes dialog',
    'dismiss it', 'hide this card', 'close this window', 'close the video', 'go away', 'please close it now']
    .forEach((t) => assert.deepEqual(steps(t), ['close'], t));
  // a named control still wins over the generic close
  assert.deepEqual(steps('close the important safety information'), ['collapse:s2|toggle|isi']);
});

test('"press X": the button wins over a link with the same words; "open X": the menu over its link', () => {
  const p = {
    affordances: [
      { id: 'f|submit|kit', kind: 'submit', name: 'Request a starter kit', visible: true, visitorOnly: true },
      { id: 'ft|link|kit', kind: 'link', name: 'Request a starter kit', href: '/kit', visible: true },
      { id: 'h|menu|gs', kind: 'menu', name: 'Getting started', visible: true },
      { id: 'h|link|gs', kind: 'link', name: 'Getting started', href: '/getting-started', visible: true },
    ],
  };
  assert.deepEqual(parseCommand('press request a starter kit', p).steps, [{ do: 'click', target: 'f|submit|kit', asked: true }]);
  assert.deepEqual(parseCommand('open getting started', p).steps, [{ do: 'hover', target: 'h|menu|gs' }]);
  assert.equal(parseCommand('go to getting started', p).steps.at(-1).do, 'navigate');
});

test('a name ending in "now" is not cut short; a hidden menu is revealed first', () => {
  const p = {
    affordances: [
      { id: 's|submit|enroll', kind: 'submit', name: 'ENROLL NOW', visible: true, visitorOnly: true },
      { id: 'h|toggle|menu', kind: 'toggle', name: 'Menu', visible: true },
      { id: 'h|menu|what', kind: 'menu', name: 'What is it?', visible: false, via: 'h|toggle|menu' },
    ],
  };
  assert.deepEqual(parseCommand('press ENROLL NOW', p).steps, [{ do: 'click', target: 's|submit|enroll', asked: true }]);
  assert.deepEqual(parseCommand('scroll down now', p).steps, [{ do: 'scroll', to: 'down' }]);
  assert.deepEqual(parseCommand('open what is it', p).steps, [{ do: 'reveal', target: 'h|toggle|menu' }, { do: 'hover', target: 'h|menu|what' }]);
});

test('several commands at once: split only where a new command starts', () => {
  assert.deepEqual(splitClauses('open the menu and go to videos, then play the first one'), ['open the menu', 'go to videos', 'play the first one']);
  assert.deepEqual(splitClauses('check terms and conditions and submit'), ['check terms and conditions', 'submit']);
  assert.deepEqual(splitClauses('open skull and brain'), ['open skull and brain']);
  assert.deepEqual(splitClauses('add the blue mug to cart; go to cart and then checkout'), ['add the blue mug to cart', 'go to cart', 'checkout']);
  assert.deepEqual(splitClauses('I am a caregiver and I want to connect'), ['I am a caregiver and I want to connect']);
  assert.deepEqual(splitClauses('scroll down, after that close it'), ['scroll down', 'close it']);
});

test('shopping: add an item to the cart, go to the cart, checkout', () => {
  const shop = {
    affordances: [
      { id: 'h|link|cart', unit: 'header', kind: 'link', name: 'Cart (0)', href: '/cart', visible: true },
      { id: 'p|submit|add', kind: 'submit', name: 'Add to cart', item: 'Blue ceramic mug', visible: true, inView: true, visitorOnly: true },
      { id: 'p|submit|add|2', kind: 'submit', name: 'Add to cart', item: 'Red travel mug', visible: true, inView: false, visitorOnly: true },
      { id: 'p|button|checkout', kind: 'button', name: 'Proceed to checkout', visible: true },
    ],
  };
  const st = (t) => parseCommand(t, shop)?.steps?.map((x) => `${x.do}:${x.target}${x.asked ? '!' : ''}`);
  assert.deepEqual(st('add the blue mug to cart'), ['click:p|submit|add!']);
  assert.deepEqual(st('add red travel mug to my basket'), ['click:p|submit|add|2!']);
  assert.deepEqual(st('add it to the cart'), ['click:p|submit|add!']); // the one in view
  assert.equal(st('add the green mug to cart'), undefined); // no such item: the service tries
  assert.deepEqual(st('go to cart'), ['highlight:h|link|cart', 'navigate:h|link|cart']);
  assert.deepEqual(st('view my bag'), ['highlight:h|link|cart', 'navigate:h|link|cart']);
  assert.deepEqual(st('proceed to checkout'), ['click:p|button|checkout!']);
  assert.deepEqual(st('checkout'), ['click:p|button|checkout!']);
});

test('choose an option pill or a select option; a product on a listing opens first, then adds', () => {
  const p = {
    affordances: [
      { id: 'p|radio|size', kind: 'radio', name: 'Size', options: ['12oz', '2lb', '5lb'], visible: true },
      { id: 'p|radio|2lb', kind: 'radio', name: '2lb', groupedIn: 'p|radio|size', visible: true },
      { id: 'p|select|freq', kind: 'select', name: 'Delivery frequency', options: ['Every week', 'Every 2 weeks'], visible: true },
      { id: 'l|link|tote', kind: 'link', name: 'Illustration Tote Bag $25', href: '/products/tote', visible: true },
    ],
  };
  assert.deepEqual(parseCommand('choose 2lb', p).steps, [{ do: 'choose', target: 'p|radio|2lb', option: '2lb' }]);
  assert.deepEqual(parseCommand('select every 2 weeks', p).steps, [{ do: 'choose', target: 'p|select|freq', option: 'Every 2 weeks' }]);
  const tote = parseCommand('add the illustration tote bag to cart', p);
  assert.equal(tote.steps.at(-1).do, 'navigate');
  assert.equal(tote.then, 'add it to cart');
});

test('typing into fields in the browser: the exact words, no model', () => {
  const p = {
    affordances: [
      { id: 'f|field|first', kind: 'field', name: 'First name*', visible: true },
      { id: 'f|field|last', kind: 'field', name: 'Last name*', visible: true },
      { id: 'f|field|email', kind: 'field', name: 'Email*', visible: true },
      { id: 'f|field|zip', kind: 'field', name: 'ZIP code*', visible: true },
    ],
  };
  const fills = (t) => parseCommand(t, p)?.steps?.map((x) => `${x.target.split('|')[2]}=${x.value}`);
  assert.deepEqual(fills('type John in first name'), ['first=John']);
  assert.deepEqual(fills('please fill first name John and last name Smith'), ['first=John', 'last=Smith']);
  assert.deepEqual(fills('set ZIP to 10001'), ['zip=10001']);
  assert.deepEqual(fills('enter Jane.Doe@Example.com in the email field'), ['email=Jane.Doe@Example.com']);
  assert.deepEqual(fills('my email is jane@example.com'), ['email=jane@example.com']);
  assert.equal(parseCommand('my name is Jane Doe', p), null, 'a full name is for the service (first + last)');
  assert.equal(parseCommand('fill the form', p), null);
  assert.equal(parseCommand('put it in my cart', p), null);
  assert.deepEqual(splitClauses('type John in first name and then submit'), ['type John in first name', 'submit']);
});

test('a dropdown named then answered: "I am a caregiver"', () => {
  const p = {
    affordances: [
      { id: 'f|select|i-am-a', kind: 'select', name: 'I am a*', options: ['Caregiver', 'Someone living with HPP'], visible: true },
      { id: 'f|field|phone', kind: 'field', name: 'Phone Number', visible: true },
    ],
  };
  assert.deepEqual(parseCommand('I am a caregiver', p)?.steps, [{ do: 'choose', target: 'f|select|i-am-a', option: 'Caregiver' }]);
  assert.equal(parseCommand('I am a someone living with HPP.', p)?.steps[0].option, 'Someone living with HPP');
  assert.equal(parseCommand('I am a doctor', p), null, 'not an option: left to the service');
  ["I'm a caregiver", 'I am caregiver', 'im a Caregiver.', 'caregiver'].forEach((t) => {
    assert.equal(parseCommand(t, p)?.steps[0].option, 'Caregiver', t);
  });
  assert.equal(parseCommand('someone living with h p p', p)?.steps[0].option, 'Someone living with HPP');
  const linked = { affordances: [...p.affordances, { id: 'n|link|caregiver', kind: 'link', name: 'Caregiver', href: '/c', visible: true }] };
  assert.notEqual(parseCommand('caregiver', linked)?.steps?.[0]?.do, 'choose', 'a bare name shared with a link is not an answer');
});
