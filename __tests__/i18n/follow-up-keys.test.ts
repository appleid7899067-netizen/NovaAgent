// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { I18nKey } from "#/i18n/declaration";
import { buildFollowUpSuggestions } from "#/utils/follow-up-suggestions";

type Catalog = Record<string, Record<string, string>>;

const catalog = JSON.parse(
  readFileSync(resolve("src/i18n/translation.json"), "utf8"),
) as Catalog;

/**
 * The chips send `t(key)` as the message, so a key missing from one locale is
 * not a cosmetic gap: the user's client sends the raw key as their next prompt.
 */
const SUGGESTION_KEYS = [
  I18nKey.CHAT$FOLLOW_UP_YES,
  I18nKey.CHAT$FOLLOW_UP_NO,
  I18nKey.CHAT$FOLLOW_UP_EXPLAIN_MORE,
  I18nKey.CHAT$FOLLOW_UP_ADD_TESTS,
  I18nKey.CHAT$FOLLOW_UP_NEXT_STEP,
  I18nKey.CHAT$FOLLOW_UP_EXAMPLE,
];

describe("follow-up suggestion copy", () => {
  it("translates every chip in every shipped locale", () => {
    const english = catalog[I18nKey.CHAT$FOLLOW_UP_YES];
    expect(english).toBeDefined();

    for (const key of SUGGESTION_KEYS) {
      const entry = catalog[key];
      expect(entry, key).toBeDefined();
      expect(Object.keys(entry).sort(), key).toEqual(
        Object.keys(english).sort(),
      );
      for (const [locale, value] of Object.entries(entry)) {
        expect(value.trim(), `${key} [${locale}]`).not.toBe("");
        expect(value, `${key} [${locale}]`).not.toBe(key);
      }
    }
  });

  it("only suggests chips whose copy exists", () => {
    const suggestions = buildFollowUpSuggestions(
      "Here is the plan.\n\n```ts\nexport const x = 1;\n```\n\nWant me to continue with it?",
    );

    expect(suggestions.length).toBeGreaterThan(0);
    for (const key of suggestions) {
      expect(catalog[key], key).toBeDefined();
    }
  });
});
