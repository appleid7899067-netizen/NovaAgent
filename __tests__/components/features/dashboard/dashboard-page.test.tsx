import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardPage } from "#/components/features/dashboard/dashboard-page";

const mockConversations = vi.fn();
const mockAutomations = vi.fn();
const mockRunStates = vi.fn();
const mockSettings = vi.fn();
const mockHealth = vi.fn();

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
  }),
}));

vi.mock("#/contexts/active-backend-context", () => ({
  useActiveBackend: () => ({
    backend: { id: "local-1", name: "Local QA", kind: "local" },
    orgId: null,
  }),
}));

vi.mock("#/hooks/query/use-paginated-conversations", () => ({
  usePaginatedConversations: () => mockConversations(),
}));

vi.mock("#/hooks/query/use-automations", () => ({
  useAutomations: () => mockAutomations(),
}));

vi.mock("#/hooks/query/use-latest-automation-runs", () => ({
  useLatestAutomationRuns: () => mockRunStates(),
}));

vi.mock("#/hooks/query/use-settings", () => ({
  useSettings: () => mockSettings(),
}));

vi.mock("#/hooks/query/use-backends-health", () => ({
  useBackendsHealth: () => mockHealth(),
}));

const conversation = (
  id: string,
  status: string | null,
  updatedAt: string,
  title = id,
) => ({
  id,
  title,
  execution_status: status,
  updated_at: updatedAt,
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );

describe("DashboardPage", () => {
  beforeEach(() => {
    mockConversations.mockReturnValue({ data: { pages: [{ items: [] }] } });
    mockAutomations.mockReturnValue({ data: { automations: [] } });
    mockRunStates.mockReturnValue(new Map());
    mockSettings.mockReturnValue({ data: { llm_model: null } });
    mockHealth.mockReturnValue({
      "local-1": { isConnected: true, consecutiveFailures: 0 },
    });
  });

  it("lists the work that is running and the recent work", () => {
    mockConversations.mockReturnValue({
      data: {
        pages: [
          {
            items: [
              conversation("a", "running", "2026-12-15T10:00:00Z", "Build"),
              conversation("b", "finished", "2026-12-14T10:00:00Z", "Old"),
            ],
          },
        ],
      },
    });

    renderPage();

    expect(screen.getByTestId("dashboard-page")).toBeInTheDocument();
    // The running conversation is listed as working now *and* as recent work;
    // the finished one only counts as recent.
    expect(screen.getAllByText("Build")).toHaveLength(2);
    expect(screen.getAllByText("Old")).toHaveLength(1);
  });

  it("shows the empty states when there is nothing to report", () => {
    renderPage();

    expect(screen.getByText("DASHBOARD$RUNNING_EMPTY")).toBeInTheDocument();
    expect(screen.getByText("DASHBOARD$RECENT_EMPTY")).toBeInTheDocument();
    expect(screen.getByText("DASHBOARD$AUTOMATIONS_EMPTY")).toBeInTheDocument();
    expect(screen.getByText("DASHBOARD$MODEL_NONE")).toBeInTheDocument();
  });

  it("reports a backend it cannot reach instead of pretending it is up", () => {
    mockHealth.mockReturnValue({
      "local-1": { isConnected: false, consecutiveFailures: 3 },
    });

    renderPage();

    expect(screen.getByText("DASHBOARD$BACKEND_OFFLINE")).toBeInTheDocument();
  });

  it("shows the model in use and the automation's last run", () => {
    mockAutomations.mockReturnValue({
      data: {
        automations: [{ id: "auto-1", name: "Nightly review", enabled: true }],
      },
    });
    mockRunStates.mockReturnValue(
      new Map([
        [
          "auto-1",
          {
            latestRun: { status: "COMPLETED" },
            isLoading: false,
            isError: false,
          },
        ],
      ]),
    );
    mockSettings.mockReturnValue({
      data: { llm_model: "anthropic/claude-sonnet" },
    });

    renderPage();

    const automationRow = screen.getByText("Nightly review").closest("a");
    expect(automationRow?.textContent).toContain("DASHBOARD$LAST_RUN");
    // The badge must read as translated copy, never the raw run enum.
    expect(automationRow?.textContent).not.toContain("COMPLETED");
    expect(
      screen.getByText('DASHBOARD$BACKEND_NAMED:{"name":"Local QA"}'),
    ).toBeInTheDocument();
  });
});
