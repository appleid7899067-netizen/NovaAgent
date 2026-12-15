import type { ColorThemeAppearance, ColorThemeKey } from "./types";
import { COLOR_THEMES, DEFAULT_COLOR_THEME } from "./definitions";

export type AppearanceMode = ColorThemeAppearance | "system";

export const APPEARANCE_STORAGE_KEY = "openhands-appearance";

/** Existing users keep the palette they picked, so no stored mode means dark. */
export const DEFAULT_APPEARANCE_MODE: AppearanceMode = "dark";

const THEME_BY_APPEARANCE_STORAGE_PREFIX = "openhands-color-theme.";

export const DEFAULT_THEME_FOR_APPEARANCE: Record<
  ColorThemeAppearance,
  ColorThemeKey
> = {
  dark: DEFAULT_COLOR_THEME,
  light: "light-plus",
};

const APPEARANCE_MODES: readonly AppearanceMode[] = ["dark", "light", "system"];

export function isAppearanceMode(value: unknown): value is AppearanceMode {
  return (
    typeof value === "string" &&
    (APPEARANCE_MODES as readonly string[]).includes(value)
  );
}

/** `system` follows the OS; the other modes are their own answer. */
export function resolveAppearance(
  mode: AppearanceMode,
  prefersLight: boolean,
): ColorThemeAppearance {
  if (mode !== "system") return mode;
  return prefersLight ? "light" : "dark";
}

export function prefersLightAppearance(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: light)").matches;
}

export function readPersistedAppearanceMode(): AppearanceMode {
  if (typeof window === "undefined") return DEFAULT_APPEARANCE_MODE;
  try {
    const stored = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (isAppearanceMode(stored)) return stored;
    // No mode stored yet: honour the palette an older build persisted instead
    // of flipping every existing user to dark.
    const legacy = window.localStorage.getItem("openhands-color-theme");
    if (legacy && Object.hasOwn(COLOR_THEMES, legacy)) {
      return COLOR_THEMES[legacy as ColorThemeKey].appearance;
    }
  } catch {
    // ignore quota / privacy-mode failures
  }
  return DEFAULT_APPEARANCE_MODE;
}

export function persistAppearanceMode(mode: AppearanceMode): void {
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

export function readThemeForAppearance(
  appearance: ColorThemeAppearance,
): ColorThemeKey {
  if (typeof window === "undefined")
    return DEFAULT_THEME_FOR_APPEARANCE[appearance];
  try {
    const stored = window.localStorage.getItem(
      `${THEME_BY_APPEARANCE_STORAGE_PREFIX}${appearance}`,
    );
    if (
      stored &&
      Object.hasOwn(COLOR_THEMES, stored) &&
      COLOR_THEMES[stored as ColorThemeKey].appearance === appearance
    ) {
      return stored as ColorThemeKey;
    }
  } catch {
    // ignore
  }
  return DEFAULT_THEME_FOR_APPEARANCE[appearance];
}

export function persistThemeForAppearance(key: ColorThemeKey): void {
  try {
    window.localStorage.setItem(
      `${THEME_BY_APPEARANCE_STORAGE_PREFIX}${COLOR_THEMES[key].appearance}`,
      key,
    );
  } catch {
    // ignore
  }
}
