// Interaction pack schema (zod v4): the compiled map of what a visitor can see and do on each
// page. One source of truth: the compiler validates with it before writing, the service
// validates before loading, and the skill's validate-pack.mjs imports it.
//
// Everything in it comes from the rendered pages (labels are the pages' own accessible names
// and headings), except optional LLM intents, which must carry a verbatim quote.

import { z } from 'zod';

const WebPath = z.string().regex(/^\/[A-Za-z0-9._~\-/%]*$/, 'web path');
const Id = z.string().min(1).max(200);

export const Affordance = z.object({
  id: Id,
  unit: z.string(),
  block: z.string().nullable(),
  kind: z.enum(['link', 'anchor', 'button', 'toggle', 'dialog', 'tab', 'option', 'menu', 'field', 'select', 'radio', 'checkbox', 'slider', 'scroller', 'video', 'submit']),
  name: z.string().max(200),
  actions: z.array(z.string()),
  visible: z.boolean(),
  inView: z.boolean().optional(),
  context: z.string().max(200).optional(),
  /** The card or row the control sits in (a product title for its Add to cart). */
  item: z.string().max(200).optional(),
  href: z.string().max(2000).optional(),
  external: z.boolean().optional(),
  file: z.boolean().optional(),
  contact: z.boolean().optional(),
  state: z.record(z.string(), z.any()).optional(),
  field: z.object({
    type: z.string(), name: z.string(), autocomplete: z.string(), required: z.boolean(), pattern: z.string(), maxLength: z.number().nullable(),
  }).optional(),
  options: z.array(z.string()).optional(),
  optionIds: z.array(Id).optional(),
  range: z.object({ min: z.number(), max: z.number() }).optional(),
  form: Id.optional(),
  groupedIn: Id.optional(),
  visitorOnly: z.boolean().optional(),
  confirm: z.boolean().optional(),
  via: Id.optional(),
  effect: z.string().optional(),
  /** Text that appeared when the compile probe performed this action (what it reveals). */
  reveals: z.string().max(600).optional(),
  /** The probe performed it and saw an effect (aria-expanded flip, new text, dialog, URL). */
  probed: z.enum(['ok', 'no-effect', 'error', 'skipped']).optional(),
}).passthrough();

export const Passage = z.object({
  id: Id,
  unit: z.string(),
  block: z.string().nullable(),
  level: z.number().int().min(1).max(6),
  heading: z.string(),
  text: z.string(),
  visible: z.boolean(),
  via: Id.optional(),
}).strict();

export const Unit = z.object({
  id: z.string(), block: z.string().nullable(), text: z.string(), anchor: z.string().nullable().optional(),
}).strict();

export const Form = z.object({
  id: Id, unit: z.string(), block: z.string().nullable(), name: z.string(), fields: z.array(Id), submit: Id.nullable(),
}).strict();

export const Page = z.object({
  path: WebPath,
  title: z.string(),
  description: z.string().optional(),
  lang: z.string().optional(),
  units: z.array(Unit),
  passages: z.array(Passage),
  affordances: z.array(Affordance),
  forms: z.array(Form),
}).strict();

export const Intent = z.object({
  page: WebPath, target: Id, text: z.string().min(3).max(200), quote: z.string().min(3).max(600),
}).strict();

export const Pack = z.object({
  schema: z.literal('wtt-pack/2'),
  packVersion: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  generatedAt: z.string(),
  env: z.enum(['live', 'preview', 'local']),
  origin: z.string().url(),
  device: z.enum(['desktop', 'mobile']),
  runtime: z.object({
    allowedOrigins: z.array(z.string()),
    rateLimitPerMinute: z.number().int().positive(),
    maxBodyBytes: z.number().int().positive(),
    maxInputChars: z.number().int().positive(),
    timeoutMs: z.number().int().positive(),
    thresholds: z.object({ act: z.number(), choose: z.number(), fill: z.number() }).strict(),
    topK: z.number().int().positive(),
  }).strict(),
  pages: z.array(Page),
  intents: z.array(Intent).default([]),
}).strict();

export function parsePack(json) {
  return Pack.safeParse(json);
}
