import { useTranslation } from "react-i18next";
import { SettingsSwitch } from "#/components/features/settings/settings-switch";
import { useChatFollowUps } from "#/hooks/use-chat-follow-ups";
import { I18nKey } from "#/i18n/declaration";
import { setChatFollowUps } from "#/utils/chat-follow-ups";

export function ChatFollowUpsSwitch() {
  const { t } = useTranslation("openhands");
  const isEnabled = useChatFollowUps();

  return (
    <SettingsSwitch
      testId="chat-follow-ups-switch"
      isToggled={isEnabled}
      onToggle={setChatFollowUps}
    >
      {t(I18nKey.SETTINGS$CHAT_FOLLOW_UPS)}
    </SettingsSwitch>
  );
}
