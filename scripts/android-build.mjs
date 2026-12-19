#!/usr/bin/env node
// One command from source to an installable Android artifact:
//   node scripts/android-build.mjs apk      -> app-debug.apk
//   node scripts/android-build.mjs release  -> app-release.apk (signed when
//                                              ANDROID_KEYSTORE_PATH is set)
//   node scripts/android-build.mjs bundle   -> app-release.aab
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = process.argv[2] ?? "apk";
const gradleTask = {
  apk: "assembleDebug",
  release: "assembleRelease",
  bundle: "bundleRelease",
}[target];
if (!gradleTask) {
  throw new Error(
    `Unknown Android target "${target}"; use apk, release or bundle`,
  );
}

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run(process.execPath, [join(root, "scripts/android-version.mjs")]);
run("npm", ["run", "build"]);
run(process.execPath, [join(root, "scripts/stage-mobile-assets.mjs")]);
run("npx", ["cap", "sync", "android"]);

const androidDir = join(root, "android");
const gradlew = join(
  androidDir,
  process.platform === "win32" ? "gradlew.bat" : "gradlew",
);
if (!existsSync(gradlew)) {
  throw new Error(`Gradle wrapper not found at ${gradlew}`);
}

run(gradlew, [gradleTask, "--no-daemon"], androidDir);

const artifact = {
  apk: join(androidDir, "app/build/outputs/apk/debug/app-debug.apk"),
  release: join(androidDir, "app/build/outputs/apk/release/app-release.apk"),
  bundle: join(androidDir, "app/build/outputs/bundle/release/app-release.aab"),
}[target];
console.log(`\nArtifact: ${artifact}`);
