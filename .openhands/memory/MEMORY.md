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
- `node_modules` is a tracked symlink to `/workspace/openhands2/node_modules`.
  A fresh snapshot leaves it dangling; run `npm ci`, move the tree to that
  target, and recreate the symlink so `git status` stays clean.
