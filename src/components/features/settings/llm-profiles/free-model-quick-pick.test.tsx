import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { LLMModel } from "#/api/config-service/config-service.types";
import { useProviderModels } from "#/hooks/query/use-provider-models";
import { FreeModelQuickPick } from "./free-model-quick-pick";

vi.mock("#/hooks/query/use-provider-models", () => ({
  useProviderModels: vi.fn(),
}));

// The chip lists draw from two query hooks of their own; the OpenHands half is
// what these cases assert, so the other two stay empty and provider-free.
vi.mock("#/hooks/query/use-search-providers", () => ({
  useSearchProviders: () => ({ data: [] }),
}));

vi.mock("#/hooks/query/use-openrouter-free-models", () => ({
  useOpenRouterFreeModels: () => ({ data: [] }),
}));

const useTranslationMock = vi.hoisted(() => () => ({
  t: (k: string) => k,
}));

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-i18next")>()),
  useTranslation: useTranslationMock,
}));

function model(name: string, flags: Partial<LLMModel> = {}): LLMModel {
  return {
    provider: "openhands",
    name,
    verified: true,
    free: false,
    default: false,
    ...flags,
  };
}

function mockModels(models: LLMModel[]) {
  vi.mocked(useProviderModels).mockReturnValue({
    data: models,
    isLoading: false,
  } as unknown as ReturnType<typeof useProviderModels>);
}

const chipNames = () =>
  screen
    .queryAllByTestId(/^free-model-chip-/)
    .map((chip) =>
      chip.getAttribute("data-testid")?.replace("free-model-chip-", ""),
    );

describe("FreeModelQuickPick", () => {
  it("offers only free models, never a paid default", () => {
    mockModels([
      model("glm-5.2", { free: true }),
      model("gpt-4o", { default: true }),
    ]);

    render(<FreeModelQuickPick onSelect={vi.fn()} />);

    expect(chipNames()).toEqual(["openhands/glm-5.2"]);
  });

  it("puts the default free model first", () => {
    mockModels([
      model("aaa-model", { free: true }),
      model("zzz-model", { free: true, default: true }),
    ]);

    render(<FreeModelQuickPick onSelect={vi.fn()} />);

    expect(chipNames()).toEqual(["openhands/zzz-model", "openhands/aaa-model"]);
  });

  it("falls back to shipped ids only when the server lists them", () => {
    mockModels([model("qwen3-coder"), model("unknown-model")]);

    render(<FreeModelQuickPick onSelect={vi.fn()} />);

    expect(chipNames()).toEqual(["openhands/qwen3-coder"]);
  });

  it("renders nothing when no free model is known", () => {
    mockModels([model("gpt-4o", { default: true })]);

    render(<FreeModelQuickPick onSelect={vi.fn()} />);

    expect(
      screen.queryByTestId("free-model-quick-pick"),
    ).not.toBeInTheDocument();
  });

  it("selects the provider-qualified model id", async () => {
    const onSelect = vi.fn();
    mockModels([model("glm-5.2", { free: true })]);

    render(<FreeModelQuickPick onSelect={onSelect} />);
    await userEvent.click(
      screen.getByTestId("free-model-chip-openhands/glm-5.2"),
    );

    expect(onSelect).toHaveBeenCalledWith("openhands/glm-5.2");
  });

  it("marks the active model and disables every chip when asked", () => {
    mockModels([model("glm-5.2", { free: true })]);
    const { rerender } = render(
      <FreeModelQuickPick
        currentModel="openhands/glm-5.2"
        onSelect={vi.fn()}
      />,
    );

    const chip = screen.getByTestId("free-model-chip-openhands/glm-5.2");
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(chip).toBeEnabled();

    rerender(
      <FreeModelQuickPick
        currentModel="openhands/glm-5.2"
        isDisabled
        onSelect={vi.fn()}
      />,
    );

    expect(
      screen.getByTestId("free-model-chip-openhands/glm-5.2"),
    ).toBeDisabled();
  });
});
