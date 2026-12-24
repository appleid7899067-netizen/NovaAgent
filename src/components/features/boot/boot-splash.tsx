import React from "react";
import { useTranslation } from "react-i18next";
import novaLogo from "#/assets/branding/nova-logo.png";
import { BRAND } from "#/constants/brand";
import { MAIN_BOT } from "#/constants/bot";
import { I18nKey } from "#/i18n/declaration";

const SEEN_KEY = "panu-boot-splash-seen";
const HOLD_MS = 1200;
const FADE_MS = 500;

type Phase = "visible" | "fading" | "gone";

function initialPhase(): Phase {
  if (typeof window === "undefined") return "gone";
  return window.sessionStorage.getItem(SEEN_KEY) ? "gone" : "visible";
}

/**
 * Branded intro shown while the app boots. The native launch theme paints the
 * same mark, so this only bridges the gap between the WebView's first paint and
 * the app's first screen; it appears once per session and removes itself so it
 * never blocks clicks.
 */
export function BootSplash() {
  const { t } = useTranslation("openhands");
  const [phase, setPhase] = React.useState<Phase>(initialPhase);

  React.useEffect(() => {
    if (phase === "gone") return;

    window.sessionStorage.setItem(SEEN_KEY, "1");
    const fade = window.setTimeout(() => setPhase("fading"), HOLD_MS);
    const done = window.setTimeout(() => setPhase("gone"), HOLD_MS + FADE_MS);

    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(done);
    };
    // Runs once: later phase changes are driven by the timers above.
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      data-testid="boot-splash"
      aria-hidden
      className={`pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-canvas-base transition-opacity duration-500 ${
        phase === "fading" ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="relative flex items-center justify-center">
        <div className="absolute size-40 rounded-full bg-surface-raised/40 blur-2xl sm:size-56" />
        <img
          data-testid="boot-splash-mark"
          src={novaLogo}
          alt=""
          aria-hidden
          className="relative size-24 sm:size-28"
        />
      </div>

      <div className="flex flex-col items-center gap-2 px-8 text-center">
        <span className="text-xs font-semibold uppercase tracking-widest text-text-tertiary">
          {BRAND.name}
        </span>
        <span className="text-3xl font-semibold tracking-tight text-content sm:text-4xl">
          {MAIN_BOT.name}
        </span>
        <span className="max-w-xs text-balance text-sm text-text-tertiary">
          {t(I18nKey.BOOT$TAGLINE)}
        </span>
      </div>

      <div className="flex flex-col items-center gap-3">
        <div className="h-1 w-44 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-full animate-pulse rounded-full bg-content/60" />
        </div>
        <span className="text-xs text-text-tertiary">
          {t(I18nKey.HOME$LOADING)}
        </span>
      </div>
    </div>
  );
}
