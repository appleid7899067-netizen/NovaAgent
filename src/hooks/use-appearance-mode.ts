import React from "react";
import {
  DEFAULT_APPEARANCE_MODE,
  getAppearanceMode,
  subscribeAppearanceMode,
} from "#/themes/color-themes";

export function useAppearanceMode() {
  return React.useSyncExternalStore(
    subscribeAppearanceMode,
    getAppearanceMode,
    () => DEFAULT_APPEARANCE_MODE,
  );
}
