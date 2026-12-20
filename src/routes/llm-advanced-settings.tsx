import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { I18nKey } from "#/i18n/declaration";
import { LlmSettingsScreen } from "./llm-settings";

export default function LlmAdvancedSettingsRoute() {
  const { t } = useTranslation("openhands");

  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/settings/app#llm"
        data-testid="llm-advanced-back"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted underline-offset-4 hover:text-foreground hover:underline"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        {t(I18nKey.PANUPHAN$BACK_TO_SIMPLE)}
      </Link>
      <LlmSettingsScreen advancedOnly />
    </div>
  );
}
