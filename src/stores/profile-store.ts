import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface LocalProfile {
  displayName: string;
  email: string;
}

interface ProfileState {
  profile: LocalProfile;
  setProfile: (profile: LocalProfile) => void;
}

export const EMPTY_PROFILE: LocalProfile = { displayName: "", email: "" };

/**
 * Initials for the avatar. A name wins over an address because "Somchai J."
 * reads better than "SO"; when neither is set the app signs as PANUPHAN AI.
 */
export function profileInitials(name: string, email = ""): string {
  const source = (name.trim() || email.trim()).replace(/^@/, "");
  if (!source) return "P";

  const initials = source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return initials || "P";
}

/**
 * The person's own identity: the name and address the app greets them by.
 *
 * Deliberately local-only. A cloud account already owns an email, and the
 * agent-server owns everything that affects an agent; a profile that edited
 * either would be a second source of truth. This store holds what neither of
 * them can: how this person wants to be addressed on this device.
 */
export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      profile: EMPTY_PROFILE,
      setProfile: (profile) => set({ profile }),
    }),
    {
      name: "panuphan-profile",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
