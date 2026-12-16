// Walk the Talk decision core: host-agnostic (pure ESM + fetch via the injected clients).
//
// POST /wtt/act { utterance, page, device, visible[], filled[] } ->
//   { action: 'plan', steps, label, confidence }        the site does it
//   { action: 'choose', options: [{ label, steps }] }   2-3 close matches: the visitor picks
//   { action: 'none' }                                  nothing on the site does that
//
// One System One request (Jev or JAM) per visitor request:
//   pick    choice over the candidates (current page first, best matches elsewhere) + none
//   typing  noul: does the message contain details to type into a form?
// When the visitor gave details and there is a form, a second request picks select/radio
// options, and text values come from fill.mjs (every value must be in their own words).
// The model only CHOOSES; labels on screen are the pages' own words. Any error fails closed
// (action none). Plans without typed values are cached: same words on the same page, same plan.

import { validateRequest } from './validate-request.mjs';
import { candidatesFor, describe, indexPack } from './targets.mjs';
import { plan, fillSteps } from './planner.mjs';
import { extractValues, extractDeterministic } from './fill.mjs';
import { redact } from './pii.mjs';

const NONE = 'none';

function withTimeout(ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new Error('timeout')), ms);
  return { signal: ctrl.signal, done: () => clearTimeout(timer) };
}

const PICK_INSTRUCTIONS = 'A visitor on a website said or typed "visitor_said" while on the page "current_page". '
  + 'The website will act for them: open a page, scroll to and highlight a section, open an expandable item, dialog, menu or tab, play a video, or go to a form. '
  + 'Choose the ONE option that best does what the visitor asked. When an option on the current page fits as well as one elsewhere, choose the current page. '
  + 'Choose "none" when no option does what they asked.';
const TYPING_INSTRUCTIONS = 'The visitor\'s message gives personal details meant to be typed into a form, such as their name, email address, ZIP or postal code, or phone number.';

const SECOND_INSTRUCTIONS = `${PICK_INSTRUCTIONS} The visitor may use other words than the site: everyday words, symptoms, synonyms, a goal rather than a name, or a typo. Choose by what they mean. When two options fit equally, give them similar probabilities.`;

/**
 * @param {object} deps
 * @param {() => object} deps.getPack   the current validated pack
 * @param {object} deps.client          DecisionClient: evaluate({state, questions}, {signal})
 * @param {object} [deps.llm]           optional OpenAI-compatible client for text fields (fill.mjs)
 * @param {(e: object) => void} [deps.logGap]     redacted "nothing does that" events
 * @param {(e: object) => void} [deps.logMetric]  latency/usage events (no visitor text)
 * @param {object} [deps.second]        optional DecisionClient (an LLM) for the second look
 * @param {object} [deps.secondLook]    { act: 0.8, topK: 120, timeoutMs: 8000 }
 */
export function createPilot({
  getPack, client, llm = null, logGap = () => {}, logMetric = () => {}, cacheSize = 500, cacheTtlMs = 15 * 60 * 1000,
  second = null, secondLook = {},
}) {
  // Second look: when the choice model cannot decide ("none", or torn between options), an LLM
  // reads the request against a wider list of the site's own options. It still only chooses
  // among them (verbatim labels, the same planner), and must be clearly sure to act.
  const look = {
    act: 0.8, topK: 120, timeoutMs: 8000, ...secondLook,
  };
  const cache = new Map();

  async function act(body) {
    const pack = getPack();
    const t0 = Date.now();
    const base = { packVersion: pack?.packVersion || null };
    if (!pack) return { status: 503, body: { action: NONE, ...base, error: 'no_pack' } };
    const rt = pack.runtime;
    const v = validateRequest(body, { maxInputChars: rt.maxInputChars });
    if (!v.ok) return { status: 400, body: { action: NONE, ...base, error: 'invalid_request', detail: v.error } };
    const req = v.value;
    const idx = indexPack(pack);
    const key = cacheSize > 0 ? JSON.stringify([pack.packVersion, req.page, req.device, req.utterance.toLowerCase(), [...req.visible].sort().join(',')]) : null;
    const hit = key && cache.get(key);
    if (hit && Date.now() - hit.at < cacheTtlMs) {
      cache.delete(key); cache.set(key, hit);
      logMetric({ action: hit.body.action, latencyMs: Date.now() - t0, model: client.name, cached: true, calls: 0 });
      return { status: 200, body: { ...hit.body, cached: true } };
    }

    const { signal, done } = withTimeout(rt.timeoutMs + (second ? look.timeoutMs : 0));
    const usage = { calls: 0, input_tokens: 0 };
    const ask = async (state, questions, c = client, ms = rt.timeoutMs) => {
      usage.calls += 1;
      const out = await c.evaluate({ state, questions }, { signal: AbortSignal.any([signal, AbortSignal.timeout(ms)]) });
      usage.input_tokens += out.usage?.input_tokens || 0;
      if (!out.answers) throw new Error('no answers');
      return out.answers;
    };
    const page = idx.pages.get(req.page);
    const state = {
      visitor_said: req.utterance,
      current_page: page ? `${page.title} (${req.page})` : req.page,
      device: req.device,
    };
    const optionsFor = (cands) => {
      const labels = cands.map((_, i) => `o${i + 1}`);
      const criteria = Object.fromEntries(cands.map((t, i) => [labels[i], describe(t, { currentPath: req.page, titles: idx.titles })]));
      criteria[NONE] = 'None of these options does what the visitor asked.';
      return { labels, criteria };
    };

    /** From the model's answers to a result: { response } (form fill) or { result, gap }. */
    async function decide(candidates, labels, answers, th, allowFill) {
      const probs = answers.pick?.probabilities || {};
      const ranked = Object.entries(probs).filter(([l]) => l !== NONE).sort((a, b) => b[1] - a[1]);
      const pNone = probs[NONE] || 0;
      const typing = answers.typing?.noul || 0;
      const top = ranked[0] ? { t: candidates[labels.indexOf(ranked[0][0])], p: ranked[0][1] } : null;

      // Details to type: fill the form on the target page (or this page), then hand over. When:
      // the model says so, or the message plainly asks to type, or carries an
      // email, phone or ZIP (deterministic; "fill first name John" may score low as "details").
      const asksToType = /\b(fill|type|enter|write|put|sign me up|my (first |last |full )?name|my (email|e-mail|phone|zip))\b/i.test(req.utterance)
        || Object.keys(extractDeterministic(req.utterance)).length > 0;
      if (allowFill && req.fillText && (typing >= th.fill || asksToType)) {
        const formTarget = top && top.t.kind === 'form' && top.p >= th.choose ? top.t : null;
        const formPagePath = formTarget?.page || (top && top.p >= th.act ? top.t.page : req.page);
        const fp = idx.pages.get(formPagePath);
        const form = fp?.forms.find((f) => f.id === formTarget?.id) || fp?.forms.find((f) => f.fields.some((id) => fp.affordances.find((a) => a.id === id)?.kind === 'field'));
        if (form) {
          const fields = form.fields.map((id) => fp.affordances.find((a) => a.id === id)).filter((a) => a && !a.visitorOnly);
          const { values } = await extractValues(req.utterance, fields.filter((a) => a.kind === 'field'), { llm });
          const choiceFields = fields.filter((a) => ['select', 'radio'].includes(a.kind) && a.options?.length >= 2);
          const choices = {};
          if (choiceFields.length) {
            const qs = {};
            choiceFields.forEach((a, i) => {
              qs[`f${i}`] = {
                type: 'choice',
                instructions: `Which answer to the form question "${a.name}" did the visitor give in visitor_said? Choose "not_stated" when they did not say.`,
                criteria: { ...Object.fromEntries(a.options.slice(0, 250).map((o, k) => [`a${k}`, o])), not_stated: 'The visitor did not say.' },
              };
            });
            const fa = await ask({ visitor_said: req.utterance }, qs);
            choiceFields.forEach((a, i) => {
              const ans = fa[`f${i}`];
              const p = ans?.probabilities?.[ans.choice] ?? 0;
              if (ans?.choice && ans.choice !== 'not_stated' && p >= th.act) choices[a.id] = a.options[Number(ans.choice.slice(1))];
            });
          }
          if (Object.keys(values).length || Object.keys(choices).length) {
            const here = formPagePath === req.page;
            const steps = [
              ...(here ? [] : [{ do: 'navigate', href: formPagePath, label: idx.titles.get(formPagePath) }]),
              ...fillSteps(fp, form, values, choices, here ? req.filled : new Set()),
            ];
            logMetric({ action: 'plan', kind: 'fill', latencyMs: Date.now() - t0, model: client.name, calls: usage.calls });
            // Typed values are never cached or logged.
            return {
              response: {
                status: 200,
                body: {
                  action: 'plan', steps, label: form.name, confidence: Math.round(typing * 100) / 100, fill: true, ...base,
                },
              },
            };
          }
        }
      }

      // Options that land in the same place add up: a form, its heading and its jump link are one
      // destination. And when the page is clear but the section is not, open the page at the
      // most likely section.
      const scored = ranked.map(([l, p]) => ({ t: candidates[labels.indexOf(l)], p }));
      const group = (key) => {
        const m = new Map();
        scored.forEach((x) => { const k = key(x.t); if (k) m.set(k, [...(m.get(k) || []), x]); });
        return [...m.values()].map((xs) => ({ xs, p: xs.reduce((n, x) => n + x.p, 0) })).sort((a, b) => b.p - a.p)[0] || null;
      };
      const byPlace = group((t) => (t.unit && ['passage', 'form', 'anchor', 'field'].includes(t.kind) ? `${t.page}#${t.unit}` : null));
      // Where an option takes the visitor: a link goes to its page; anything else is on its page.
      const dest = (t) => {
        if (t.kind === 'link' && t.href && t.href.startsWith('/')) return t.href.split(/[?#]/)[0];
        return t.page !== req.page ? t.page : null;
      };
      const byPage = group(dest);
      const best = (xs) => xs.find((x) => x.t.kind === 'form') || xs[0];
      // On the destination page, the most likely section/control (not the link or the page itself).
      const deepest = (page, xs) => xs.filter((x) => x.t.page === page && !['page', 'link'].includes(x.t.kind) && x.p >= th.choose)[0];
      let pickT = null;
      let conf = 0;
      if (top && top.p >= th.act) {
        pickT = top.t; conf = top.p;
        const d = dest(pickT);
        if (d && (pickT.kind === 'page' || pickT.kind === 'link') && byPage) {
          const deeper = deepest(d, scored);
          if (deeper) pickT = deeper.t;
        }
      } else if (byPlace && byPlace.p >= th.act) {
        pickT = best(byPlace.xs).t; conf = byPlace.p;
      } else if (byPage && byPage.p >= th.act) {
        const d = dest(byPage.xs[0].t);
        pickT = (deepest(d, byPage.xs) || byPage.xs.find((x) => x.t.kind === 'page') || byPage.xs[0]).t;
        conf = byPage.p;
      }
      let result;
      if (pickT) {
        result = {
          action: 'plan', steps: plan(pack, pickT, req), label: pickT.label, target: pickT.key, confidence: Math.round(conf * 100) / 100,
        };
      } else {
        // Copies of one control (a menu and its own link, desktop and mobile navs) share a
        // label: offering "X / X" helps nobody. They add up, and one label is a plan.
        const seenLabels = new Map();
        ranked.filter(([, p]) => p >= th.choose / 2).forEach(([l, p]) => {
          const t = candidates[labels.indexOf(l)];
          const k = String(t.label).trim().toLowerCase();
          const was = seenLabels.get(k);
          if (was) was.p += p; else seenLabels.set(k, { l, t, p });
        });
        const distinct = [...seenLabels.values()].sort((a, b) => b.p - a.p);
        const close = distinct.filter((x) => x.p >= th.choose).slice(0, 3).map((x) => [x.l, x.p]);
        if (close.length && pNone < 0.5 && (close.length === 1 || distinct[0].p >= th.act)) {
          const t = distinct[0].t;
          result = {
            action: 'plan', steps: plan(pack, t, req), label: t.label, target: t.key, confidence: Math.round(distinct[0].p * 100) / 100,
          };
        } else if (close.length && pNone < 0.5) {
          result = {
            action: 'choose',
            options: close.map(([l, p]) => {
              const t = candidates[labels.indexOf(l)];
              const where = t.page !== req.page && t.kind !== 'page' ? ` (${idx.titles.get(t.page) || t.page})` : '';
              return {
                label: `${t.label}${where}`, steps: plan(pack, t, req), target: t.key, p,
              };
            }),
          };
        } else {
          return { result: { action: NONE }, gap: { top: top?.t.key || null, p: top?.p || 0, pNone } };
        }
      }
      return { result };
    }

    try {
      const candidates = candidatesFor(pack, {
        page: req.page, utterance: req.utterance, visible: req.visible, topK: rt.topK,
      });
      if (!candidates.length && !second) return { status: 200, body: { action: NONE, ...base } };
      let first = null;
      let failure = null;
      if (candidates.length) {
        const o = optionsFor(candidates);
        try {
          const answers = await ask(state, {
            pick: { type: 'choice', instructions: PICK_INSTRUCTIONS, criteria: o.criteria },
            typing: { type: 'noul', instructions: TYPING_INSTRUCTIONS },
          });
          first = await decide(candidates, o.labels, answers, rt.thresholds, true);
        } catch (e) {
          if (!second || signal.aborted) throw e;
          failure = e; // the choice model is down or timed out: the second look still helps
        }
      }
      if (first?.response) return first.response;
      let result = first?.result || { action: NONE };
      let { gap } = first || {};
      let decidedBy = null;
      if (second && ['none', 'choose'].includes(result.action) && !signal.aborted) {
        try {
          const wide = candidatesFor(pack, {
            page: req.page, utterance: req.utterance, visible: req.visible, topK: look.topK,
          });
          const o2 = optionsFor(wide);
          const a2 = await ask(state, {
            pick: { type: 'choice', instructions: SECOND_INSTRUCTIONS, criteria: o2.criteria },
          }, second, look.timeoutMs);
          const th2 = { ...rt.thresholds, act: Math.max(rt.thresholds.act, look.act) };
          const r2 = await decide(wide, o2.labels, a2, th2, false);
          // Better than what we had: a plan beats anything; options beat "none".
          if (r2.result.action === 'plan' || (r2.result.action === 'choose' && result.action === NONE)) {
            result = r2.result;
            decidedBy = 'second-look';
            gap = null;
          }
        } catch (e) { /* keep the first answer */ }
      }
      if (failure && result.action === NONE) throw failure;
      if (result.action === NONE && gap) {
        logGap({
          ts: new Date().toISOString(), page: req.page, said: redact(req.utterance), ...gap,
        });
      }
      const out = { ...result, ...base, ...(decidedBy ? { decidedBy } : {}) };
      logMetric({
        action: out.action, latencyMs: Date.now() - t0, model: client.name, calls: usage.calls, candidates: candidates.length, secondLook: Boolean(decidedBy),
      });
      if (key) {
        cache.set(key, { at: Date.now(), body: out });
        if (cache.size > cacheSize) cache.delete(cache.keys().next().value);
      }
      return { status: 200, body: out };
    } catch (e) {
      logMetric({ action: NONE, error: String(e.message || e).slice(0, 120), latencyMs: Date.now() - t0, model: client.name });
      return { status: 200, body: { action: NONE, ...base, error: signal.aborted ? 'timeout' : 'decision_failed' } };
    } finally {
      done();
    }
  }

  return { act };
}
