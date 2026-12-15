import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  APPEARANCE_STORAGE_KEY,
  COLOR_THEME_BOOTSTRAP_SCRIPT,
  DEFAULT_COLOR_THEME,
  applyColorTheme,
  getActiveColorTheme,
  getAppearanceMode,
  getColorThemeCss,
  readPersistedAppearanceMode,
  setAppearanceMode,
  setColorTheme,
  startAppearanceSync,
} from "#/themes/color-themes";

function installMatchMedia(initialLight: boolean) {
  const listeners = new Set<(event: { matches: boolean }) => void>();
  const query = {
    matches: initialLight,
    media: "(prefers-color-scheme: light)",
    addEventListener: (
      _: string,
      listener: (event: { matches: boolean }) => void,
    ) => listeners.add(listener),
    removeEventListener: (
      _: string,
      listener: (event: { matches: boolean }) => void,
    ) => listeners.delete(listener),
  };
  window.matchMedia = vi.fn(() => query as unknown as MediaQueryList);
  return {
    setLight(next: boolean) {
      query.matches = next;
      for (const listener of listeners) listener({ matches: next });
    },
  };
}

function runBootstrap() {
  new Function(COLOR_THEME_BOOTSTRAP_SCRIPT)();
  return document.getElementById("oh-color-theme-override")?.textContent ?? "";
}

describe("appearance modes", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.getElementById("oh-color-theme-override")?.remove();
    applyColorTheme(DEFAULT_COLOR_THEME);
    setAppearanceMode("dark");
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads dark when nothing has been stored", () => {
    expect(readPersistedAppearanceMode()).toBe("dark");
  });

  it("inherits the appearance of a palette stored by an older build", () => {
    window.localStorage.setItem("openhands-color-theme", "light-plus");
    expect(readPersistedAppearanceMode()).toBe("light");
  });

  it("prefers an explicit mode over the legacy palette", () => {
    window.localStorage.setItem("openhands-color-theme", "light-plus");
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, "dark");
    expect(readPersistedAppearanceMode()).toBe("dark");
  });

  it("applies the palette that belongs to the chosen mode", () => {
    setAppearanceMode("light");
    expect(getActiveColorTheme()).toBe("light-plus");
    expect(getAppearanceMode()).toBe("light");
    expect(window.localStorage.getItem(APPEARANCE_STORAGE_KEY)).toBe("light");

    setAppearanceMode("dark");
    expect(getActiveColorTheme()).toBe("openhands-neutral");
    expect(getAppearanceMode()).toBe("dark");
  });

  it("returns to the palette last chosen for each side", () => {
    setColorTheme("solarized-light");
    setAppearanceMode("dark");
    expect(getActiveColorTheme()).toBe("openhands-neutral");

    setAppearanceMode("light");
    expect(getActiveColorTheme()).toBe("solarized-light");
  });

  it("follows the OS while system is selected and stops after cleanup", () => {
    const media = installMatchMedia(true);
    const stop = startAppearanceSync();

    setAppearanceMode("system");
    expect(getActiveColorTheme()).toBe("light-plus");

    media.setLight(false);
    expect(getActiveColorTheme()).toBe("openhands-neutral");

    stop();
    media.setLight(true);
    expect(getActiveColorTheme()).toBe("openhands-neutral");
  });
});

describe("theme bootstrap", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.getElementById("oh-color-theme-override")?.remove();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.getElementById("oh-color-theme-override")?.remove();
  });

  it("paints the default dark palette before React runs", () => {
    installMatchMedia(false);
    expect(runBootstrap()).toBe(getColorThemeCss(DEFAULT_COLOR_THEME));
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it("honours a light mode", () => {
    installMatchMedia(false);
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, "light");
    expect(runBootstrap()).toBe(getColorThemeCss("light-plus"));
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("resolves system from the OS preference", () => {
    installMatchMedia(true);
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, "system");
    expect(runBootstrap()).toBe(getColorThemeCss("light-plus"));
  });

  it("keeps the palette chosen for the resolved appearance", () => {
    installMatchMedia(true);
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, "system");
    window.localStorage.setItem("openhands-color-theme.light", "paper");
    expect(runBootstrap()).toBe(getColorThemeCss("paper"));
  });

  it("falls back to the legacy palette when no mode was stored", () => {
    installMatchMedia(false);
    window.localStorage.setItem("openhands-color-theme", "light-plus");
    expect(runBootstrap()).toBe(getColorThemeCss("light-plus"));
    expect(document.documentElement.style.colorScheme).toBe("light");
  });
});
