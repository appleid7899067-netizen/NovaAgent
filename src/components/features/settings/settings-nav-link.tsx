import { useTranslation } from "react-i18next";
import { useNavigation } from "#/context/navigation-context";
import { NavigationLink } from "#/components/shared/navigation-link";
import { cn } from "#/utils/utils";
import { I18nKey } from "#/i18n/declaration";
import { SettingsNavItem } from "#/constants/settings-nav";

/**
 * Consolidated settings rows share one pathname and differ only by hash, so
 * the router's pathname-only active check would light every row at once.
 */
const DEFAULT_CONSOLIDATED_SECTION_HASH = "#application";

function isSettingsRowActive(
  itemTo: string,
  pathname: string,
  hash: string,
): boolean {
  const [targetPath, targetHash] = itemTo.split("#");

  if (targetHash) {
    if (pathname !== targetPath) return false;
    return (hash || DEFAULT_CONSOLIDATED_SECTION_HASH) === `#${targetHash}`;
  }

  return pathname === targetPath || pathname.startsWith(`${targetPath}/`);
}

/**
 * One settings row: quiet by default, a filled pill when active, so the rail
 * reads as a list of destinations rather than a menu of actions.
 */
export function settingsNavRowClassName(isActive: boolean) {
  return cn(
    "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm leading-5",
    "transition-colors duration-150",
    isActive
      ? "bg-tertiary font-medium text-contrast"
      : "text-text-secondary hover:bg-surface-raised hover:text-contrast",
  );
}

export const settingsNavIconSlotClassName =
  "flex size-4 shrink-0 items-center justify-center";

interface SettingsNavLinkProps {
  item: SettingsNavItem;
  onClick?: () => void;
  testId?: string;
  /** Exact-path matching; off by default so child routes keep the row lit. */
  end?: boolean;
}

export function SettingsNavLink({
  item,
  onClick,
  testId,
  end = false,
}: SettingsNavLinkProps) {
  const { t } = useTranslation("openhands");
  const { currentPath, currentHash } = useNavigation();
  const { to, icon, text } = item;
  const isActive = isSettingsRowActive(to, currentPath, currentHash ?? "");

  return (
    <NavigationLink
      end={end}
      to={to}
      active={isActive}
      onClick={onClick}
      data-testid={testId}
      className={settingsNavRowClassName(isActive)}
    >
      <span className={settingsNavIconSlotClassName}>{icon}</span>
      <span className="truncate">{t(text as I18nKey)}</span>
    </NavigationLink>
  );
}
