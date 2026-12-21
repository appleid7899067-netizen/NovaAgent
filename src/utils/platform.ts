/**
 * The Capacitor shell injects `window.Capacitor` before the bundle runs, so the
 * SPA can tell it is inside the Android app without importing the native
 * runtime. Reads the global rather than `@capacitor/core` so browser builds and
 * tests keep working with no bridge present.
 */
export function isNativeMobileApp(): boolean {
  const bridge = (
    window as Window & {
      Capacitor?: { isNativePlatform?: () => boolean };
    }
  ).Capacitor;

  return bridge?.isNativePlatform?.() === true;
}

export function isAndroidApp(): boolean {
  if (typeof window === "undefined") return false;
  const bridge = (
    window as Window & {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        getPlatform?: () => string;
      };
    }
  ).Capacitor;

  return (
    bridge?.isNativePlatform?.() === true &&
    bridge.getPlatform?.() === "android"
  );
}
