import React from "react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { SettingsDropdownInput } from "../settings-dropdown-input";
import { SettingsInput } from "../settings-input";
import {
  AVAILABLE_WALLPAPERS,
  type WallpaperKey,
  isSafeImageUrl,
  readPersistedWallpaper,
  readPersistedWallpaperUrl,
  setWallpaper,
} from "#/utils/appearance";

const WALLPAPER_LABEL_KEYS: Record<WallpaperKey, I18nKey> = {
  none: I18nKey.SETTINGS$WALLPAPER_OPTION_NONE,
  nova: I18nKey.SETTINGS$WALLPAPER_OPTION_NOVA,
  aurora: I18nKey.SETTINGS$WALLPAPER_OPTION_AURORA,
  nebula: I18nKey.SETTINGS$WALLPAPER_OPTION_NEBULA,
  grid: I18nKey.SETTINGS$WALLPAPER_OPTION_GRID,
  glow: I18nKey.SETTINGS$WALLPAPER_OPTION_TOP_GLOW,
  custom: I18nKey.SETTINGS$WALLPAPER_OPTION_CUSTOM,
};

export function WallpaperInput() {
  const { t } = useTranslation("openhands");
  const [selected, setSelected] = React.useState<WallpaperKey>(
    readPersistedWallpaper(),
  );
  const [customUrl, setCustomUrl] = React.useState(readPersistedWallpaperUrl());

  const handleSelectionChange = React.useCallback(
    (key: React.Key | null) => {
      if (!key) return;
      const next = key as WallpaperKey;
      setSelected(next);
      setWallpaper(next, next === "custom" ? customUrl : undefined);
    },
    [customUrl],
  );

  const handleUrlChange = (value: string) => {
    setCustomUrl(value);
    if (selected === "custom") setWallpaper("custom", value);
  };

  const showUrlError =
    selected === "custom" &&
    customUrl.trim().length > 0 &&
    !isSafeImageUrl(customUrl);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <SettingsDropdownInput
        testId="wallpaper-input"
        name="wallpaper-input"
        label={t(I18nKey.SETTINGS$WALLPAPER)}
        items={AVAILABLE_WALLPAPERS.map((wallpaper) => ({
          key: wallpaper.key,
          label: t(WALLPAPER_LABEL_KEYS[wallpaper.key]),
        }))}
        defaultSelectedKey={selected}
        onSelectionChange={handleSelectionChange}
        isClearable={false}
        wrapperClassName="w-full min-w-0"
      />

      {selected === "custom" && (
        <SettingsInput
          testId="wallpaper-custom-url-input"
          name="wallpaper-custom-url-input"
          label={t(I18nKey.SETTINGS$WALLPAPER_CUSTOM_URL)}
          type="url"
          value={customUrl}
          onChange={handleUrlChange}
          error={
            showUrlError
              ? t(I18nKey.SETTINGS$WALLPAPER_CUSTOM_URL_INVALID)
              : undefined
          }
          hint={t(I18nKey.SETTINGS$WALLPAPER_CUSTOM_URL_HINT)}
        />
      )}
    </div>
  );
}
