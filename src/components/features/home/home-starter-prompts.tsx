import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { useConversationStore } from "#/stores/conversation-store";
import { cn } from "#/utils/utils";

const STARTER_PROMPT_KEYS = [
  I18nKey.HOME$STARTER_PROMPT_WEB_PAGE,
  I18nKey.HOME$STARTER_PROMPT_TESTS,
  I18nKey.HOME$STARTER_PROMPT_EXPLAIN,
];

interface HomeStarterPromptsProps {
  disabled?: boolean;
}

/**
 * One-click starting points, kept as quiet text links: an empty composer is a
 * dead end, but a second row of buttons would compete with the launch controls.
 */
export function HomeStarterPrompts({
  disabled = false,
}: HomeStarterPromptsProps) {
  const { t } = useTranslation("openhands");

  return (
    <div
      data-testid="home-starter-prompts"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary"
    >
      <span className="select-none opacity-70">
        {t(I18nKey.HOME$STARTER_PROMPTS_LABEL)}
      </span>
      {STARTER_PROMPT_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          disabled={disabled}
          onClick={() =>
            useConversationStore.getState().setMessageToSend(t(key), "home")
          }
          className={cn(
            "text-left underline decoration-dotted underline-offset-4 transition-colors hover:text-contrast",
            disabled && "cursor-not-allowed opacity-50",
          )}
        >
          {t(key)}
        </button>
      ))}
    </div>
  );
}
