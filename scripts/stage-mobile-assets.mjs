#!/usr/bin/env node
// Copies the static SPA into `build-mobile/`, which is what Capacitor packages.
// `build/server` is the SSR output of `react-router build` and `mockServiceWorker.js`
// is a dev-only mock: neither is reachable from the WebView, so shipping them
// would only pad the APK.
import { cpSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "build");
const target = join(root, "build-mobile");
const excluded = new Set(["server", "mockServiceWorker.js"]);

rmSync(target, { recursive: true, force: true });
cpSync(source, target, {
  recursive: true,
  filter: (path) =>
    !excluded.has(path.slice(source.length + 1).split(/[\\/]/)[0]),
});
console.log(`staged mobile assets in ${target}`);
