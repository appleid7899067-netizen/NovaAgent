import React from "react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { SettingsDropdownInput } from "../settings-dropdown-input";
import { useColorTheme } from "#/hooks/use-color-theme";
import {
  AVAILABLE_COLOR_THEMES,
  type ColorThemeKey,
  setColorTheme,
} from "#/themes/color-themes";

export function ThemeInput() {
  const { t } = useTranslation("openhands");
  // Controlled: switching Dark/Light/System swaps the palette, and the field
  // must show the palette that is actually applied.
  const activeTheme = useColorTheme();

  const handleSelectionChange = React.useCallback((key: React.Key | null) => {
    if (!key) return;
    const next = key as ColorThemeKey;
    setColorTheme(next);
  }, []);

  return (
    <SettingsDropdownInput
      testId="color-theme-input"
      name="color-theme-input"
      label={t(I18nKey.SETTINGS$COLOR_THEME)}
      items={AVAILABLE_COLOR_THEMES.map((theme) => ({
        key: theme.key,
        label: theme.label,
      }))}
      selectedKey={activeTheme}
      onSelectionChange={handleSelectionChange}
      isClearable={false}
      wrapperClassName="w-full min-w-0"
    />
  );
}
