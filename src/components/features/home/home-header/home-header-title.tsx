import { useTranslation } from "react-i18next";
import NovaMark from "#/assets/branding/nova-mark.svg?react";
import { MAIN_BOT } from "#/constants/bot";
import { Typography } from "#/ui/typography";
import { I18nKey } from "#/i18n/declaration";

export function HomeHeaderTitle() {
  const { t } = useTranslation("openhands");

  return (
    <div className="flex w-full flex-col items-center gap-2 py-2">
      <div
        data-testid="home-bot-identity"
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pl-2 pr-3"
      >
        <NovaMark width={16} height={16} aria-hidden className="shrink-0" />
        <span className="text-sm font-semibold text-content">
          {MAIN_BOT.name}
        </span>
      </div>
      <p
        data-testid="home-bot-greeting"
        className="max-w-xl text-balance text-center text-sm text-text-tertiary"
      >
        {t(I18nKey.BOT$PANU_AI_GREETING)}
      </p>
      <Typography.H1 className="w-full text-center leading-normal">
        {t(I18nKey.HOME$WHAT_TO_WORK_ON)}
      </Typography.H1>
      <p
        data-testid="home-header-subtitle"
        className="text-center text-text-tertiary"
      >
        {t(I18nKey.HOME$ENGINEERING_TASKS_SUBHEADER)}
      </p>
    </div>
  );
}
