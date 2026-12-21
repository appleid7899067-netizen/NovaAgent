import {
  FONT_STORAGE_KEY,
  STREAMING_STYLE_STORAGE_KEY,
  WALLPAPER_CUSTOM_URL_STORAGE_KEY,
  WALLPAPER_STORAGE_KEY,
} from "#/utils/appearance";
import { CHAT_FOLLOW_UPS_STORAGE_KEY } from "#/utils/chat-follow-ups";
import {
  TRANSCRIPTION_API_KEY_STORAGE_KEY,
  TRANSCRIPTION_ENDPOINT_STORAGE_KEY,
} from "#/utils/transcription-endpoint-storage";
import { APPEARANCE_STORAGE_KEY } from "#/themes/color-theme/appearance";
import {
  COLOR_THEME_STORAGE_KEY,
  THEME_BY_APPEARANCE_STORAGE_PREFIX,
} from "#/themes/color-theme/runtime";

export const ANDROID_SETTINGS_MIGRATION_KEY =
  "novaagent.android-settings-version";

const ANDROID_SETTINGS_MIGRATION_VERSION = "settings-v1";

const LOCAL_APP_SETTINGS_KEYS = [
  APPEARANCE_STORAGE_KEY,
  COLOR_THEME_STORAGE_KEY,
  `${THEME_BY_APPEARANCE_STORAGE_PREFIX}dark`,
  `${THEME_BY_APPEARANCE_STORAGE_PREFIX}light`,
  FONT_STORAGE_KEY,
  WALLPAPER_STORAGE_KEY,
  WALLPAPER_CUSTOM_URL_STORAGE_KEY,
  STREAMING_STYLE_STORAGE_KEY,
  CHAT_FOLLOW_UPS_STORAGE_KEY,
  TRANSCRIPTION_ENDPOINT_STORAGE_KEY,
] as const;

/** Reset device-local preferences without touching backend or conversation data. */
export function resetAndroidLocalSettings(isAndroid: boolean): boolean {
  if (!isAndroid || typeof window === "undefined") return false;

  try {
    if (
      window.localStorage.getItem(ANDROID_SETTINGS_MIGRATION_KEY) ===
      ANDROID_SETTINGS_MIGRATION_VERSION
    ) {
      return false;
    }

    for (const key of LOCAL_APP_SETTINGS_KEYS) {
      window.localStorage.removeItem(key);
    }
    window.sessionStorage.removeItem(TRANSCRIPTION_API_KEY_STORAGE_KEY);
    window.localStorage.setItem(
      ANDROID_SETTINGS_MIGRATION_KEY,
      ANDROID_SETTINGS_MIGRATION_VERSION,
    );
    return true;
  } catch (error) {
    console.error("Could not refresh Android app-local settings.", error);
    return false;
  }
}
