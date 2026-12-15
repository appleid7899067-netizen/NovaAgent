import { describe, expect, it } from "vitest";
import {
  AGENT_SERVER_UI_DEFAULT_CSS_VARIABLES,
  AGENT_SERVER_UI_THEMEABLE_BRAND_VARIABLES,
} from "#/styles/agent-server-ui-style-scope";
import { groupDesignTokens } from "#/utils/design-tokens";

const ALL_TOKENS = [
  ...Object.keys(AGENT_SERVER_UI_DEFAULT_CSS_VARIABLES),
  ...AGENT_SERVER_UI_THEMEABLE_BRAND_VARIABLES,
];

describe("groupDesignTokens", () => {
  it("places every live token in exactly one group", () => {
    const groups = groupDesignTokens(ALL_TOKENS);
    const shown = Object.values(groups).flat();

    expect(shown.slice().sort()).toEqual(ALL_TOKENS.slice().sort());
    expect(new Set(shown).size).toBe(ALL_TOKENS.length);
  });

  it("keeps colours, fonts and shape apart", () => {
    const groups = groupDesignTokens(ALL_TOKENS);

    expect(groups.colour).toContain("--oh-color-base");
    expect(groups.colour).toContain("--oh-surface-raised");
    expect(groups.colour).toContain("--oh-accent");
    expect(groups.typography).toContain("--oh-font-heading");
    expect(groups.shape).toContain("--oh-radius");
    expect(groups.shape).toContain("--oh-field-radius");
  });

  it("does not drop a token it cannot classify", () => {
    const groups = groupDesignTokens(["--oh-something-new"]);

    expect(groups.other).toEqual(["--oh-something-new"]);
  });
});
