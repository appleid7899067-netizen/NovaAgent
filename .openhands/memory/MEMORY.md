# novaagent (repo memory)

- Rebranded OpenHands Agent Canvas 1.54.0 at /workspace/novaagent; auth/login
  untouched by request. GitHub: appleid7899067-netizen/NovaAgent.
- Dev: `VITE_MOCK_API=true npm run dev:mock` serves a fully mocked backend on
  port 12000 — the fastest way to exercise the real UI without a live server.
- CSS lives behind `postcss-prefix-selector` (vite.config.ts) which prefixes every
  selector with `[data-agent-server-ui]` unless the selector already contains it;
  write scoped selectors by hand in src/index.css to avoid double prefixing.
- The app root `<div data-agent-server-ui>` forces an opaque
  `background-color: var(--oh-color-base) !important`; anything painted behind the
  shell must beat that with its own `!important` rule.
- Details and the wallpaper bug: see 2026-12-13.md.
- `node_modules` is a tracked symlink to `/workspace/openhands2/node_modules`;
  if that target is missing, `npm ci` then move the tree there. Test tips in
  2026-12-14.md.
- User-facing feature inventory lives in
  `.agents/skills/verify-openhands/references/feature-map/` (F01-F33) — read it
  before auditing "does the app have X?" instead of grepping blind.
- Consolidated settings: `/settings/app` renders every section; Condenser and
  Meta-LLM are cloud-only and must stay behind `isCloud`, because
  `CondenserSettingsScreen` redirects to `/agents` on local backends.
- Pre-existing red tests at HEAD (not caused by feature work): settings route
  redirect tests, `use-settings-nav-items`, command-menu items, telemetry
  retry, package-library entrypoints. Verify a baseline with
  `git stash push -- src __tests__` before blaming your diff.
- Restarting the dev server: `pkill`-free — kill the two `react-router dev`
  PIDs, then `(VITE_FRONTEND_PORT=12000 VITE_MOCK_API=true nohup npm run
  dev:mock > /tmp/dev.log 2>&1 &)`. Playwright scripts must run from the repo
  root (node resolves `playwright` from `node_modules`).
