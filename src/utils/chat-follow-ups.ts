export const CHAT_FOLLOW_UPS_STORAGE_KEY = "novaagent.chatFollowUps";

/** Fired on `window` whenever the follow-up preference changes. */
export const CHAT_FOLLOW_UPS_EVENT = "novaagent:chat-follow-ups";

const listeners = new Set<() => void>();

function readStoredValue(): string | null {
  try {
    return window.localStorage.getItem(CHAT_FOLLOW_UPS_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Off only when the user turned it off; a fresh install shows the chips. */
export function readPersistedChatFollowUps(): boolean {
  if (typeof window === "undefined") return true;
  return readStoredValue() !== "off";
}

export function setChatFollowUps(enabled: boolean) {
  try {
    window.localStorage.setItem(
      CHAT_FOLLOW_UPS_STORAGE_KEY,
      enabled ? "on" : "off",
    );
  } catch {
    // A blocked storage should not break the toggle in this session.
  }
  listeners.forEach((listener) => listener());
  window.dispatchEvent(new Event(CHAT_FOLLOW_UPS_EVENT));
}

export function subscribeChatFollowUps(listener: () => void) {
  listeners.add(listener);
  window.addEventListener(CHAT_FOLLOW_UPS_EVENT, listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener(CHAT_FOLLOW_UPS_EVENT, listener);
  };
}
