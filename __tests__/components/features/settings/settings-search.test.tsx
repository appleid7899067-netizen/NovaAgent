import type { ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { ActiveBackendProvider } from "#/contexts/active-backend-context";
import { NavigationProvider } from "#/context/navigation-context";
import { OSS_NAV_ITEMS } from "#/constants/settings-nav";
import type { SettingsNavRenderedItem } from "#/hooks/use-settings-nav-items";
import { matchesSettingsQuery } from "#/hooks/use-settings-nav-search";
import { SettingsDesktopSidebar } from "#/components/features/settings/settings-desktop-sidebar";
import { SettingsMobileHub } from "#/components/features/settings/settings-mobile-hub";
import { I18nKey } from "#/i18n/declaration";

const navigationItems: SettingsNavRenderedItem[] = OSS_NAV_ITEMS.map(
  (item) => ({ type: "item", item }),
);

const itemFor = (path: string) => {
  const found = OSS_NAV_ITEMS.find((item) => item.to === path);
  if (!found) throw new Error(`missing nav item ${path}`);
  return found;
};

/** Tests render with an empty i18n bundle, so `t()` echoes the key back. */
const identity = (key: I18nKey) => key;

function renderNav(ui: ReactNode) {
  const navigate = vi.fn();
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ActiveBackendProvider>
        <NavigationProvider
          value={{
            currentPath: "/settings/app",
            conversationId: null,
            isNavigating: false,
            navigate,
          }}
        >
          {ui}
        </NavigationProvider>
      </ActiveBackendProvider>
    </QueryClientProvider>,
  );
  return { navigate };
}

describe("matchesSettingsQuery", () => {
  it("matches the translated label", () => {
    const translate = (key: I18nKey) =>
      key === I18nKey.SETTINGS$NAV_RUNTIME ? "Runtime" : key;

    expect(
      matchesSettingsQuery(itemFor("/settings/runtime"), "runt", translate),
    ).toBe(true);
  });

  it("matches keywords the label does not carry", () => {
    expect(
      matchesSettingsQuery(itemFor("/settings/runtime"), "docker", identity),
    ).toBe(true);
    expect(
      matchesSettingsQuery(itemFor("/settings/app"), "wallpaper", identity),
    ).toBe(true);
  });

  it("matches Thai keywords", () => {
    expect(matchesSettingsQuery(itemFor("/settings/app"), "ธีม", identity)).toBe(
      true,
    );
    expect(
      matchesSettingsQuery(itemFor("/settings/verification"), "ยืนยัน", identity),
    ).toBe(true);
  });

  it("requires every term to match", () => {
    expect(
      matchesSettingsQuery(
        itemFor("/settings/runtime"),
        "docker cpus",
        identity,
      ),
    ).toBe(true);
    expect(
      matchesSettingsQuery(
        itemFor("/settings/runtime"),
        "docker wallpaper",
        identity,
      ),
    ).toBe(false);
  });
});

describe("settings search", () => {
  it("filters the desktop rail down to matching destinations", async () => {
    const user = userEvent.setup();
    renderNav(<SettingsDesktopSidebar navigationItems={navigationItems} />);

    await user.type(screen.getByTestId("settings-search-input"), "docker");

    const rail = screen.getByTestId("settings-navbar-desktop");
    expect(
      within(rail).getByRole("link", { name: /SETTINGS\$NAV_RUNTIME/ }),
    ).toBeInTheDocument();
    expect(
      within(rail).queryByRole("link", { name: /SETTINGS\$NAV_APPLICATION/ }),
    ).not.toBeInTheDocument();
  });

  it("shows the empty state when nothing matches", async () => {
    const user = userEvent.setup();
    renderNav(<SettingsMobileHub navigationItems={navigationItems} />);

    await user.type(screen.getByTestId("settings-search-input"), "zzzz");

    expect(
      screen.getByText(I18nKey.SETTINGS$SEARCH_NO_RESULTS),
    ).toBeInTheDocument();
  });

  it("restores every destination when the query is cleared", async () => {
    const user = userEvent.setup();
    renderNav(<SettingsMobileHub navigationItems={navigationItems} />);

    const input = screen.getByTestId("settings-search-input");
    await user.type(input, "docker");
    await user.clear(input);

    expect(
      screen.getByRole("link", { name: /SETTINGS\$NAV_APPLICATION/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(I18nKey.SETTINGS$SEARCH_NO_RESULTS),
    ).not.toBeInTheDocument();
  });

  it("jumps to the first match on Enter", async () => {
    const user = userEvent.setup();
    const { navigate } = renderNav(
      <SettingsDesktopSidebar navigationItems={navigationItems} />,
    );

    await user.type(
      screen.getByTestId("settings-search-input"),
      "docker{Enter}",
    );

    expect(navigate).toHaveBeenCalledWith("/settings/runtime");
  });

  it("clears the query with the clear button", async () => {
    const user = userEvent.setup();
    renderNav(<SettingsMobileHub navigationItems={navigationItems} />);

    const input = screen.getByTestId("settings-search-input");
    await user.type(input, "docker");
    await user.click(
      screen.getByRole("button", { name: I18nKey.MCP$SEARCH_CLEAR }),
    );

    expect(input).toHaveValue("");
  });

  it("clears the query on Escape", async () => {
    const user = userEvent.setup();
    renderNav(<SettingsMobileHub navigationItems={navigationItems} />);

    const input = screen.getByTestId("settings-search-input");
    await user.type(input, "docker{Escape}");

    expect(input).toHaveValue("");
  });
});

describe("settings nav keywords", () => {
  it("gives every destination at least one keyword", () => {
    for (const item of OSS_NAV_ITEMS) {
      expect(item.keywords?.length ?? 0, item.to).toBeGreaterThan(0);
    }
  });

  it("keeps keywords lower-cased so matching stays case-insensitive", () => {
    for (const item of OSS_NAV_ITEMS) {
      for (const keyword of item.keywords ?? []) {
        expect(keyword, `${item.to}: ${keyword}`).toBe(keyword.toLowerCase());
      }
    }
  });
});
