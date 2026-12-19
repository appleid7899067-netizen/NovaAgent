// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAIN_BOT } from "./bot";

const catalog = JSON.parse(
  readFileSync(new URL("../i18n/translation.json", import.meta.url), "utf8"),
) as Record<string, Record<string, string>>;

describe("MAIN_BOT", () => {
  it("is PANU AI, never the retired working title", () => {
    expect(MAIN_BOT.name).toBe("PANU AI");
    expect(MAIN_BOT.name).not.toMatch(/Nova|Agent Canvas/);
  });

  it("has a role line translated into every supported locale", () => {
    const role = catalog["BOT$PANU_AI_ROLE"];

    expect(Object.keys(role)).toHaveLength(17);
    expect(role.th).toBe("ผู้ช่วยหลักของ PANUPHAN AI");
    expect(role.en).toBe("Main assistant of PANUPHAN AI");
  });
});
