// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND } from "#/constants/brand";

const manifest = JSON.parse(
  readFileSync(resolve("public/site.webmanifest"), "utf8"),
) as {
  name: string;
  short_name: string;
  description: string;
  theme_color: string;
};

describe("brand", () => {
  it("keeps the installable manifest in step with the brand constants", () => {
    expect(manifest.name).toBe(BRAND.name);
    expect(manifest.short_name).toBe(BRAND.shortName);
    expect(manifest.description).toBe(BRAND.description);
    expect(manifest.theme_color).toBe(BRAND.themeColor);
  });

  it("names the product once, with no leftover working title", () => {
    const sources = [
      "src/root.tsx",
      "src/hooks/use-app-title.ts",
      "public/site.webmanifest",
    ];

    for (const source of sources) {
      expect(readFileSync(resolve(source), "utf8")).not.toMatch(
        /\bNova\b(?!\s*(mark|Agent))/,
      );
    }
  });
});
