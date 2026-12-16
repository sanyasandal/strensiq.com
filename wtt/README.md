# Walk the Talk (generated)

Compiler, Pilot decision service and Test Drive for Walk the Talk. This folder is listed in
`.hlxignore`, so EDS never serves it. Site-specific values live in `../wtt.config.json`
and `site-profile.json`; secrets in `wtt/.env` (gitignored; see `.env.example`).

```
npm run wtt:install                         # once (also installs Chromium for Playwright)
npm run wtt:compile -- --env live           # published pages -> live pack (what visitors use)
npm run wtt:compile -- --env preview        # aem.page / branch preview -> preview pack
npm run wtt:serve                           # pilot service on :8787 (WTT_PACK_ENV picks the pack)
npm run wtt:test                            # planner, grammar, fill, persona agent, report tests
npm run wtt:test-drive -- --save-baseline   # personas on the preview; keep as the baseline
npm run wtt:test-drive -- --compare baseline   # after an edit: what got worse?
```

| Path | What |
|---|---|
| `compiler/` | render pages (Playwright), probe openers, coverage report, pack store, browser config |
| `shared/` | config, browser helpers, pack schema (zod), validation, text |
| `service/` | host-agnostic pilot core, targets, planner, form fill, request validation, model clients, hosts |
| `test-drive/` | synthetic visitors: persona agent, runner, report |
| `site-profile.json` | what the generic scanner cannot know about this site's blocks (owned by the project) |
| `personas.json` | Test Drive personas and tasks (or a DA sheet, see wtt.config.json testDrive.personas) |
| `.out/` | packs, coverage, reports, gap log (gitignored; never commit a pack) |

The pilot never submits a form, never ticks a consent box and asks before leaving the site.
Nothing here previews or publishes content.
