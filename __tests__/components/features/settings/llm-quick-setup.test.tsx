import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LlmQuickSetup } from "#/components/features/settings/llm-settings/llm-quick-setup";
import { renderWithProviders } from "../../../../test-utils";

const saveSettings = vi.fn();
const settingsState: {
  llm_model: string;
  llm_api_key_set: boolean;
} = { llm_model: "openhands/glm-5.2", llm_api_key_set: false };
const backendState: { kind: "local" | "cloud" } = { kind: "local" };

vi.mock("#/hooks/mutation/use-save-settings", () => ({
  useSaveSettings: () => ({ mutate: saveSettings, isPending: false }),
}));

vi.mock("#/hooks/query/use-settings", () => ({
  useSettings: () => ({ data: settingsState }),
}));

vi.mock("#/hooks/query/use-search-providers", () => ({
  useSearchProviders: () => ({
    data: [
      { name: "openhands", verified: true },
      { name: "openai", verified: true },
      { name: "anthropic", verified: true },
    ],
  }),
}));

vi.mock("#/hooks/query/use-provider-models", () => ({
  useProviderModels: (provider: string | null) => ({
    data:
      provider === "openai"
        ? [{ name: "gpt-5.6-sol", verified: true, free: false, default: true }]
        : [
            {
              name: "glm-5.2",
              verified: true,
              free: true,
              default: true,
            },
          ],
    isLoading: false,
  }),
}));

vi.mock("#/contexts/active-backend-context", () => ({
  useActiveBackend: () => ({ backend: backendState }),
}));

const renderSetup = () =>
  renderWithProviders(
    <MemoryRouter>
      <LlmQuickSetup />
    </MemoryRouter>,
  );

describe("LlmQuickSetup", () => {
  beforeEach(() => {
    saveSettings.mockReset();
    saveSettings.mockImplementation((_payload, options) => {
      options?.onSuccess?.();
    });
    settingsState.llm_model = "openhands/glm-5.2";
    settingsState.llm_api_key_set = false;
    backendState.kind = "local";
  });

  it("shows the provider cards with the current model preselected", () => {
    renderSetup();

    expect(screen.getByTestId("llm-provider-card-openhands")).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByTestId("llm-provider-card-openai")).toHaveAttribute(
      "aria-checked",
      "false",
    );
    expect(screen.getByTestId("llm-quick-model")).toHaveValue("glm-5.2");
  });

  it("saves the chosen provider, model, and key in one step", async () => {
    const user = userEvent.setup();
    renderSetup();

    await user.click(screen.getByTestId("llm-provider-card-openai"));
    await waitFor(() =>
      expect(screen.getByTestId("llm-quick-model")).toHaveValue("gpt-5.6-sol"),
    );

    await user.type(screen.getByTestId("llm-quick-api-key"), "sk-test");
    await user.click(screen.getByTestId("llm-quick-save"));

    expect(saveSettings).toHaveBeenCalledWith(
      {
        agent_settings_diff: {
          llm: {
            model: "gpt-5.6-sol",
            auth_type: "api_key",
            subscription_vendor: null,
            api_key: "sk-test",
            base_url: "",
          },
        },
      },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });

  it("hides the key field for free OpenHands models on a cloud backend", () => {
    backendState.kind = "cloud";
    renderSetup();

    expect(screen.queryByTestId("llm-quick-api-key")).not.toBeInTheDocument();
  });

  it("links to the advanced settings page", () => {
    renderSetup();

    expect(
      screen.getByText("PANUPHAN$ADVANCED_LINK").closest("a"),
    ).toHaveAttribute("href", "/settings/llm/advanced");
  });
});
