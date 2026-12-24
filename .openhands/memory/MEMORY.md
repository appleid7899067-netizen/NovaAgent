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

## Working on this repo (NovaAgent)

- Dev server: `./node_modules/.bin/react-router dev --port 12000 --host 0.0.0.0`. Settings routes render
  only with a backend configured; for UI work run `VITE_MOCK_API=true` on another port and seed
  localStorage `openhands-backends` + `openhands-active-backend` (same key in sessionStorage), then
  dismiss the telemetry-consent modal and onboarding. Two dev servers plus a full `vitest run` can
  exhaust container memory and restart the session — run the full suite alone.
- Git identity does not survive a session restart; re-set `git config user.name openhands` /
  `user.email openhands@all-hands.dev` before committing.

## CI gating and Dependabot

- PR checks come from several workflows, not just CI: `CI` (`test-and-build
(ubuntu|windows)`), `Mock-LLM E2E Tests`, `PR Artifacts`, `Windows npm install
E2E`, `pr`, `PR Description Check`. The "Release Tag" ruleset only requires
  `test-and-build (ubuntu)`.
- Dependabot PRs get a read-only GITHUB_TOKEN on `pull_request` and
  `pull_request_target` is blocked, so anything needing a write token on a bot PR
  must use `workflow_run` from main (see pr-label.yml, pr-artifacts-comment.yml,
  dependabot-auto-merge.yml). Those workflows must never check out PR code.

## Appearance and i18n (2026-12-15)

- `src/themes/color-theme/appearance.ts` owns Dark/Light/System:
  `openhands-appearance` stores the mode, `openhands-color-theme.<appearance>`
  remembers the palette per side, and the legacy `openhands-color-theme` is read
  so existing users keep their palette. The boot script resolves `system` before
  paint; `startAppearanceSync` follows the media query.
- A palette picker must be controlled (`useColorTheme()` + `selectedKey`), or it
  keeps showing the palette from mount after an appearance switch.
- Wallpaper presets carry a dark base colour; pass the active appearance to
  `resolveWallpaperBackground` so light palettes paint `var(--oh-color-base)`.
- `check-translation-completeness` fails any key whose non-English values all
  equal English. New keys need real translations in all 17 locales.
- Settings pages need four touch points: route, `OSS_NAV_ITEMS`, command-menu
  item (+ its tests), and i18n keys.

## GitHub access and fork state (verified 2026-12-15)

- GitHub write access comes from a repository deploy key ("Novanow",
  SHA256:aueSUZOx2r0cUvOOOtj6Hsaud2m+tHrgEASOFWphXCg, read/write) held at
  ~/.ssh/github_novaagent_ed25519, installed after `apt-get install
openssh-client` (the image ships no ssh at all). The key does NOT survive a
  container restart; when it is missing, ask the user for a fine-grained PAT
  (Contents: read/write) and push with
  `git push https://x-access-token:$TOKEN@github.com/... main`, then fetch the
  same URL into `refs/remotes/origin/main` so the tracking ref is current.
- Since 2026-12-19 the user supplies a fine-grained PAT on request; it is stored
  in `~/.git-credentials` (helper `store`) and used with `curl -H "Authorization:
Bearer $TOKEN" https://api.github.com/...`. That PAT can merge PRs:
  `PUT /repos/OWNER/REPO/pulls/N/merge -d '{"merge_method":"squash"}'`.
- `~/.git-credentials`, `~/.gitconfig` and `~/.ssh` are wiped by a container
  restart, so re-check them before the first push of a session.
- `gh` stays unauthenticated and the `create_pr` tool fails with `Illegal header
value b'Bearer '`; open PRs with `curl -X POST .../pulls` instead.
- Anonymous read works (REST API, `git fetch https://...`), so repo state,
  checks and PRs can be inspected without credentials.
- `origin/main` was 595069e while local `main` was 9 commits ahead: earlier
  sessions committed locally but never pushed. Never `git push origin main` as a
  shortcut; branch from `FETCH_HEAD` and cherry-pick only the relevant commits.
- The fork has no rulesets/branch protection, so `gh pr checks --required` fails
  and `gh pr merge` needs no approval.
- `Docker` runs on pull_request and pushes to `ghcr.io/openhands/*`, so it is red
  on every PR in the fork; `test-and-build (ubuntu)` is red too until the
  unpushed test fixes land. 8 Dependabot PRs were open, all red.

## Brand hierarchy and the main bot (2026-12-19)

- Product name is **PANUPHAN AI** (`src/constants/brand.ts`); the assistant the
  user talks to is **PANU AI** (`src/constants/bot.ts`). Keep the two apart:
  product copy speaks as PANUPHAN AI, the launcher chip names PANU AI.
- The bot name is a constant, not an i18n key: it is identical in all 17
  locales, and `check-translation-completeness` fails keys whose values never
  vary. Only the greeting `BOT$PANU_AI_GREETING` is translated, and every
  locale's value must still contain `MAIN_BOT.name` (asserted in
  `src/constants/bot.test.ts`).
- Launcher copy speaks as the bot: `HOME$WHAT_TO_WORK_ON` ("What should PANU AI
  work on?"), `SUGGESTIONS$WHAT_TO_BUILD`, and
  `HOME$ENGINEERING_TASKS_SUBHEADER` name PANU AI in `en`/`th`; the other 15
  locales keep their neutral phrasing (they never named a product there, and
  the chip + greeting already identify the bot).
- The Android launcher label is "PANU AI" (`android/app/src/main/res/values/strings.xml`);
  the in-app product name stays PANUPHAN AI.

## Android shell (2026-12-19)

- Capacitor 9.2.0, package `ai.panuphan.novaagent`, minSdk 26, compile/target 37.
  Build with `npm run android:apk` (needs `ANDROID_HOME`, JDK 21).
- Capacitor packages `build-mobile/`, not `build/`: `scripts/stage-mobile-assets.mjs`
  drops `build/server` (SSR output) and the dev mock service worker first.
- Sizes: debug APK 11 MB, release APK 6 MB (R8 + `shrinkResources`), AAB 6.5 MB.
- Icons and splash come from `public/favicon.svg` via `rsvg-convert`; the tile
  background must stay `#0B0B0F`, the favicon's own rounded rect, or the mark
  shows a seam against the adaptive background.
- `.github/workflows/android-apk.yml` failed on `yes | sdkmanager --licenses`
  under `set -o pipefail` (SIGPIPE); it now uses `{ yes || true; } | ...`.

## Opening PRs from this container

- Credentials do not survive a container restart: `~/.git-credentials`,
  `~/.gitconfig`, and `~/.ssh` came back empty mid-session, so `git push` asks
  for a username and the REST API answers 401. Ask the user for a fine-grained
  PAT (Contents: read/write) again when that happens; nothing can be pushed or
  merged until it is supplied.
- While `~/.git-credentials` exists it holds the PAT that pushes work, so the
  API works too: read the token out of that file into a shell variable and
  `curl` the REST API. The `create_pr` tool still fails with
  `Illegal header value b'Bearer '` because no `GITHUB_TOKEN` is exported — use
  `curl -X POST .../pulls` instead.
- PR #17 fixes the lint errors that keep `CI` red on any branch cut before it
  (`design-system-page.tsx`, `use-settings-nav-items.ts`, `consolidated-settings.tsx`).

- `node_modules` is a tracked symlink to `/workspace/openhands2/node_modules`;
  if that target is missing, `npm ci` then move the tree there.
- User-facing feature inventory lives in
  `.agents/skills/verify-openhands/references/feature-map/` (F01-F33) — read it
  before auditing "does the app have X?" instead of grepping blind.
- Consolidated settings: `/settings/app` renders every section; Condenser and
  Meta-LLM are cloud-only and must stay behind `isCloud`, because
  `CondenserSettingsScreen` redirects to `/agents` on local backends.
- Pre-existing red tests are the settings route redirect tests,
  `use-settings-nav-items` and command-menu items until the fix lands; verify a
  baseline with `git stash push -- src __tests__` before blaming your diff.
- Restarting the dev server: kill the two `react-router dev` PIDs (no `pkill -f`
  wildcards), then `(VITE_MOCK_API=true nohup npm run dev:mock > /tmp/dev.log 2>&1 &)`.
  Playwright scripts must run from the repo root.

## Opening screens (2026-12-19)

- `src/components/features/boot/boot-splash.tsx` is the branded intro mounted in
  `src/root.tsx` `Layout`; it holds 1.2 s, fades 0.5 s, unmounts, and sets
  `sessionStorage["panu-boot-splash-seen"]` so it runs once per session. SSR
  renders nothing (no `window`), so the splash appears at hydration.
- Copy lives in `BOOT$TAGLINE` (17 locales) plus `HOME$LOADING`; the wordmark is
  `BRAND.name` and the assistant is `MAIN_BOT.name`.
- `shadcn/no-arbitrary-values` forbids `z-[1000]`, gradient backgrounds and
  arbitrary tracking — use `z-50`, token backgrounds (`bg-surface-raised/40`) and
  `tracking-widest`.
- Android launch theme (`res/values/styles.xml`, `AppTheme.NoActionBarLaunch`)
  now sets `windowSplashScreenBackground`, `windowSplashScreenAnimatedIcon` and
  `postSplashScreenTheme`, so the native splash matches the web intro.
- Playwright browsers are NOT installed after a restart (`npx playwright install`
  needed); use the browser tools on `http://127.0.0.1:3001` instead, and open a
  new tab to catch the splash before it fades.

## Branding assets (PANUPHAN AI mark)

- Master artwork: `docs/brand/nova-logo-source.png` (1254², transparent PNG with its
  own near-black backdrop). The "PA" monogram + crown is raster, so it is only used
  where it is drawn large: boot splash, favicon/tab, PWA icons, Android launcher and
  native splash. The crisp 22px sidebar mark stays the vector `nova-mark.svg` star.
- Web icons live in `public/` (`favicon-16/32`, `favicon.ico`, `apple-touch-icon`,
  `android-chrome-192/512`, `mstile-150`, `maskable-512`). `favicon.svg` is an SVG
  wrapper around an embedded 128px PNG so the tab keeps the new mark without a
  multi-MB vector. `site.webmanifest` lists the maskable icon.
- Android icons are generated per density in `res/mipmap-*/`: `ic_launcher.png` and
  `ic_launcher_round.png` composite the mark on a rounded/circular tile, while
  `ic_launcher_foreground.png` (108dp canvas, art inside the 66dp safe circle) is
  what the adaptive icon and `windowSplashScreenAnimatedIcon` use.
- Icon and splash backgrounds are **pure black (#000000)**, not the app's #0B0B0F:
  the artwork carries its own black backdrop, and any lighter background shows the
  square seam. `values/ic_launcher_background.xml` and every `drawable*/splash.png`
  are black for the same reason.
- Regenerate by cropping the master to the alpha>200 bbox, resizing with LANCZOS,
  and compositing on a black rounded rect (web/legacy) or transparent (adaptive
  foreground). No image library is a repo dependency; the generator ran from a
  scratch script with Pillow.
- This container has no JDK and no Android SDK, so the APK cannot be built locally;
  `.github/workflows/android-apk.yml` (runs on PRs touching `android/**`) is the
  build of record.

## Sound

- The branded chime is `src/assets/branding/nova-chime.wav` (1.3s, 44.1kHz mono,
  A-major bell arpeggio). It is synthesised, not sampled: regenerate with additive
  sines (partials 1 / 2 / 2.98 / 4.12 with exponential decay), three comb taps for
  air, peak-normalised to 0.85 and faded at both ends.
- Two consumers, one source: the web notification hook imports it directly, and
  `scripts/android-build.mjs` copies it to `android/app/src/main/res/raw/nova_launch.wav`
  before Gradle runs. The native copy is committed so Android Studio builds work
  without the npm script, but the script overwrites it, so edit only the src file.
- `MainActivity` plays that raw resource on a cold start only
  (`savedInstanceState == null`). The WebView cannot: browsers block audio until
  the first user gesture, which is why the launch sound is native.
- `DEFAULT_SETTINGS.enable_sound_notifications` is now `true` so the chime is
  audible before the backend settings load; the backend value still wins once
  settings arrive, and the toggle in Settings stays authoritative.
