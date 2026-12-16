# Site Instinct — implementation notes

Facts this project relies on, with sources. **Re-verify each section against the live docs
and the installed CLI (`aem --version`, `aem content <cmd> --help`) before relying on it.**
Update the "verified" line, and record anything that changed. The pre-filled values were
verified when the skill was written (2026-11, aem CLI 16.21.x, TypeSafe OpenAPI v0.2.0).

## aem content CLI (https://www.aem.live/developer/cli-reference, `content` section)
- verified: <date> with aem CLI <version>
- Commands: `clone`, `status`, `diff [path]`, `merge [path]`, `add [files..]`, `commit -m`, `push`.
- `clone`: `--path <folder>` (one folder) or `--all`; `--org/--site` override the git remote
  (repoless); `--token` (CI, not persisted); `--force` overwrites an existing content/ (we
  never use it without asking); `-y/--yes` for clones of more than 10,000 files.
  It refuses to run if content/ exists. It writes `content/.da-config.json` `{org, site, rootPath}`
  and a git repo in content/ with a `refs/da/synced` baseline. File mtimes are the clone time,
  NOT DA's lastModified.
- No `pull`: `merge [path]` 3-way merges **locally modified** files with remote; conflicts are
  printed as `CONFLICT <path>`.
- `push`: requires add + commit first; `--path` limits scope; `--dry-run` lists
  Would add/update/delete; conflict check only for modified/deleted files (remote
  lastModified > last sync); added files are NOT conflict-checked.
- Token cache: `.hlx/.da-token.json` in the directory the command runs in.
- `aem up` serves matching paths from content/ when it exists.

## Published state
- query-index (https://www.aem.live/developer/indexing): `/query-index.json` reflects the
  **live** partition (published pages) by default; `?offset=&limit=` (default limit 1000);
  `lastModified` in unix seconds. Spreadsheet indexing is not supported in DA.
- Admin status (https://www.aem.live/docs/admin.html):
  `GET https://admin.hlx.page/status/{org}/{site}/{ref}/{path}` → `live.status`,
  `live.lastModified`, `live.sourceLastModified`, `live.sourceLocation`; auth with
  `X-Auth-Token` / `Authorization: token <key>` when the site is not public.
- DA source timestamps: `HEAD https://admin.da.live/source/{org}/{site}/{path}` →
  `last-modified` (Bearer IMS token); `GET /list/{org}/{site}/{path}` → items with lastModified.

## Audit log and webhooks
- Integrations (https://www.aem.live/developer/integrations): poll the Audit Log API for
  publish-based triggers.
- `GET https://admin.hlx.page/log/{org}/{site}/{ref}?since=5m` (or from/to, nextToken) →
  `{from, to, entries[], nextToken, links.next}`; publish = POST + route live;
  unpublish = DELETE + route live; bulk entries use `paths[]`. Needs `log:read`.
- Webhooks (https://www.aem.live/developer/webhook): register with
  `POST https://api.aem.live/{org}/sites/{site}/config/webhooks.json` `{url, secretId}`
  (x-auth-token); called **at most once a minute** with `{org, site, nextToken}`; max 2
  webhooks per site; non-2xx → the log position is not advanced (retry on next call).

## DA / Experience Workspace (https://www.aem.live/docs/ew/, https://docs.da.live/developers/api)
- Source docs: `<body><header></header><main><div>section</div>…</main></body>`; blocks are
  `<div class="name variant">` with row/cell divs; `section-metadata` block inside sections.
- Sheets: `{":type":"sheet", total, limit, offset, data}` or multi-sheet with `:names`;
  tabs prefixed `private-` are private; EDS does not accept a named single sheet from DA.
- Sheets are not public until previewed/published (authors do that; we never do).

## Jev / TypeSafe (https://docs.typesafe.ai)
- `POST https://api.typesafe.ai/v1/systemone`, `Authorization: Bearer <TYPESAFE_API_KEY>`.
- body `{model, state, questions}`; question types `choice` (≤255 criteria), `score`
  (≤10 levels), `noul` (answer `noul` = P(true), no confidence field), `box`.
- response `{model, answers, usage}`; `x-typesafe-request-id` header.
- Limits: 32k tokens per question (state + one question), 64k per request; rate limits per
  org (console). **~1,200 rpm is NOT documented.** Latency "about 100 ms" (docs).
- Pricing: $0.042 per 1M input tokens, output free.
- `system-one-adapter-python` is an LLM-backed stand-in for comparison, not a Jev client.

## JAM (Research-Adobe/jam docs/api.md)
- verified: <date>
- API: `POST https://pluto-prod-xingyul-jam-0-8000.jobs.colligo.dev/v1/systemone` (Adobe network/VPN),
  `Authorization: Bearer <personal key from https://genfilm-cava-dev.awesome-sites.corp.adobe.com/jam/keys>`.
  The `/jam` URL itself is the demo + key page behind IMS sign-in, not the API.
- Same request/response as TypeSafe System One; send only `state` + `questions` (other fields → 422).
- Limits: 255 options, 10 levels, 32,768-token prompt per question, 256 questions/request, 600 rpm/key,
  16 running/person. `X-Jam-Priority: low` for batch; `X-Request-ID` on every response.

## AEM Edge Functions (Early Access)
- `aio aem edge-functions setup|build|deploy`; `edgeFunctions.yaml` via Cloud Manager config
  pipeline; 3 functions per EDS implementation; 120 s wall time; 32 backend requests.
- Entry-point signature and secret access: not confirmed — check the generated scaffold.

## Project-specific findings
- (add: origins, query index fields, form sheet, loaders, CSP connect-src, anything surprising)
