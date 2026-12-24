import React from "react";
import {
  readPersistedChatFollowUps,
  subscribeChatFollowUps,
} from "#/utils/chat-follow-ups";

/** Whether the chat offers follow-up questions under the latest reply. */
export function useChatFollowUps(): boolean {
  return React.useSyncExternalStore(
    subscribeChatFollowUps,
    readPersistedChatFollowUps,
    () => true,
  );
}
