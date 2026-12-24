import React from "react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { SettingsDropdownInput } from "../settings-dropdown-input";
import {
  AVAILABLE_FONTS,
  type FontKey,
  readPersistedFont,
  setFont,
} from "#/utils/appearance";

/** Family names stay as written; only the "system" choice needs wording. */
const FONT_LABEL_KEYS: Partial<Record<FontKey, I18nKey>> = {
  system: I18nKey.SETTINGS$FONT_OPTION_SYSTEM,
};

export function FontInput() {
  const { t } = useTranslation("openhands");

  const handleSelectionChange = React.useCallback((key: React.Key | null) => {
    if (!key) return;
    setFont(key as FontKey);
  }, []);

  return (
    <SettingsDropdownInput
      testId="font-family-input"
      name="font-family-input"
      label={t(I18nKey.SETTINGS$FONT_FAMILY)}
      items={AVAILABLE_FONTS.map((font) => {
        const labelKey = FONT_LABEL_KEYS[font.key];
        return {
          key: font.key,
          label: labelKey ? t(labelKey) : font.label,
        };
      })}
      defaultSelectedKey={readPersistedFont()}
      onSelectionChange={handleSelectionChange}
      isClearable={false}
      wrapperClassName="w-full min-w-0"
    />
  );
}
