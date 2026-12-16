// Candidate narrowing for steps with more options than fit one Choice question
// (and to keep prompts small). Embeddings when the pack carries vectors and an embed
// function is supplied; otherwise BM25 over title + evidence quotes + intents.
// Pure ESM (no Node APIs).

const STOP = new Set('a an and are as at be by can do does for from how i in is it me my of on or our the to was we what when where which who why will with you your'.split(' '));

export function tokenize(s) {
  return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/).filter((t) => t.length > 1 && !STOP.has(t));
}

export function entryText(e) {
  return [e.title, ...e.evidence.map((x) => x.quote), ...e.intents.map((i) => i.text)].join(' ');
}

const bm25Cache = new WeakMap();

function bm25Index(entries) {
  if (bm25Cache.has(entries)) return bm25Cache.get(entries);
  const docs = entries.map((e) => tokenize(entryText(e)));
  const df = new Map();
  docs.forEach((d) => new Set(d).forEach((t) => df.set(t, (df.get(t) || 0) + 1)));
  const avg = docs.reduce((n, d) => n + d.length, 0) / Math.max(1, docs.length);
  const idx = { docs, df, avg, n: docs.length };
  bm25Cache.set(entries, idx);
  return idx;
}

export function bm25Rank(entries, query, { k1 = 1.2, b = 0.75 } = {}) {
  const { docs, df, avg, n } = bm25Index(entries);
  const q = [...new Set(tokenize(query))];
  return entries.map((e, i) => {
    const d = docs[i];
    let score = 0;
    q.forEach((t) => {
      const f = d.filter((x) => x === t).length;
      if (!f) return;
      const idf = Math.log(1 + (n - df.get(t) + 0.5) / (df.get(t) + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.length) / avg)));
    });
    return { entry: e, score };
  }).sort((x, y) => y.score - x.score);
}

function cosine(a, b) {
  let dot = 0; let na = 0; let nb = 0;
  for (let i = 0; i < a.length; i += 1) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

/**
 * @returns {Promise<{ candidates: object[], method: string, lexicalTop: object|null }>}
 */
export async function narrow(entries, query, { topK = 40, maxOptions = 254, vectors = null, embed = null } = {}) {
  const k = Math.min(topK, maxOptions);
  const lexical = bm25Rank(entries, query);
  const lexicalTop = lexical[0]?.score > 0 ? lexical[0].entry : null;
  if (entries.length <= k) return { candidates: entries, method: 'all', lexicalTop };
  if (vectors && embed) {
    try {
      const qv = await embed(query);
      const ranked = entries
        .map((e) => ({ e, s: vectors[e.unitId] ? cosine(qv, vectors[e.unitId]) : -1 }))
        .sort((x, y) => y.s - x.s);
      return { candidates: ranked.slice(0, k).map((x) => x.e), method: 'embeddings', lexicalTop };
    } catch { /* fall back to lexical */ }
  }
  return { candidates: lexical.slice(0, k).map((x) => x.entry), method: 'bm25', lexicalTop };
}
