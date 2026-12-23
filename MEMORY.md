# MEMORY.md - Long-term memory

*This is your long-term memory file. Record important events, decisions, preferences and key facts.*

---

## The owner's main project

- **NovaAgent**, published at `github.com/appleid7899067-netizen/NovaAgent` → the repo is now
  **PANUPHAN AI**: a web/Electron/Android (Capacitor) client for AI coding agents, forked from
  **OpenHands**. Goal: an **APK as light as `cow`** that connects to **any cloud**, OpenHands first.
- A **Cow agent** = the disk/workspace the agent actually runs on. The app connects to it by
  **scanning the host's QR** or **typing its IP**. Added 2026-12-20 (**pushed to `main`** as
  `2b7fae2` + `34e7120`); the parser is the single source of truth for `cowagent://` / JSON /
  bare-address payloads.
- Detail pages: `knowledge/projects/nova-agent.md`, `knowledge/concepts/thin-client-apk-size.md`.
- **PANUPHAN Cloud Gateway** (`src/api/cloud-gateway/`): provider registry, model-list adapters,
  metadata-only credential vault, deterministic router. On 2026-12-23 the executor gap closed:
  `completion-executor.ts` calls OpenAI-style / Anthropic / Gemini APIs per candidate and plugs
  into `routeModel`; OpenHands + Cow still need an injected `runtimeCompletion` hook.

## Hard limits of this machine (check before promising a build)

- **2026-12-23 update: the cap is gone.** `/sys/fs/cgroup/memory.max` now reads `max` and the box
  has ~16 GB, so `npm ci`, `vitest`, `tsc`, `oxlint` and `eslint` all run here (verified: full
  `--project node` suite, 1823 passing). Only the Gradle APK build is still impossible (no JDK /
  Android SDK). Earlier 512 MB notes applied to the old sandbox.
- Known **pre-existing** failures on `main` after the v1.58.0 upgrade (not caused by new work):
  `__tests__/i18n/translation-completeness.test.ts` (5 untranslated keys: `AUTH$PAIRING_LINK_FAILED`,
  `AUTOMATION_SETUP$RUN_BUDGET_CHECK_FAILED`, `DEVICES$COPY_FAILED`, `DEVICES$LINK_FAILED`,
  `SETTINGS$APPS_PANEL_FAILED`) and 3 `tsc` errors about `SettingsNavItem.group` in
  `__tests__/components/features/settings/*` + `__tests__/themes/shared-recipes.test.ts`. Run
  `npm run make-i18n` before `npm run typecheck`, otherwise every `#/i18n/declaration` import fails.
- No JDK / Android SDK installed → still cannot build the APK here; the owner's machine does
  `npm ci && npm run android:apk`.
- **GitHub push works now** (owner supplied a PAT on 2026-12-20, stored as `GITHUB_TOKEN` in
  secure env config — never write the value into memory/knowledge files). Clone lives at
  `tmp/nova`, remote `PANUPHAN-AI`. The platform auto-commits `~/cow` memory/knowledge into that
  repo, so `main` moves while I work → **always `git fetch` + rebase before pushing**. No need to
  hand-export patches to `websites/` anymore.

## How the owner wants me to work

- He writes Thai with his own orthography (e.g. ใช้, ที่, ไม่) — do **not** block on matching or
  "fixing" it; validate new UI strings against the repo's translation corpus once and move on.
- **Action over analysis.** When he says do it, do it: get the feature and its tests running
  first, cosmetics later. He pushed back twice when I spent turns re-reading code
  ("อย่ายิงแต่อ่านอยู่ ใช้ให้ทำก็ทำ", "นานชิบหาย").
- Keep replies short, lead with what shipped and what is blocked.
