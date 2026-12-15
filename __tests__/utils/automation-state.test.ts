import { describe, expect, it } from "vitest";
import type { Automation, AutomationTrigger } from "#/types/automation";
import {
  AUTOMATION_STATE_ACTIVE,
  AUTOMATION_STATE_DRAFT,
  AUTOMATION_STATE_INACTIVE,
  getAutomationLifecycleState,
  isDraftAutomation,
  isKeepAliveForced,
} from "#/utils/automation-state";

type StateSource = Pick<Automation, "enabled" | "state">;

const withState = (state: string | null | undefined, enabled = true) =>
  ({ enabled, state }) as StateSource;

const withTrigger = (trigger: AutomationTrigger) =>
  ({ trigger }) as Pick<Automation, "trigger">;

describe("getAutomationLifecycleState", () => {
  it("prefers the backend state over the deprecated enabled flag", () => {
    expect(getAutomationLifecycleState(withState(AUTOMATION_STATE_DRAFT))).toBe(
      "draft",
    );
    expect(
      getAutomationLifecycleState(withState(AUTOMATION_STATE_ACTIVE, false)),
    ).toBe("active");
    expect(
      getAutomationLifecycleState(withState(AUTOMATION_STATE_INACTIVE, true)),
    ).toBe("inactive");
  });

  it("falls back to enabled when the state is missing", () => {
    expect(getAutomationLifecycleState(withState(undefined))).toBe("active");
    expect(getAutomationLifecycleState(withState(null, false))).toBe(
      "inactive",
    );
  });

  it("falls back to enabled for a state it does not recognize", () => {
    expect(getAutomationLifecycleState(withState("PAUSED"))).toBe("active");
    expect(getAutomationLifecycleState(withState("", false))).toBe("inactive");
  });
});

describe("isDraftAutomation", () => {
  it("is true only for the draft state", () => {
    expect(isDraftAutomation(withState(AUTOMATION_STATE_DRAFT))).toBe(true);
    expect(isDraftAutomation(withState(AUTOMATION_STATE_ACTIVE))).toBe(false);
    expect(isDraftAutomation(withState(undefined, false))).toBe(false);
  });
});

describe("isKeepAliveForced", () => {
  it("forces keep-alive for event triggers that continue a conversation", () => {
    expect(
      isKeepAliveForced(
        withTrigger({
          type: "event",
          source: "github",
          destination: "continue_conversation",
        }),
      ),
    ).toBe(true);
  });

  it("does not force keep-alive for a dispatch_run event trigger", () => {
    expect(
      isKeepAliveForced(
        withTrigger({
          type: "event",
          source: "github",
          destination: "dispatch_run",
        }),
      ),
    ).toBe(false);
  });

  it("does not force keep-alive for an event trigger with no destination", () => {
    expect(isKeepAliveForced(withTrigger({ type: "event" }))).toBe(false);
  });

  it("does not force keep-alive for a schedule trigger", () => {
    expect(
      isKeepAliveForced(
        withTrigger({
          type: "cron",
          schedule: "0 9 * * *",
          destination: "continue_conversation",
        }),
      ),
    ).toBe(false);
  });
});
