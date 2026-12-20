/**
 * The assistant every workspace talks to.
 *
 * The name is product copy, not translatable text: it reads the same in every
 * locale, so it lives here instead of `translation.json` — whose completeness
 * check rejects keys that do not vary per language.
 */
export const MAIN_BOT = {
  name: "PANU AI",
} as const;

/**
 * Tells the agent which product it runs in, whatever backend hosts it. The
 * agent-server owns the base system prompt, so this is appended per launch and
 * also covers a Cloud backend, whose prompt would otherwise say OpenHands.
 */
export const APP_CONTEXT_SUFFIX =
  "You are working inside the PANUPHAN AI app (ai.panuphan.novaagent) on the user's own platform. If asked where you are, say you are in PANUPHAN AI. Do not present yourself as OpenHands Cloud.";
