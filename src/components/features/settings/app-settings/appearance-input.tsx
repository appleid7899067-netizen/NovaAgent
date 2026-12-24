import React from "react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { SettingsDropdownInput } from "../settings-dropdown-input";
import { useAppearanceMode } from "#/hooks/use-appearance-mode";
import { setAppearanceMode, type AppearanceMode } from "#/themes/color-themes";

const APPEARANCE_ITEMS: { key: AppearanceMode; labelKey: I18nKey }[] = [
  { key: "dark", labelKey: I18nKey.SETTINGS$APPEARANCE_DARK },
  { key: "light", labelKey: I18nKey.SETTINGS$APPEARANCE_LIGHT },
  { key: "system", labelKey: I18nKey.SETTINGS$APPEARANCE_SYSTEM },
];

export function AppearanceInput() {
  const { t } = useTranslation("openhands");
  const mode = useAppearanceMode();

  const items = React.useMemo(
    () =>
      APPEARANCE_ITEMS.map(({ key, labelKey }) => ({
        key,
        label: t(labelKey),
      })),
    [t],
  );

  return (
    <SettingsDropdownInput
      testId="appearance-input"
      name="appearance-input"
      label={t(I18nKey.SETTINGS$APPEARANCE)}
      items={items}
      selectedKey={mode}
      onSelectionChange={(key) => {
        if (key) setAppearanceMode(key as AppearanceMode);
      }}
      isClearable={false}
      wrapperClassName="w-full min-w-0"
    />
  );
}
