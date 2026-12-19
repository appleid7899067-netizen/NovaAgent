#!/usr/bin/env node
// Mirrors package.json's version into the Android build so a release tag and an
// APK cannot drift apart. versionCode must increase monotonically, so it is
// derived from semver rather than kept by hand.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { version } = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
);

const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version);
if (!match) {
  throw new Error(`package.json version is not semver: ${version}`);
}

const [, major, minor, patch] = match.map(Number);
const versionCode = major * 1_000_000 + minor * 1_000 + patch;
const buildGradlePath = join(root, "android/app/build.gradle");
const buildGradle = readFileSync(buildGradlePath, "utf8");

const updated = buildGradle
  .replace(/versionCode \d+/, `versionCode ${versionCode}`)
  .replace(/versionName "[^"]*"/, `versionName "${version}"`);

if (updated === buildGradle) {
  console.log(`android version already ${version} (${versionCode})`);
} else {
  writeFileSync(buildGradlePath, updated);
  console.log(`android version set to ${version} (${versionCode})`);
}
