// Fetch-API HTTP handler shared by every host (Node, Cloudflare Workers).
// Routes under the base path (default /wtt):
//   POST /act                       the pilot (core.mjs)
//   GET  /health
//   + host-specific extra routes (Node only: Test Drive report/run for the Sidekick panel)
// CORS is restricted to the site's origins (pack.runtime.allowedOrigins). CORS is not
// authentication: requests without an Origin header are rate limited and validated too.

export function createHttpHandler({
  pilot, getPack, base = '/wtt', extraRoutes = {},
}) {
  const buckets = new Map();
  const rateOk = (key, perMinute) => {
    const now = Date.now();
    const b = buckets.get(key);
    if (!b || now - b.start > 60000) { buckets.set(key, { start: now, n: 1 }); return true; }
    b.n += 1;
    if (buckets.size > 10000) buckets.clear();
    return b.n <= perMinute;
  };

  return async function handle(request, { clientKey = 'anon' } = {}) {
    const url = new URL(request.url);
    const pack = getPack();
    const rt = pack?.runtime;
    const origin = request.headers.get('origin');
    const allowed = Boolean(origin && rt?.allowedOrigins.includes(origin));
    const cors = allowed
      ? {
        'access-control-allow-origin': origin,
        'access-control-allow-methods': 'GET, POST, OPTIONS',
        'access-control-allow-headers': 'content-type',
        'access-control-max-age': '600',
        vary: 'Origin',
      }
      : { vary: 'Origin' };
    const json = (status, body) => new Response(JSON.stringify(body), {
      status,
      headers: {
        ...cors, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
      },
    });
    const fail = (status, error) => json(status, { action: 'none', packVersion: pack?.packVersion || null, error });
    if (!url.pathname.startsWith(`${base}/`)) return json(404, { error: 'not_found' });
    const route = url.pathname.slice(base.length);
    if (request.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers: cors });
    if (origin && !allowed) return fail(403, 'origin_not_allowed');
    if (route === '/health' && request.method === 'GET') {
      return json(200, { ok: Boolean(pack), packVersion: pack?.packVersion || null, env: pack?.env || null });
    }
    const extra = extraRoutes[`${request.method} ${route}`];
    if (extra) {
      if (!rateOk(`x:${clientKey}`, 30)) return fail(429, 'rate_limited');
      const r = await extra({ url, request });
      return json(r.status, r.body);
    }
    if (route !== '/act') return json(404, { error: 'not_found' });
    if (request.method !== 'POST') return fail(405, 'method_not_allowed');
    if (!pack) return fail(503, 'no_pack');
    if (!rateOk(clientKey, rt.rateLimitPerMinute)) return fail(429, 'rate_limited');
    if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return fail(415, 'json_required');
    const declared = Number(request.headers.get('content-length') || 0);
    if (declared > rt.maxBodyBytes) return fail(413, 'too_large');
    let text;
    try { text = await request.text(); } catch { return fail(400, 'bad_body'); }
    if (new TextEncoder().encode(text).length > rt.maxBodyBytes) return fail(413, 'too_large');
    let body;
    try { body = JSON.parse(text); } catch { return fail(400, 'invalid_json'); }
    const r = await pilot.act(body);
    return json(r.status, r.body);
  };
}
