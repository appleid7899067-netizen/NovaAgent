import { useTranslation } from "react-i18next";
import NovaMark from "#/assets/branding/nova-mark.svg?react";
import { NavigationLink } from "#/components/shared/navigation-link";
import { I18nKey } from "#/i18n/declaration";
import { cn } from "#/utils/utils";

const DEFAULT_MARK_SIZE = 22;

export type NovaMarkButtonProps = {
  className?: string;
  /** Applied to the root `<svg>` so callers can size or recolour the mark. */
  markClassName?: string;
  size?: number;
};

/** The nova mark, linking home. Sits where the product wordmark starts. */
export function NovaMarkButton({
  className,
  markClassName,
  size = DEFAULT_MARK_SIZE,
}: NovaMarkButtonProps = {}) {
  const { t } = useTranslation("openhands");

  return (
    <NavigationLink
      to="/conversations"
      aria-label={t(I18nKey.BRANDING$NOVAAGENT_LOGO)}
      className={cn(className)}
    >
      <NovaMark
        width={size}
        height={size}
        aria-hidden
        className={cn("shrink-0", markClassName)}
      />
    </NavigationLink>
  );
}
