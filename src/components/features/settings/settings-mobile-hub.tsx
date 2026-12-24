import { useTranslation } from "react-i18next";
import { Typography } from "#/ui/typography";
import { I18nKey } from "#/i18n/declaration";
import { SettingsNavRenderedItem } from "#/hooks/use-settings-nav-items";
import { useSettingsNavSearch } from "#/hooks/use-settings-nav-search";
import { AgentCanvasUpdateCard } from "#/components/features/settings/agent-canvas-update-card";
import { BackendSyncedSettingsBadge } from "#/components/features/settings/backend-synced-settings-badge";
import { CloudSettingsLink } from "#/components/features/settings/cloud-settings-link";
import { IntegrationsSettingsLink } from "#/components/features/settings/integrations-settings-link";
import { SettingsNavDivider } from "./settings-nav-divider";
import { SettingsNavHeader } from "./settings-nav-header";
import { SettingsNavLink } from "./settings-nav-link";
import { SettingsSearchInput } from "./settings-search";

interface SettingsMobileHubProps {
  navigationItems: SettingsNavRenderedItem[];
}

export function SettingsMobileHub({ navigationItems }: SettingsMobileHubProps) {
  const { t } = useTranslation("openhands");

  const { query, setQuery, visibleItems, isSearching } =
    useSettingsNavSearch(navigationItems);
  const navItems = visibleItems.filter(
    (item): item is Extract<SettingsNavRenderedItem, { type: "item" }> =>
      item.type === "item",
  );

  return (
    <div
      data-testid="settings-mobile-hub"
      className="flex flex-col gap-4 px-4 py-2 lg:hidden"
    >
      <Typography.H2>{t(I18nKey.SETTINGS$TITLE)}</Typography.H2>
      <SettingsSearchInput value={query} onChange={setQuery} />
      <nav className="flex flex-col gap-0.5">
        {visibleItems.map((renderedItem, index) => {
          if (renderedItem.type === "header") {
            return (
              <SettingsNavHeader
                key={`header-${renderedItem.text}`}
                text={renderedItem.text}
                className="px-2.5 pt-3 pb-1 first:pt-0"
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
          navItems.length === 0 ? (
            <p className="px-2.5 py-2 text-sm text-muted">
              {t(I18nKey.SETTINGS$SEARCH_NO_RESULTS)}
            </p>
          ) : null
        ) : (
          <>
            <IntegrationsSettingsLink />
            <CloudSettingsLink />
          </>
        )}
      </nav>
      <AgentCanvasUpdateCard />
      <div className="pt-1">
        <BackendSyncedSettingsBadge />
      </div>
    </div>
  );
}
