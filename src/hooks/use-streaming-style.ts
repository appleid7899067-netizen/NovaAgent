import React from "react";
import {
  STREAMING_STYLE_EVENT,
  readPersistedStreamingStyle,
  resolveStreamingStyle,
  type StreamingStyleOption,
} from "#/utils/appearance";

function subscribe(onChange: () => void) {
  window.addEventListener(STREAMING_STYLE_EVENT, onChange);
  // Another tab changing the choice updates this one too.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(STREAMING_STYLE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The streaming animation the chat should use, kept in sync with settings. */
export function useStreamingStyle(): StreamingStyleOption {
  const key = React.useSyncExternalStore(
    subscribe,
    readPersistedStreamingStyle,
    () => "fade" as const,
  );
  return resolveStreamingStyle(key);
}
