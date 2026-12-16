// Request validation for POST /wtt/act. Anything unexpected is rejected.
// Pure ESM, runs on every host. No profile, cookie or identity is ever accepted.

const ALLOWED_KEYS = new Set(['utterance', 'page', 'device', 'visible', 'filled', 'fillText', 'packVersion']);
const PATH = /^\/[A-Za-z0-9._~\-/%]{0,300}$/;
const ID = /^[A-Za-z0-9|~:._\- ]{1,200}$/;

const clean = (s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();

export function validateRequest(body, { maxInputChars = 300 } = {}) {
  const fail = (error) => ({ ok: false, error });
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('body must be a JSON object');
  const extra = Object.keys(body).filter((k) => !ALLOWED_KEYS.has(k));
  if (extra.length) return fail(`unknown fields: ${extra.join(', ')}`);
  if (typeof body.utterance !== 'string') return fail('utterance required');
  const utterance = clean(body.utterance);
  if (!utterance) return fail('utterance required');
  if (utterance.length > maxInputChars) return fail(`utterance longer than ${maxInputChars} characters`);
  if (typeof body.page !== 'string' || !PATH.test(body.page)) return fail('invalid page');
  const device = body.device ?? 'desktop';
  if (!['desktop', 'mobile'].includes(device)) return fail('invalid device');
  const list = (v, name) => {
    if (v === undefined) return [];
    if (!Array.isArray(v) || v.length > 400 || v.some((x) => typeof x !== 'string' || !ID.test(x))) throw new Error(`invalid ${name}`);
    return v;
  };
  let visible;
  let filled;
  try {
    visible = list(body.visible, 'visible');
    filled = list(body.filled, 'filled');
  } catch (e) { return fail(e.message); }
  if (body.packVersion !== undefined && (typeof body.packVersion !== 'string' || !/^sha256:[0-9a-f]{64}$/.test(body.packVersion))) return fail('invalid packVersion');
  return {
    ok: true,
    value: {
      utterance,
      page: body.page.length > 1 ? body.page.replace(/\/+$/, '') : '/',
      device,
      visible: new Set(visible),
      filled: new Set(filled),
      fillText: body.fillText !== false,
      packVersion: body.packVersion,
    },
  };
}
