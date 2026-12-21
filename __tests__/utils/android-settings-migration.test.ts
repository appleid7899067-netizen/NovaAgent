import { beforeEach, describe, expect, it } from "vitest";
import {
  ACTIVE_BACKEND_STORAGE_KEY,
  BACKENDS_STORAGE_KEY,
} from "#/api/backend-registry/storage";
import {
  ANDROID_SETTINGS_MIGRATION_KEY,
  resetAndroidLocalSettings,
} from "#/utils/android-settings-migration";
import {
  FONT_STORAGE_KEY,
  WALLPAPER_STORAGE_KEY,
} from "#/utils/appearance";
import { isAndroidApp } from "#/utils/platform";
import { TRANSCRIPTION_API_KEY_STORAGE_KEY } from "#/utils/transcription-endpoint-storage";

type CapacitorBridge = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
};

describe("resetAndroidLocalSettings", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    delete (window as Window & { Capacitor?: CapacitorBridge }).Capacitor;
  });

  it("resets Android-local preferences once without deleting backend or conversation data", () => {
    window.localStorage.setItem(FONT_STORAGE_KEY, "serif");
    window.localStorage.setItem(WALLPAPER_STORAGE_KEY, "aurora");
    window.sessionStorage.setItem(
      TRANSCRIPTION_API_KEY_STORAGE_KEY,
      "voice-key",
    );
    window.localStorage.setItem(BACKENDS_STORAGE_KEY, "registered-backends");
    window.localStorage.setItem(ACTIVE_BACKEND_STORAGE_KEY, "backend-id");
    window.localStorage.setItem("conversation-state-demo", "draft");

    expect(resetAndroidLocalSettings(true)).toBe(true);

    expect(window.localStorage.getItem(FONT_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(WALLPAPER_STORAGE_KEY)).toBeNull();
    expect(
      window.sessionStorage.getItem(TRANSCRIPTION_API_KEY_STORAGE_KEY),
    ).toBeNull();
    expect(window.localStorage.getItem(BACKENDS_STORAGE_KEY)).toBe(
      "registered-backends",
    );
    expect(window.localStorage.getItem(ACTIVE_BACKEND_STORAGE_KEY)).toBe(
      "backend-id",
    );
    expect(window.localStorage.getItem("conversation-state-demo")).toBe(
      "draft",
    );
    expect(
      window.localStorage.getItem(ANDROID_SETTINGS_MIGRATION_KEY),
    ).toBeTruthy();

    window.localStorage.setItem(FONT_STORAGE_KEY, "mono");
    expect(resetAndroidLocalSettings(true)).toBe(false);
    expect(window.localStorage.getItem(FONT_STORAGE_KEY)).toBe("mono");
  });

  it("leaves preferences unchanged outside the Android app", () => {
    window.localStorage.setItem(FONT_STORAGE_KEY, "serif");

    expect(resetAndroidLocalSettings(false)).toBe(false);
    expect(window.localStorage.getItem(FONT_STORAGE_KEY)).toBe("serif");
    expect(
      window.localStorage.getItem(ANDROID_SETTINGS_MIGRATION_KEY),
    ).toBeNull();
  });

  it("recognizes only native Android Capacitor sessions", () => {
    Object.defineProperty(window, "Capacitor", {
      configurable: true,
      value: {
        isNativePlatform: () => true,
        getPlatform: () => "android",
      },
    });
    expect(isAndroidApp()).toBe(true);

    Object.defineProperty(window, "Capacitor", {
      configurable: true,
      value: {
        isNativePlatform: () => true,
        getPlatform: () => "ios",
      },
    });
    expect(isAndroidApp()).toBe(false);
    delete (window as Window & { Capacitor?: CapacitorBridge }).Capacitor;
  });
});
