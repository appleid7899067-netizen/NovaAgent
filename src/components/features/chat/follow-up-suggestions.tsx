import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAgentState } from "#/hooks/use-agent-state";
import { I18nKey } from "#/i18n/declaration";
import { useChatFollowUps } from "#/hooks/use-chat-follow-ups";
import { useConversationStore } from "#/stores/conversation-store";
import { AgentState } from "#/types/agent-state";
import { buildFollowUpSuggestions } from "#/utils/follow-up-suggestions";

interface FollowUpSuggestionsProps {
  message: string;
}

/**
 * Chips under the newest reply that put a likely next message in the composer.
 * They read the reply, so they cost nothing and appear the moment it lands.
 */
export function FollowUpSuggestions({ message }: FollowUpSuggestionsProps) {
  const { t } = useTranslation("openhands");
  const enabled = useChatFollowUps();
  const setMessageToSend = useConversationStore(
    (state) => state.setMessageToSend,
  );
  const { curAgentState } = useAgentState();
  const suggestions = useMemo(
    () => buildFollowUpSuggestions(message),
    [message],
  );

  // Only a run in flight suppresses them: a finished reply can be the last
  // message while the conversation is still loading its first status.
  if (!enabled || curAgentState === AgentState.RUNNING) return null;
  if (suggestions.length === 0) return null;

  return (
    <div
      data-testid="chat-follow-ups"
      className="mt-3 flex flex-wrap gap-2"
      aria-label={t(I18nKey.SETTINGS$CHAT_FOLLOW_UPS)}
    >
      {suggestions.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => setMessageToSend(t(key))}
          className="cursor-pointer rounded-full border border-border-input bg-base-secondary px-3.5 py-1.5 text-sm font-normal leading-5 text-content transition-colors hover:bg-surface-raised dark:hover:border-interactive-hover"
        >
          {t(key)}
        </button>
      ))}
    </div>
  );
}
