import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppearanceInput } from "#/components/features/settings/app-settings/appearance-input";
import {
  DEFAULT_COLOR_THEME,
  applyColorTheme,
  getActiveColorTheme,
  getAppearanceMode,
  setAppearanceMode,
} from "#/themes/color-themes";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("AppearanceInput", () => {
  beforeEach(() => {
    window.localStorage.clear();
    applyColorTheme(DEFAULT_COLOR_THEME);
    setAppearanceMode("dark");
    window.localStorage.clear();
  });

  it("shows the current mode and applies the mode the user picks", async () => {
    const user = userEvent.setup();
    render(<AppearanceInput />);

    const input = screen.getByLabelText("SETTINGS$APPEARANCE");
    expect(input).toHaveValue("SETTINGS$APPEARANCE_DARK");

    await user.click(input);
    await user.click(await screen.findByText("SETTINGS$APPEARANCE_LIGHT"));

    expect(getAppearanceMode()).toBe("light");
    expect(getActiveColorTheme()).toBe("light-plus");
    expect(input).toHaveValue("SETTINGS$APPEARANCE_LIGHT");
  });
});
