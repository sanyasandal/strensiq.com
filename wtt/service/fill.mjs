// Form filling from what the visitor said (tier 2: the only place free text is produced).
//
// Rule: every value must appear in the visitor's own words. Deterministic extractors handle
// the common fields (email, phone, ZIP/postal code, names said as "my name is …"); an
// optional LLM (compile LLM endpoint, WTT_LLM_*) handles other text fields, and its
// answers are dropped unless they are found in the utterance. Values are never logged or
// cached. Consent/age/terms boxes and submit are never touched (visitorOnly).

import { UNTRUSTED_PREAMBLE } from '../compiler/llm.mjs';

const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/** What a field holds, from its type, autocomplete, name and label. */
export function fieldSemantic(a) {
  const f = a.field || {};
  const hay = `${f.autocomplete} ${f.name} ${a.name}`.toLowerCase();
  if (f.type === 'email' || /e-?mail/.test(hay)) return 'email';
  if (f.type === 'tel' || /phone|mobile|tel\b/.test(hay)) return 'tel';
  if (/postal|zip|post ?code/.test(hay)) return 'postal';
  if (/given-name|first[ -_]?name|firstname|fname/.test(hay)) return 'given-name';
  if (/family-name|last[ -_]?name|lastname|surname|lname/.test(hay)) return 'family-name';
  if (/(^|\s)name(\s|$)|full[ -_]?name|your name/.test(hay)) return 'name';
  if (/city|town/.test(hay)) return 'city';
  return 'other';
}

/** Speech engines often spell emails out: "jane at example dot com". */
function spokenEmail(text) {
  const m = text.match(/\b([a-z0-9._%+-]+(?:\s+(?:dot|underscore|dash)\s+[a-z0-9._%+-]+)*)\s+at\s+([a-z0-9-]+(?:\s+dot\s+[a-z0-9-]+)+)\b/i);
  if (!m) return null;
  const join = (s) => s.replace(/\s+dot\s+/gi, '.').replace(/\s+underscore\s+/gi, '_').replace(/\s+dash\s+/gi, '-');
  return `${join(m[1])}@${join(m[2])}`.toLowerCase();
}

const NAME_INTRO = /\b(?:my name is|my name's|name is|i am called|this is|i'm called)\s+([A-Za-z][A-Za-z'’-]+(?:\s+[A-Za-z][A-Za-z'’-]+){0,2})/i;
const STOP_WORDS = new Set(['and', 'my', 'email', 'e-mail', 'zip', 'phone', 'from', 'i', 'im', 'the', 'at', 'with', 'in', 'zipcode', 'postcode']);

export function extractDeterministic(utterance) {
  const text = norm(utterance);
  const out = {};
  const email = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (email) out.email = email[0];
  else {
    const spoken = spokenEmail(text);
    if (spoken) out.email = spoken;
  }
  const withoutEmail = out.email ? text.replace(email ? email[0] : '', ' ') : text;
  const phone = withoutEmail.match(/(?:\+?\d[\d\s().-]{8,}\d)/);
  if (phone && phone[0].replace(/\D/g, '').length >= 10) out.tel = norm(phone[0]);
  const zipNear = withoutEmail.match(/\b(?:zip(?:\s?code)?|postal code|post ?code)\s*(?:is|:)?\s*([A-Z0-9][A-Z0-9 -]{2,8}[A-Z0-9])\b/i);
  const zip5 = withoutEmail.replace(out.tel || '\u0000', ' ').match(/\b\d{5}(?:-\d{4})?\b/);
  if (zipNear) out.postal = zipNear[1].trim();
  else if (zip5) out.postal = zip5[0];
  const nm = text.match(NAME_INTRO);
  if (nm) {
    const words = nm[1].split(/\s+/);
    const cut = words.findIndex((w) => STOP_WORDS.has(w.toLowerCase()));
    const parts = cut === -1 ? words : words.slice(0, cut);
    if (parts.length) {
      out.name = parts.join(' ');
      out['given-name'] = parts[0];
      if (parts.length > 1) out['family-name'] = parts.slice(1).join(' ');
    }
  }
  return out;
}

/** A value is grounded when it (or its spoken form) is in the utterance. */
export function grounded(value, utterance) {
  const v = norm(value).toLowerCase();
  const u = norm(utterance).toLowerCase();
  if (!v) return false;
  if (u.includes(v)) return true;
  const spoken = spokenEmail(u);
  if (spoken && spoken === v) return true;
  const digits = v.replace(/\D/g, '');
  return digits.length >= 5 && u.replace(/\D/g, '').includes(digits);
}

/**
 * @param {string} utterance
 * @param {object[]} fields affordances of kind "field" (never visitorOnly)
 * @param {object} [llm] createLlm() client, optional
 * @returns {Promise<{ values: Record<string,string>, via: string[] }>}
 */
export async function extractValues(utterance, fields, { llm = null } = {}) {
  const det = extractDeterministic(utterance);
  const values = {};
  const via = [];
  fields.forEach((a) => {
    const sem = fieldSemantic(a);
    if (det[sem]) { values[a.id] = det[sem]; via.push('pattern'); }
  });
  const rest = fields.filter((a) => !values[a.id]);
  // Every field still empty goes to the LLM (names said without "my name is", "first name John
  // and last name Smith", a company or a city); its values are kept only when they appear in
  // the visitor's own words.
  if (llm && rest.length) {
    try {
      const { json } = await llm.json({
        system: `Extract values for web form fields from a website visitor's message. Return only {"values": {"<fieldId>": "<value or null>"}}. Copy each value exactly as the visitor wrote it (a full name said as one phrase goes to the first and last name fields as its parts). Use null when the visitor did not give it. Never guess. ${UNTRUSTED_PREAMBLE}`,
        user: JSON.stringify({ message: utterance, fields: rest.map((a) => ({ fieldId: a.id, label: a.name, type: a.field?.type })) }),
        maxTokens: 400,
      });
      Object.entries(json?.values || {}).forEach(([id, v]) => {
        if (typeof v === 'string' && rest.some((a) => a.id === id) && grounded(v, utterance)) { values[id] = norm(v).slice(0, 200); via.push('llm'); }
      });
    } catch { /* deterministic values only */ }
  }
  Object.keys(values).forEach((id) => {
    const a = fields.find((x) => x.id === id);
    if (a?.field?.maxLength && values[id].length > a.field.maxLength) delete values[id];
  });
  return { values, via: [...new Set(via)] };
}
