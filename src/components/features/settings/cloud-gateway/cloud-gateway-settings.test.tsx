import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  CloudGatewayProviderStatus,
  CloudGatewayStatus,
} from "#/api/cloud-gateway/client";

const mocks = vi.hoisted(() => ({
  fetchCloudGatewayStatus: vi.fn(),
  fetchCloudGatewayModels: vi.fn(),
  sendCloudGatewayChat: vi.fn(),
  readCloudGatewayToken: vi.fn<() => string>(() => ""),
  writeCloudGatewayToken: vi.fn(),
}));

vi.mock("#/api/cloud-gateway/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("#/api/cloud-gateway/client")>()),
  fetchCloudGatewayStatus: mocks.fetchCloudGatewayStatus,
  fetchCloudGatewayModels: mocks.fetchCloudGatewayModels,
  sendCloudGatewayChat: mocks.sendCloudGatewayChat,
  readCloudGatewayToken: mocks.readCloudGatewayToken,
  writeCloudGatewayToken: mocks.writeCloudGatewayToken,
}));

import { CloudGatewayError } from "#/api/cloud-gateway/client";
import { CloudGatewaySettings } from "./cloud-gateway-settings";

function provider(
  overrides: Partial<CloudGatewayProviderStatus> & {
    id: CloudGatewayProviderStatus["id"];
    name: string;
  },
): CloudGatewayProviderStatus {
  return {
    category: "hosted",
    supportsModelListing: true,
    supportsChat: true,
    requiresBaseUrl: false,
    apiKeyEnvKey: "CLOUD_GATEWAY_TEST_API_KEY",
    baseUrlEnvKey: "CLOUD_GATEWAY_TEST_BASE_URL",
    fallbackApiKeyEnvKeys: [],
    baseUrl: null,
    baseUrlOverridden: false,
    configured: false,
    ...overrides,
  };
}

function status(
  overrides: Partial<CloudGatewayStatus> = {},
): CloudGatewayStatus {
  return {
    health: {
      ok: true,
      service: "cloud-gateway-proxy",
      authRequired: false,
      configuredProviders: ["openai"],
    },
    providers: [
      provider({
        id: "openai",
        name: "OpenAI",
        configured: true,
        baseUrl: "https://api.openai.com/v1",
        apiKeyEnvKey: "CLOUD_GATEWAY_OPENAI_API_KEY",
      }),
      provider({
        id: "google",
        name: "Google Gemini",
        apiKeyEnvKey: "CLOUD_GATEWAY_GOOGLE_API_KEY",
      }),
      provider({
        id: "cow",
        name: "CowAgent",
        category: "runtime",
        supportsModelListing: false,
        supportsChat: false,
        configured: false,
      }),
    ],
    ...overrides,
  };
}

function renderSettings() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <CloudGatewaySettings />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mocks.fetchCloudGatewayStatus.mockReset();
  mocks.fetchCloudGatewayModels.mockReset();
  mocks.sendCloudGatewayChat.mockReset();
  mocks.readCloudGatewayToken.mockReset();
  mocks.readCloudGatewayToken.mockReturnValue("");
  mocks.writeCloudGatewayToken.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("CloudGatewaySettings", () => {
  it("shows provider readiness, loads models and routes a test prompt", async () => {
    mocks.fetchCloudGatewayStatus.mockResolvedValue(status());
    mocks.fetchCloudGatewayModels.mockResolvedValue([
      {
        id: "gpt-5",
        name: "GPT-5",
        provider: "openai",
        capabilities: ["chat"],
      },
    ]);
    mocks.sendCloudGatewayChat.mockResolvedValue({
      text: "hello from the gateway",
      provider: "openai",
      model: "gpt-5-2026",
      requestedModel: "gpt-5",
      candidateId: "openai:gpt-5",
      finishReason: null,
      attempted: [{ provider: "openai", model: "gpt-5", ok: true }],
    });

    renderSettings();

    expect(
      await screen.findByText("CLOUD_GATEWAY$PROVIDERS_TITLE"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("cloud-gateway-provider-openai"),
    ).toHaveTextContent("CLOUD_GATEWAY$PROVIDER_READY");
    const googleCard = screen.getByTestId("cloud-gateway-provider-google");
    expect(googleCard).toHaveTextContent("CLOUD_GATEWAY$PROVIDER_NOT_READY");
    expect(googleCard).toHaveTextContent("CLOUD_GATEWAY_GOOGLE_API_KEY");
    expect(screen.getByTestId("cloud-gateway-provider-cow")).toHaveTextContent(
      "CLOUD_GATEWAY$PROVIDER_RUNTIME",
    );

    // No models loaded yet: the route tester prompts the user to load some.
    expect(
      screen.getByText("CLOUD_GATEWAY$TEST_MODEL_EMPTY"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("CLOUD_GATEWAY$PROVIDER_LOAD_MODELS"));

    expect(await screen.findByText("gpt-5")).toBeInTheDocument();
    expect(mocks.fetchCloudGatewayModels).toHaveBeenCalledWith(
      "openai",
      expect.any(AbortSignal),
    );
    expect(
      screen.getByText("CLOUD_GATEWAY$PROVIDER_MODELS_COUNT"),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("CLOUD_GATEWAY$TEST_MODEL_LABEL"), {
      target: { value: "openai:gpt-5" },
    });
    fireEvent.change(screen.getByLabelText("CLOUD_GATEWAY$TEST_PROMPT_LABEL"), {
      target: { value: "say hello" },
    });
    fireEvent.click(screen.getByText("CLOUD_GATEWAY$TEST_SEND"));

    await waitFor(() => {
      expect(mocks.sendCloudGatewayChat).toHaveBeenCalledTimes(1);
    });
    const [request] = mocks.sendCloudGatewayChat.mock.calls[0];
    expect(request).toMatchObject({
      messages: [{ role: "user", content: "say hello" }],
      maxAttempts: 3,
      candidates: [
        {
          provider: "openai",
          model: "gpt-5",
          priority: 0,
          capabilities: ["chat"],
        },
      ],
    });

    const result = await screen.findByTestId("cloud-gateway-test-result");
    expect(result).toHaveTextContent("hello from the gateway");
    expect(result).toHaveTextContent("CLOUD_GATEWAY$TEST_ANSWERED_BY");
  });

  it("asks for the access token when the proxy rejects the request", async () => {
    mocks.fetchCloudGatewayStatus
      .mockRejectedValueOnce(
        new CloudGatewayError(
          401,
          "unauthorized",
          "Cloud Gateway requires an access token.",
        ),
      )
      .mockResolvedValueOnce(status());

    renderSettings();

    expect(
      await screen.findByText("CLOUD_GATEWAY$TOKEN_REQUIRED"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("CLOUD_GATEWAY$PROVIDERS_TITLE"),
    ).not.toBeInTheDocument();

    fireEvent.change(
      screen.getByPlaceholderText("CLOUD_GATEWAY$TOKEN_PLACEHOLDER"),
      { target: { value: "gateway-secret" } },
    );
    fireEvent.click(screen.getByText("CLOUD_GATEWAY$TOKEN_SAVE"));

    await waitFor(() => {
      expect(mocks.writeCloudGatewayToken).toHaveBeenCalledWith(
        "gateway-secret",
      );
    });
    expect(
      await screen.findByText("CLOUD_GATEWAY$PROVIDERS_TITLE"),
    ).toBeInTheDocument();
  });

  it("explains how to enable a disabled proxy", async () => {
    mocks.fetchCloudGatewayStatus.mockRejectedValue(
      new CloudGatewayError(
        503,
        "gateway_disabled",
        "Cloud Gateway proxy is disabled on this server.",
      ),
    );

    renderSettings();

    expect(
      await screen.findByText("CLOUD_GATEWAY$DISABLED"),
    ).toBeInTheDocument();
    expect(screen.getByText("CLOUD_GATEWAY$DISABLED_HINT")).toBeInTheDocument();
    expect(screen.getByText("CLOUD_GATEWAY$TOKEN_SAVE")).toBeInTheDocument();
    expect(
      screen.queryByText("CLOUD_GATEWAY$PROVIDERS_TITLE"),
    ).not.toBeInTheDocument();
  });

  it("hides the route tester when no provider is ready", async () => {
    mocks.fetchCloudGatewayStatus.mockResolvedValue(
      status({
        health: {
          ok: true,
          service: "cloud-gateway-proxy",
          authRequired: false,
          configuredProviders: [],
        },
        providers: [
          provider({
            id: "google",
            name: "Google Gemini",
            apiKeyEnvKey: "CLOUD_GATEWAY_GOOGLE_API_KEY",
          }),
        ],
      }),
    );

    renderSettings();

    expect(
      await screen.findByText("CLOUD_GATEWAY$PROVIDERS_TITLE"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("CLOUD_GATEWAY$TEST_TITLE"),
    ).not.toBeInTheDocument();
  });
});
