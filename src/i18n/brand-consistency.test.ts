// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Catalog = Record<string, { en: string; th: string }>;

const catalog = JSON.parse(
  readFileSync(new URL("./translation.json", import.meta.url), "utf8"),
) as Catalog;

/**
 * Strings that legitimately name the upstream product because they describe
 * something outside this app: the hosted service, its licensing, its model
 * provider, or its extension catalog. Everything else speaks as PANUPHAN AI.
 */
const EXTERNAL_PRODUCT_KEYS = new Set([
  "BACKEND$CHOOSER_DESCRIPTION",
  "BRANDING$UPSTREAM_CREDIT",
  "BACKEND$CLOUD_DESCRIPTION",
  "BACKEND$CLOUD_OPTION_DESCRIPTION",
  "BACKEND$CLOUD_TITLE",
  "BACKEND$LOGIN_CLOUD_HINT",
  "BACKEND$LOGIN_WITH_OPENHANDS",
  "DEVICE$CONFIRM_PROMPT",
  "LICENSE$EXPIRED",
  "LICENSE$EXPIRED_ON",
  "LICENSE$INVALID_FILE",
  "LICENSE$INVALID_KEY",
  "LICENSE$MISSING_KEY",
  "LICENSE$OFFLINE_ENDS_SOON",
  "LICENSE$TRIAL_ENDS",
  "LICENSE$UNVERIFIED",
  "MARKETPLACES$ADD_MODAL_INTRO",
  "RECOMMENDED_AUTOMATIONS$PROVIDER_NOT_CONFIGURED",
  "RESPONDER_DEPLOYMENT$DESCRIPTION",
  "RESPONDER_DEPLOYMENT$OPENHANDS_CLOUD_ACTION",
  "RESPONDER_DEPLOYMENT$OPENHANDS_CLOUD_TITLE",
  "SCHEMA$VERIFICATION$CRITIC_API_KEY$DESCRIPTION",
  "SCHEMA$VERIFICATION$CRITIC_API_KEY$HELP_SUFFIX",
  "SCHEMA$VERIFICATION$CRITIC_API_KEY$HELP_TEXT",
  "SETTINGS$AGENT_TYPE_OPENHANDS",
  "SETTINGS$META_PROFILE_TEMPLATE_ROUTER_FLASH",
  "SETTINGS$META_PROFILE_TEMPLATE_ROUTER_PRO",
  "SETTINGS$NEED_OPENHANDS_ACCOUNT",
  "SETTINGS$OPENHANDS_API_KEY_HELP_LINK",
  "SETTINGS$OPENHANDS_API_KEY_HELP_SUFFIX",
  "SETTINGS$OPENHANDS_API_KEY_HELP_TEXT",
  "SETTINGS$OPENHANDS_FREE_MODELS_NOTE",
  "SETTINGS$RUNNING_VERSIONS_CLOUD_SERVICE",
  "SETTINGS$RUNNING_VERSIONS_DESCRIPTION",
  "SETTINGS$SKILLS_ADD_MODAL_CHAT_BODY",
  "SETTINGS$SKILLS_ADD_MODAL_INTRO",
  "SETTINGS$SKILLS_ADD_MODAL_URL_FORMATS",
]);

const valuesOf = (entry: { en: string; th: string }) =>
  `${entry.en} ${entry.th}`;

describe("brand consistency", () => {
  it("names the upstream product only in strings about an external service", () => {
    const offenders = Object.entries(catalog)
      .filter(
        ([key, entry]) =>
          /OpenHands/.test(valuesOf(entry)) && !EXTERNAL_PRODUCT_KEYS.has(key),
      )
      .map(([key]) => key);

    expect(offenders).toEqual([]);
  });

  it("keeps the copy plain: no superlatives about ourselves", () => {
    const banned = [
      "best-in-class",
      "world-class",
      "industry-leading",
      "revolutionary",
      "game-changing",
      "cutting-edge",
      "unmatched",
      "effortless",
    ];
    const offenders = Object.entries(catalog)
      .filter(([, entry]) =>
        banned.some((phrase) => valuesOf(entry).toLowerCase().includes(phrase)),
      )
      .map(([key]) => key);

    expect(offenders).toEqual([]);
  });

  it("never calls the product Agent Canvas", () => {
    const offenders = Object.entries(catalog)
      .filter(([, entry]) => /Agent Canvas/i.test(valuesOf(entry)))
      .map(([key]) => key);

    expect(offenders).toEqual([]);
  });

  it("speaks of PANUPHAN AI, never the old working title", () => {
    const offenders = Object.entries(catalog)
      .filter(([, entry]) =>
        /\b(?:Nova(?:Agent)?|PANUPHAN(?! AI))\b/.test(valuesOf(entry)),
      )
      .map(([key]) => key);

    expect(offenders).toEqual([]);
  });

  it("keeps the allowlist free of dead entries", () => {
    const stale = [...EXTERNAL_PRODUCT_KEYS].filter(
      (key) => !catalog[key] || !/OpenHands/.test(valuesOf(catalog[key])),
    );

    expect(stale).toEqual([]);
  });
});
