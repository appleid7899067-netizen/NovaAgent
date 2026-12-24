import React from "react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { SettingsDropdownInput } from "../settings-dropdown-input";
import { SettingsInput } from "../settings-input";
import { BrandButton } from "../brand-button";
import {
  AVAILABLE_WALLPAPERS,
  type WallpaperKey,
  isSafeImageUrl,
  readPersistedWallpaper,
  readPersistedWallpaperUrl,
  setWallpaper,
} from "#/utils/appearance";
import {
  imageFileToWallpaperDataUrl,
  isUploadedWallpaper,
} from "#/utils/wallpaper-image";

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
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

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

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    setUploadError(null);
    setIsProcessing(true);
    try {
      const dataUrl = await imageFileToWallpaperDataUrl(file);
      setCustomUrl(dataUrl);
      setSelected("custom");
      setWallpaper("custom", dataUrl);
    } catch {
      setUploadError(t(I18nKey.SETTINGS$WALLPAPER_UPLOAD_ERROR));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemoveUpload = () => {
    setUploadError(null);
    setCustomUrl("");
    setWallpaper("custom", "");
  };

  const showUrlError =
    selected === "custom" &&
    customUrl.trim().length > 0 &&
    !isSafeImageUrl(customUrl);
  const isUploaded = isUploadedWallpaper(customUrl);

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
        <div className="flex min-w-0 flex-col gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            data-testid="wallpaper-upload-input"
            onChange={handleFileChange}
          />
          <div className="flex items-center gap-3">
            <BrandButton
              testId="wallpaper-upload-button"
              type="button"
              variant="secondary"
              isDisabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
            >
              {isProcessing
                ? t(I18nKey.SETTINGS$WALLPAPER_UPLOAD_PROCESSING)
                : t(I18nKey.SETTINGS$WALLPAPER_UPLOAD)}
            </BrandButton>
            {isUploaded && (
              <button
                type="button"
                data-testid="wallpaper-upload-remove"
                className="text-xs text-foreground/70 underline-offset-2 hover:text-foreground hover:underline"
                onClick={handleRemoveUpload}
              >
                {t(I18nKey.SETTINGS$WALLPAPER_UPLOAD_REMOVE)}
              </button>
            )}
          </div>
          {isUploaded && (
            <img
              src={customUrl}
              alt={t(I18nKey.SETTINGS$WALLPAPER_UPLOAD_PREVIEW)}
              data-testid="wallpaper-upload-preview"
              className="h-20 w-full max-w-45 rounded-lg border border-border object-cover"
            />
          )}
          <p className="text-xs text-tertiary">
            {uploadError ?? t(I18nKey.SETTINGS$WALLPAPER_UPLOAD_HINT)}
          </p>
          <SettingsInput
            testId="wallpaper-custom-url-input"
            name="wallpaper-custom-url-input"
            label={t(I18nKey.SETTINGS$WALLPAPER_CUSTOM_URL)}
            type="url"
            value={isUploaded ? "" : customUrl}
            onChange={handleUrlChange}
            error={
              showUrlError
                ? t(I18nKey.SETTINGS$WALLPAPER_CUSTOM_URL_INVALID)
                : undefined
            }
            hint={t(I18nKey.SETTINGS$WALLPAPER_CUSTOM_URL_HINT)}
          />
        </div>
      )}
    </div>
  );
}
