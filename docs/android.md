# Android app (APK)

The SPA build runs inside a Capacitor Android shell, so the phone app is the
same UI as the web app with a native WebView around it. The native project lives
in [`android/`](../android) and is committed; only the copied web assets are
generated.

## What works on Android, and what does not

The Android app is a client. It has no machine to run an Agent Server on, so:

- **Works**: signing in to OpenHands Cloud, or connecting to any Agent Server you
  reach over the network (set the URL in onboarding or under Settings › Backends).
- **Does not work**: the local stack features that spawn processes on the host —
  starting a bundled Agent Server, terminal access to the host, Docker, and
  opening a local project directory. The backend chooser hides the
  local/remote toggle in the native app and goes straight to the remote form.

## Build

Requirements: Node 24, JDK 21, and the Android SDK with `platforms;android-37.0`
and `build-tools;37.0.0`.

```bash
npm ci
npm run android:apk     # build SPA -> cap sync -> assembleDebug
npm run android:aab     # build SPA -> cap sync -> bundleRelease (unsigned)
npm run android:open    # open the project in Android Studio
```

The launcher label is **PANU AI** — the assistant the app installs — while the
product name inside the app stays PANUPHAN AI.

Artifacts:

- `android/app/build/outputs/apk/debug/app-debug.apk` — 11 MB, installable as is
- `android/app/build/outputs/apk/release/app-release-unsigned.apk` — 6 MB
- `android/app/build/outputs/bundle/release/app-release.aab` — 6.5 MB for Play

Capacitor packages `build-mobile/`, a copy of the SPA with `build/server` (the
SSR output) and the dev-only mock service worker removed. Release builds run R8
with resource shrinking, which is why they are roughly half the debug size.

`npm run android:apk` first runs `scripts/android-version.mjs`, which copies the
`package.json` version into `android/app/build.gradle` and derives a monotonic
`versionCode` (`major * 1_000_000 + minor * 1_000 + patch`). Bump the npm version
and the Android version follows.

The debug APK is signed with the local debug keystore, so it installs on any
device with "install unknown apps" allowed:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

## Release signing

The release bundle is unsigned. To publish, create a keystore and pass it to
Gradle — never commit it:

```bash
keytool -genkeypair -v -keystore novaagent-release.jks \
  -alias novaagent -keyalg RSA -keysize 2048 -validity 10000
```

Add the four values as repository secrets and wire them into
`android/app/build.gradle` `signingConfigs.release` (or supply
`android/keystore.properties` locally, which is gitignored):

```properties
storeFile=/absolute/path/novaagent-release.jks
storePassword=...
keyAlias=novaagent
keyPassword=...
```

## Backend connectivity notes

- The WebView origin is `https://localhost`, so an Agent Server must allow that
  origin through CORS. Set `ALLOWED_ORIGINS=https://localhost` (plus the Cloud
  host if used) on the server.
- Self-hosted servers on plain `http://` work because `allowMixedContent` is
  enabled in [`capacitor.config.ts`](../capacitor.config.ts). Only keep that on
  for backends you trust.
- WebSockets work over the same origin policy; a server behind a reverse proxy
  must forward the upgrade headers.

## CI

[`.github/workflows/android-apk.yml`](../.github/workflows/android-apk.yml)
builds the debug APK on pull requests that touch the Android project and uploads
it as the `novaagent-debug-apk` artifact.
