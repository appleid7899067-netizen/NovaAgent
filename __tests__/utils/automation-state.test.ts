import { describe, expect, it } from "vitest";

import {
  AUTOMATION_STATE_ACTIVE,
  AUTOMATION_STATE_DRAFT,
  AUTOMATION_STATE_INACTIVE,
  CONTINUE_CONVERSATION_DESTINATION,
  getAutomationLifecycleState,
  isDraftAutomation,
  isKeepAliveForced,
} from "#/utils/automation-state";

describe("getAutomationLifecycleState", () => {
  it.each<[string, string, boolean, string]>([
    ["DRAFT", AUTOMATION_STATE_DRAFT, false, "draft"],
    ["ACTIVE", AUTOMATION_STATE_ACTIVE, false, "active"],
    ["INACTIVE", AUTOMATION_STATE_INACTIVE, true, "inactive"],
  ])(
    "uses the %s backend state over enabled",
    (_state, state, enabled, expected) => {
      // Arrange
      const automation = { state, enabled };

      // Act
      const lifecycle = getAutomationLifecycleState(automation);

      // Assert
      expect(lifecycle).toBe(expected);
    },
  );

  it.each<[string, string | null | undefined, boolean, string]>([
    ["absent", undefined, true, "active"],
    ["null", null, true, "active"],
    ["absent", undefined, false, "inactive"],
    ["unrecognized", "PAUSED", true, "active"],
    ["unrecognized", "PAUSED", false, "inactive"],
  ])(
    "falls back to enabled when state is %s",
    (_case, state, enabled, expected) => {
      // Arrange — older responses omit state, and newer backends may add
      // values this client does not know yet.
      const automation = { state, enabled };

      // Act
      const lifecycle = getAutomationLifecycleState(automation);

      // Assert
      expect(lifecycle).toBe(expected);
    },
  );
});

describe("isDraftAutomation", () => {
  it("is true only for the DRAFT state", () => {
    // Arrange
    const draft = { state: AUTOMATION_STATE_DRAFT, enabled: false };
    const active = { state: AUTOMATION_STATE_ACTIVE, enabled: true };
    const inactive = { state: AUTOMATION_STATE_INACTIVE, enabled: false };

    // Act & Assert
    expect(isDraftAutomation(draft)).toBe(true);
    expect(isDraftAutomation(active)).toBe(false);
    expect(isDraftAutomation(inactive)).toBe(false);
  });
});

describe("isKeepAliveForced", () => {
  it.each<[string, { type: string; destination?: string }, boolean]>([
    [
      "an event trigger that continues a conversation",
      { type: "event", destination: CONTINUE_CONVERSATION_DESTINATION },
      true,
    ],
    [
      "an event trigger that dispatches a run",
      { type: "event", destination: "dispatch_run" },
      false,
    ],
    ["an event trigger with no destination", { type: "event" }, false],
    [
      "a schedule trigger, even with a continue destination",
      { type: "cron", destination: CONTINUE_CONVERSATION_DESTINATION },
      false,
    ],
  ])("returns the right verdict for %s", (_case, trigger, expected) => {
    // Arrange
    const automation = { trigger };

    // Act
    const forced = isKeepAliveForced(automation);

    // Assert
    expect(forced).toBe(expected);
  });
});
