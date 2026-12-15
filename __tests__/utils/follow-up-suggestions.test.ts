import { describe, expect, it } from "vitest";
import { I18nKey } from "#/i18n/declaration";
import { buildFollowUpSuggestions } from "#/utils/follow-up-suggestions";

describe("buildFollowUpSuggestions", () => {
  it("stays quiet on a one-line status reply", () => {
    expect(buildFollowUpSuggestions("Done.")).toEqual([]);
  });

  it("offers quick answers when the reply ends with a question", () => {
    const reply =
      "I can change the sidebar colour or the wallpaper for you. Which one do you want?";

    expect(buildFollowUpSuggestions(reply)).toEqual([
      I18nKey.CHAT$FOLLOW_UP_YES,
      I18nKey.CHAT$FOLLOW_UP_NO,
      I18nKey.CHAT$FOLLOW_UP_EXPLAIN_MORE,
    ]);
  });

  it("offers tests when the reply carries code", () => {
    const reply = [
      "Here is the helper you asked for:",
      "",
      "```ts",
      "export const add = (a: number, b: number) => a + b;",
      "```",
      "",
      "It stays pure so it is easy to test.",
    ].join("\n");

    expect(buildFollowUpSuggestions(reply)).toEqual([
      I18nKey.CHAT$FOLLOW_UP_ADD_TESTS,
      I18nKey.CHAT$FOLLOW_UP_EXPLAIN_MORE,
      I18nKey.CHAT$FOLLOW_UP_NEXT_STEP,
    ]);
  });

  it("falls back to explanation prompts for plain prose", () => {
    const reply =
      "Conversation history is stored per backend, so switching backends shows a different list of sessions.";

    expect(buildFollowUpSuggestions(reply)).toEqual([
      I18nKey.CHAT$FOLLOW_UP_EXPLAIN_MORE,
      I18nKey.CHAT$FOLLOW_UP_EXAMPLE,
      I18nKey.CHAT$FOLLOW_UP_NEXT_STEP,
    ]);
  });

  it("does not treat a question mark mid-reply as a question to answer", () => {
    const reply =
      "Why? Because the cache is keyed by backend, and each backend keeps its own sessions list.";

    expect(buildFollowUpSuggestions(reply)).toEqual([
      I18nKey.CHAT$FOLLOW_UP_EXPLAIN_MORE,
      I18nKey.CHAT$FOLLOW_UP_EXAMPLE,
      I18nKey.CHAT$FOLLOW_UP_NEXT_STEP,
    ]);
  });

  it("ignores trailing whitespace when looking for the final question", () => {
    const reply =
      "Both options are ready to go, and neither one needs a restart. Which one should I apply?   ";

    expect(buildFollowUpSuggestions(reply)[0]).toBe(I18nKey.CHAT$FOLLOW_UP_YES);
  });
});
