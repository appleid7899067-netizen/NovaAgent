import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FollowUpSuggestions } from "#/components/features/chat/follow-up-suggestions";
import { useConversationStore } from "#/stores/conversation-store";
import { useConversationStateStore } from "#/stores/conversation-state-store";
import { CHAT_FOLLOW_UPS_STORAGE_KEY } from "#/utils/chat-follow-ups";
import { ExecutionStatus } from "#/types/agent-server/core/base/common";
import { renderWithProviders, useParamsMock } from "../../test-utils";

const PROSE_REPLY =
  "Conversation history is stored per backend, so switching backends shows a different list of sessions.";

describe("FollowUpSuggestions", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useConversationStore.setState({ messageToSend: null });
    useConversationStateStore.getState().reset();
    useParamsMock.mockReturnValue({ conversationId: "test-conversation-id" });
  });

  afterEach(() => {
    useConversationStore.setState({ messageToSend: null });
    useConversationStateStore.getState().reset();
  });

  it("offers chips under a finished reply", () => {
    renderWithProviders(<FollowUpSuggestions message={PROSE_REPLY} />);

    expect(screen.getByTestId("chat-follow-ups")).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(3);
  });

  it("puts the chosen follow-up in the composer instead of sending it", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FollowUpSuggestions message={PROSE_REPLY} />);

    await user.click(screen.getAllByRole("button")[0]);

    expect(useConversationStore.getState().messageToSend?.text).toBe(
      "CHAT$FOLLOW_UP_EXPLAIN_MORE",
    );
  });

  it("disappears when the preference is switched off", () => {
    window.localStorage.setItem(CHAT_FOLLOW_UPS_STORAGE_KEY, "off");

    renderWithProviders(<FollowUpSuggestions message={PROSE_REPLY} />);

    expect(screen.queryByTestId("chat-follow-ups")).not.toBeInTheDocument();
  });

  it("stays out of the way while the agent is still running", () => {
    useConversationStateStore
      .getState()
      .setExecutionStatus("test-conversation-id", ExecutionStatus.RUNNING);

    renderWithProviders(<FollowUpSuggestions message={PROSE_REPLY} />);

    expect(screen.queryByTestId("chat-follow-ups")).not.toBeInTheDocument();
  });

  it("renders nothing for a one-line status reply", () => {
    renderWithProviders(<FollowUpSuggestions message="Done." />);

    expect(screen.queryByTestId("chat-follow-ups")).not.toBeInTheDocument();
  });
});
