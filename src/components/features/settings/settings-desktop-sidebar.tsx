import { CompactSectionNavigation } from "#/components/shared/compact-section-navigation";
import { useNavigation } from "#/context/navigation-context";
import { useTranslation } from "react-i18next";
import { cn } from "#/utils/utils";
import { Typography } from "#/ui/typography";
import { I18nKey } from "#/i18n/declaration";
import { SettingsNavRenderedItem } from "#/hooks/use-settings-nav-items";
import { useSettingsNavSearch } from "#/hooks/use-settings-nav-search";
import { AgentCanvasUpdateCard } from "#/components/features/settings/agent-canvas-update-card";
import { BackendSyncedSettingsBadge } from "#/components/features/settings/backend-synced-settings-badge";
import { CloudSettingsLink } from "#/components/features/settings/cloud-settings-link";
import { IntegrationsSettingsLink } from "#/components/features/settings/integrations-settings-link";
import { SettingsNavLink } from "./settings-nav-link";
import { SettingsNavHeader } from "./settings-nav-header";
import { SettingsNavDivider } from "./settings-nav-divider";
import { SettingsSearchInput } from "./settings-search";
import { ProfileChip } from "./profile-chip";

interface SettingsDesktopSidebarProps {
  navigationItems: SettingsNavRenderedItem[];
}

/**
 * Desktop sidebar — sibling of the scrolling main column (same pattern as
 * {@link ExtensionsNavigation}). Mobile drawer stays `position: fixed` outside
 * this row in the layout.
 */
export function SettingsDesktopSidebar({
  navigationItems,
}: SettingsDesktopSidebarProps) {
  const { t } = useTranslation("openhands");

  return (
    <aside
      data-testid="settings-navbar-desktop"
      className={cn(
        "hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:gap-3",
        "lg:sticky lg:top-8 lg:self-start lg:pl-8",
      )}
    >
      <ProfileChip />
      <Typography.Text className="px-2.5 text-base font-semibold leading-6 text-contrast">
        {t(I18nKey.SETTINGS$TITLE)}
      </Typography.Text>
      <SettingsNavigationLinks navigationItems={navigationItems} />
      <div className="flex flex-col gap-2 px-1 pt-2">
        <AgentCanvasUpdateCard />
      </div>
      <div className="px-1 pt-1">
        <BackendSyncedSettingsBadge />
      </div>
    </aside>
  );
}

function SettingsNavigationLinks({
  navigationItems,
}: SettingsDesktopSidebarProps) {
  const { t } = useTranslation("openhands");
  const { navigate } = useNavigation();
  const { query, setQuery, visibleItems, isSearching, firstMatchPath } =
    useSettingsNavSearch(navigationItems);
  const desktopNavItems = visibleItems.filter(
    (item): item is Extract<SettingsNavRenderedItem, { type: "item" }> =>
      item.type === "item",
  );

  return (
    <div className="flex flex-col gap-0.5">
      <SettingsSearchInput
        value={query}
        onChange={setQuery}
        onSubmit={() => {
          if (firstMatchPath) navigate(firstMatchPath);
        }}
        className="mb-1.5"
      />
      {visibleItems.map((renderedItem, index) => {
        if (renderedItem.type === "header") {
          return (
            <SettingsNavHeader
              key={`header-${renderedItem.text}`}
              text={renderedItem.text}
              className={index === 0 ? "pb-1" : "pt-3 pb-1"}
            />
          );
        }

        if (renderedItem.type === "divider") {
          return <SettingsNavDivider key={`divider-${index}`} />;
        }

        return (
          <SettingsNavLink
            key={renderedItem.item.to}
            item={renderedItem.item}
            testId={`sidebar-settings-${renderedItem.item.to}`}
          />
        );
      })}
      {isSearching ? (
        desktopNavItems.length === 0 ? (
          <p className="px-2.5 py-2 text-sm text-muted">
            {t(I18nKey.SETTINGS$SEARCH_NO_RESULTS)}
          </p>
        ) : null
      ) : (
        <>
          <div className="my-1.5 border-t border-border-subtle" />
          <IntegrationsSettingsLink />
          <CloudSettingsLink />
        </>
      )}
    </div>
  );
}

export function SettingsCompactNavigation({
  navigationItems,
}: SettingsDesktopSidebarProps) {
  const { t } = useTranslation("openhands");
  const { currentPath, currentHash } = useNavigation();
  const currentItem = navigationItems.find((item) => {
    if (item.type !== "item") return false;
    const [targetPath, targetHash] = item.item.to.split("#");
    if (!targetHash) {
      return (
        targetPath === currentPath || currentPath.startsWith(`${targetPath}/`)
      );
    }
    if (targetPath !== currentPath) return false;
    const activeHash = currentHash || "#application";
    return activeHash === `#${targetHash}`;
  });

  return (
    <CompactSectionNavigation
      label={t(I18nKey.SETTINGS$TITLE)}
      currentLabel={
        currentItem?.type === "item"
          ? t(currentItem.item.text as I18nKey)
          : undefined
      }
      testId="settings-compact-navigation"
    >
      <SettingsNavigationLinks navigationItems={navigationItems} />
    </CompactSectionNavigation>
  );
}
