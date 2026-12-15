import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DesignSystemPage } from "#/components/features/settings/design-system/design-system-page";
import {
  AGENT_SERVER_UI_DEFAULT_CSS_VARIABLES,
  AGENT_SERVER_UI_THEMEABLE_BRAND_VARIABLES,
} from "#/styles/agent-server-ui-style-scope";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count === undefined ? key : `${key}:${options.count}`,
  }),
}));

const LIVE_TOKEN_COUNT =
  Object.keys(AGENT_SERVER_UI_DEFAULT_CSS_VARIABLES).length +
  AGENT_SERVER_UI_THEMEABLE_BRAND_VARIABLES.length;

describe("DesignSystemPage", () => {
  it("renders one row per live token, so nothing goes undocumented", () => {
    render(<DesignSystemPage />);

    expect(screen.getAllByTestId("design-token")).toHaveLength(
      LIVE_TOKEN_COUNT,
    );
    expect(screen.getByTestId("design-system-page").textContent).toContain(
      `DESIGN$TOKEN_COUNT:${LIVE_TOKEN_COUNT}`,
    );
  });

  it("groups colours, type and shape into their own sections", () => {
    render(<DesignSystemPage />);

    expect(screen.getByText("DESIGN$COLOUR_TOKENS")).toBeInTheDocument();
    expect(screen.getByText("DESIGN$TYPOGRAPHY_TOKENS")).toBeInTheDocument();
    expect(screen.getByText("DESIGN$SHAPE_TOKENS")).toBeInTheDocument();
    expect(screen.getByText("DESIGN$OTHER_TOKENS")).toBeInTheDocument();
  });

  it("shows the brand tokens the active theme can override", () => {
    render(<DesignSystemPage />);

    for (const token of AGENT_SERVER_UI_THEMEABLE_BRAND_VARIABLES) {
      expect(
        screen.getByText(token, { selector: "code" }),
        token,
      ).toBeInTheDocument();
    }
  });
});
