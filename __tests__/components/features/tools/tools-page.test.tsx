import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToolsPage } from "#/components/features/tools/tools-page";

const mockCatalog = vi.fn();

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
  }),
}));

vi.mock("#/hooks/query/use-tool-catalog", () => ({
  useToolCatalog: () => mockCatalog(),
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <ToolsPage />
    </MemoryRouter>,
  );

const tool = (
  name: string,
  inDefaultSet: boolean,
  usable = true,
): {
  name: string;
  description: string;
  user_selectable: boolean;
  usable: boolean;
  in_default_set: boolean;
} => ({
  name,
  description: `${name} description`,
  user_selectable: true,
  usable,
  in_default_set: inDefaultSet,
});

describe("ToolsPage", () => {
  beforeEach(() => {
    mockCatalog.mockReturnValue({
      data: [tool("terminal", true), tool("grep", false)],
      isLoading: false,
      isError: false,
    });
  });

  it("lists every tool the backend reports", () => {
    renderPage();

    expect(screen.getByTestId("tools-page")).toBeInTheDocument();
    expect(screen.getAllByTestId("tool-row")).toHaveLength(2);
    expect(screen.getByText("terminal")).toBeInTheDocument();
    expect(screen.getByText("grep")).toBeInTheDocument();
  });

  it("marks only the default-set tools as default", () => {
    renderPage();

    const terminal = screen.getByText("terminal").closest("li");
    const grep = screen.getByText("grep").closest("li");

    expect(terminal?.textContent).toContain("TOOLS$DEFAULT_BADGE");
    expect(grep?.textContent).not.toContain("TOOLS$DEFAULT_BADGE");
  });

  it("flags a tool the backend cannot run", () => {
    mockCatalog.mockReturnValue({
      data: [tool("terminal", true), tool("browser", false, false)],
      isLoading: false,
      isError: false,
    });

    renderPage();

    expect(screen.getByText("browser").closest("li")?.textContent).toContain(
      "TOOLS$UNAVAILABLE_BADGE",
    );
  });

  it("says so when the backend reports nothing or fails", () => {
    mockCatalog.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });
    const { unmount } = renderPage();
    expect(screen.getByText("TOOLS$EMPTY")).toBeInTheDocument();
    unmount();

    mockCatalog.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    });
    renderPage();
    expect(screen.getByText("TOOLS$ERROR")).toBeInTheDocument();
  });
});
