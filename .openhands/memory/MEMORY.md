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
- Full test suite is ~9.5 min / 931 files / 12.4k tests; run it detached
  (`setsid nohup ./node_modules/.bin/vitest run --reporter=dot > /tmp/vitest.log 2>&1 &`)
  and poll the log — a plain `nohup ... &` dies with the tool call.
- Theme tests read `ALL_THEMES[0]` (deepsea) as the resolver's sample, so any
  token deepsea lacks silently breaks border/utility tests.
- `__tests__/themes/status-tone-contrast.test.ts` forbids hand-rolled
  `bg-warning/10 text-warning` pairs; use `statusToneBadgeClassName` /
  `statusToneBannerClassName` from `src/utils/status-tone-classes.ts`.
- Details, CI triage and the wallpaper bug: see 2026-12-13.md, 2026-12-15.md.
