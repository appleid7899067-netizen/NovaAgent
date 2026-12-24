import React from "react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import type { SettingsNavItem } from "#/constants/settings-nav";
import type { SettingsNavRenderedItem } from "#/hooks/use-settings-nav-items";

/**
 * Every term must appear somewhere in the row's label, subline or keywords, so
 * "docker memory" narrows to Runtime instead of matching both words anywhere.
 */
export function matchesSettingsQuery(
  item: SettingsNavItem,
  query: string,
  translate: (key: I18nKey) => string,
): boolean {
  const haystack = [
    translate(item.text as I18nKey),
    translate(item.subtitle as I18nKey),
    ...(item.keywords ?? []),
  ]
    .join(" ")
    .toLowerCase();

  return query
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

/**
 * Filters the settings rail. While a query is active, headers and dividers are
 * dropped so the list only shows destinations that match.
 */
export function useSettingsNavSearch(items: SettingsNavRenderedItem[]) {
  const { t } = useTranslation("openhands");
  const [query, setQuery] = React.useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const visibleItems = React.useMemo(() => {
    if (!isSearching) return items;
    return items.filter(
      (renderedItem) =>
        renderedItem.type === "item" &&
        matchesSettingsQuery(renderedItem.item, normalizedQuery, t),
    );
  }, [items, isSearching, normalizedQuery, t]);

  const firstMatch = visibleItems.find(
    (renderedItem) => renderedItem.type === "item",
  );

  return {
    query,
    setQuery,
    visibleItems,
    isSearching,
    firstMatchPath: firstMatch?.type === "item" ? firstMatch.item.to : null,
  };
}
