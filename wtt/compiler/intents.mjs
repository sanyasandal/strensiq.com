// Optional compile pass (compile.intents: true + WTT_LLM_*): visitor phrasings per target,
// so "how do I start treatment" can find a section titled "Starting STRENSIQ with courage".
// Every intent carries a quote that must be verbatim in the target's own text; others are
// dropped. Intents only help the choice model find targets; they are never shown to visitors.

import { asDocument } from './llm.mjs';
import { isVerbatimQuote, normalizeText } from '../shared/text.mjs';

const SYSTEM = `You help a website assistant find the right part of a page for a visitor's request.
For each target (a page section, or a control such as an expandable item and the text it reveals), return up to 4 short requests a visitor might say that this target answers, each with "quote": an exact span copied from that target's "text".
Shape: {"targets":[{"key":"...","intents":[{"text":"...","quote":"..."}]}]}`;

export async function compileIntents({
  pages, llm, config, log = () => {},
}) {
  const items = [];
  pages.forEach((p) => {
    p.passages.forEach((x) => items.push({
      page: p.path, target: x.id, key: `${p.path}::${x.id}`, text: `${x.heading}\n${x.text}`.slice(0, config.compile.llm.maxChars),
    }));
    p.affordances.filter((a) => a.reveals && ['toggle', 'dialog', 'tab', 'option'].includes(a.kind)).forEach((a) => items.push({
      page: p.path, target: a.id, key: `${p.path}::${a.id}`, text: `${a.name}\n${a.context || ''}\n${a.reveals}`.slice(0, config.compile.llm.maxChars),
    }));
  });
  const out = [];
  const size = config.compile.llm.batchSize;
  for (let i = 0; i < items.length; i += size) {
    const batch = items.slice(i, i + size);
    try {
      // eslint-disable-next-line no-await-in-loop
      const { json } = await llm.json({ system: SYSTEM, user: asDocument({ targets: batch.map(({ key, text }) => ({ key, text })) }) });
      (json.targets || []).forEach((r) => {
        const it = batch.find((b) => b.key === r.key);
        if (!it) return;
        (r.intents || []).slice(0, 4).forEach((x) => {
          if (typeof x?.text !== 'string' || typeof x?.quote !== 'string' || x.text.length < 3) return;
          if (!isVerbatimQuote(x.quote, it.text)) return;
          out.push({
            page: it.page, target: it.target, text: normalizeText(x.text).slice(0, 200), quote: normalizeText(x.quote).slice(0, 600),
          });
        });
      });
    } catch (e) {
      log(`[compile] intents batch failed (${e.message}); continuing without`);
    }
  }
  log(`[compile] ${out.length} grounded intents`);
  return out;
}
