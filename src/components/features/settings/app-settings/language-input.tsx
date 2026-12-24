import { useTranslation } from "react-i18next";
import { AvailableLanguages } from "#/i18n";
import { I18nKey } from "#/i18n/declaration";
import { SettingsDropdownInput } from "../settings-dropdown-input";

interface LanguageInputProps {
  name: string;
  onChange: (value: string) => void;
  defaultKey: string;
}

export function LanguageInput({
  defaultKey,
  onChange,
  name,
}: LanguageInputProps) {
  const { t, i18n } = useTranslation("openhands");

  // Settings can be null before the user picks a language; fall back to the
  // language the UI is actually rendered in so the field is never blank.
  const selectedKey = AvailableLanguages.some((l) => l.value === defaultKey)
    ? defaultKey
    : (AvailableLanguages.find((l) => l.value === i18n.language)?.value ??
      "en");

  return (
    <SettingsDropdownInput
      testId={name}
      name={name}
      onInputChange={onChange}
      label={t(I18nKey.SETTINGS$LANGUAGE)}
      items={AvailableLanguages.map((l) => ({
        key: l.value,
        label: l.label,
      }))}
      defaultSelectedKey={selectedKey}
      isClearable={false}
      wrapperClassName="w-full min-w-0"
    />
  );
}
