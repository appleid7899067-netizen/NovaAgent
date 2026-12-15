import React from "react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { SettingsDropdownInput } from "../settings-dropdown-input";
import {
  AVAILABLE_STREAMING_STYLES,
  type StreamingStyleKey,
  readPersistedStreamingStyle,
  setStreamingStyle,
} from "#/utils/appearance";

const STREAMING_LABEL_KEYS: Record<StreamingStyleKey, I18nKey> = {
  fade: I18nKey.SETTINGS$STREAMING_OPTION_FADE,
  caret: I18nKey.SETTINGS$STREAMING_OPTION_CARET,
  typewriter: I18nKey.SETTINGS$STREAMING_OPTION_TYPEWRITER,
  shimmer: I18nKey.SETTINGS$STREAMING_OPTION_SHIMMER,
  glow: I18nKey.SETTINGS$STREAMING_OPTION_GLOW,
  none: I18nKey.SETTINGS$STREAMING_OPTION_NONE,
};

/** How a reply looks while the agent is still writing it. */
export function StreamingStyleInput() {
  const { t } = useTranslation("openhands");
  const [selected, setSelected] = React.useState<StreamingStyleKey>(
    readPersistedStreamingStyle(),
  );

  const handleSelectionChange = React.useCallback((key: React.Key | null) => {
    if (!key) return;
    const next = key as StreamingStyleKey;
    setSelected(next);
    setStreamingStyle(next);
  }, []);

  return (
    <SettingsDropdownInput
      testId="streaming-style-input"
      name="streaming-style-input"
      label={t(I18nKey.SETTINGS$STREAMING_STYLE)}
      items={AVAILABLE_STREAMING_STYLES.map((style) => ({
        key: style.key,
        label: t(STREAMING_LABEL_KEYS[style.key]),
      }))}
      selectedKey={selected}
      onSelectionChange={handleSelectionChange}
      isClearable={false}
      wrapperClassName="w-full min-w-0"
    />
  );
}
