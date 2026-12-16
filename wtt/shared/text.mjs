// Text normalization shared by the extractor and the validator.
// Grounding checks compare normalized quotes against normalized unit text, so both
// sides MUST use this one function. Only whitespace and Unicode form are normalized:
// a quote with different words, punctuation or casing is not verbatim and must fail.

export function normalizeText(s) {
  return String(s ?? '')
    .normalize('NFC')
    .replace(/\u00a0/g, ' ')
    .replace(/[\s\u200b]+/g, ' ')
    .trim();
}

export function isVerbatimQuote(quote, sourceText) {
  const q = normalizeText(quote);
  if (q.length < 3) return false;
  return normalizeText(sourceText).includes(q);
}

/** Heading anchor the way EDS generates heading ids (lowercase, non-alphanumerics to "-"). */
/**
 * The heading id the delivery pipeline gives a heading (github-slugger rules): lowercase,
 * punctuation and non-space whitespace (an &nbsp;) dropped, each space a hyphen, letters with
 * accents kept. "What’s new?" -> "whats-new"; "with&nbsp;courage" -> "withcourage". Use the
 * heading's raw text: collapsing an &nbsp; into a space would give a different id.
 */
export function headingId(rawText) {
  return String(rawText || '')
    .replace(/[ \t\r\n]+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N} _-]/gu, '')
    .replace(/ /g, '-');
}

export function toAnchor(text) {
  return normalizeText(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function truncate(s, max) {
  const t = normalizeText(s);
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

/** Short, stable, non-cryptographic hash (FNV-1a 32-bit) for fingerprints. */
export function fnv1a(s) {
  let h = 0x811c9dc5;
  const str = String(s);
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
