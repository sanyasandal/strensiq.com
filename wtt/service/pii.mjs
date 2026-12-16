// PII redaction for gap logs. Best effort: it removes common identifiers, it does not
// make free text anonymous. Raw form input is never logged at all (see core.mjs).

const PATTERNS = [
  [/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]'],
  [/\b(?:\d[ -]?){13,19}\b/g, '[card]'],
  [/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,4})?\b/g, '[iban]'],
  [/\b\d{3}-\d{2}-\d{4}\b/g, '[ssn]'],
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[ip]'],
  [/https?:\/\/\S+/gi, '[url]'],
  [/\b\d{5,}\b/g, '[number]'],
];

// Phone numbers: a run of digits with spaces, dots, dashes, slashes or parentheses, optional
// leading +, and at least 8 digits in total (e.g. +31 6 1234 5678, (020) 555 0100, 555-0100-22).
const PHONE_RUN = /(?:\+|\b|\()[\d(][\d\s().\/-]{6,}\d\b/g;
const redactPhones = (s) => s.replace(PHONE_RUN, (m) => ((m.match(/\d/g) || []).length >= 8 ? '[phone]' : m));

export function redact(text, maxLen = 300) {
  let out = String(text || '');
  PATTERNS.slice(0, 4).forEach(([re, rep]) => { out = out.replace(re, rep); }); // email, card, iban, ssn
  out = redactPhones(out);
  PATTERNS.slice(4).forEach(([re, rep]) => { out = out.replace(re, rep); });
  return out.slice(0, maxLen);
}
