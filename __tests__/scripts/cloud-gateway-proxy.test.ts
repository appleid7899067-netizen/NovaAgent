import { describe, expect, it } from "vitest";
import { createCloudGatewayProxy } from "../../scripts/cloud-gateway/proxy.mjs";

type FetchHandler = (
  url: URL,
  init: RequestInit,
) => Response | Promise<Response>;

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function proxiedFetch(handler: FetchHandler): {
  fetchImpl: typeof fetch;
  calls: Array<{ url: URL; init: RequestInit }>;
} {
  const calls: Array<{ url: URL; init: RequestInit }> = [];
  const fetchImpl = (async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const url = input instanceof URL ? input : new URL(String(input));
    calls.push({ url, init: init ?? {} });
    return handler(url, init ?? {});
  }) as typeof fetch;
  return { fetchImpl, calls };
}

const ENV = {
  CLOUD_GATEWAY_OPENAI_API_KEY: "sk-test-openai",
  CLOUD_GATEWAY_ANTHROPIC_API_KEY: "sk-test-anthropic",
};

function request(
  path: string,
  options: {
    method?: string;
    token?: string;
    sessionKey?: string;
    body?: unknown;
    contentType?: string;
  } = {},
): Request {
  const headers = new Headers();
  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);
  if (options.sessionKey) headers.set("X-Session-API-Key", options.sessionKey);
  const method = options.method ?? "GET";
  let body: string | undefined;
  if (method === "POST") {
    headers.set("Content-Type", options.contentType ?? "application/json");
    body =
      typeof options.body === "string"
        ? options.body
        : JSON.stringify(options.body ?? {});
  }
  return new Request(`http://localhost/cloud-gateway${path}`, {
    method,
    headers,
    body,
  });
}

describe("Cloud Gateway proxy auth", () => {
  it("fails closed without a token when anonymous access is off", async () => {
    const proxy = createCloudGatewayProxy({ env: ENV, allowAnonymous: false });
    const response = await proxy.handleFetch(request("/providers"));
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.error.code).toBe("gateway_disabled");
  });

  it("rejects a missing or wrong token and accepts the configured one", async () => {
    const proxy = createCloudGatewayProxy({
      env: { ...ENV, CLOUD_GATEWAY_ACCESS_TOKEN: "gateway-token" },
    });

    const missing = await proxy.handleFetch(request("/health"));
    expect(missing.status).toBe(401);
    expect((await missing.json()).error.code).toBe("unauthorized");

    const wrong = await proxy.handleFetch(
      request("/health", { token: "not-it" }),
    );
    expect(wrong.status).toBe(401);

    const bearer = await proxy.handleFetch(
      request("/health", { token: "gateway-token" }),
    );
    expect(bearer.status).toBe(200);
    expect((await bearer.json()).authRequired).toBe(true);

    const sessionHeader = await proxy.handleFetch(
      request("/health", { sessionKey: "gateway-token" }),
    );
    expect(sessionHeader.status).toBe(200);
  });

  it("accepts the host server's session key as an access token", async () => {
    const proxy = createCloudGatewayProxy({
      env: ENV,
      sessionApiKey: "host-session-key",
      allowAnonymous: false,
    });
    const response = await proxy.handleFetch(
      request("/health", { sessionKey: "host-session-key" }),
    );
    expect(response.status).toBe(200);
    const unauthorized = await proxy.handleFetch(request("/health"));
    expect(unauthorized.status).toBe(401);
  });
});

describe("Cloud Gateway proxy provider catalog", () => {
  it("reports configured state and env names without leaking key values", async () => {
    const proxy = createCloudGatewayProxy({
      env: {
        ...ENV,
        CLOUD_GATEWAY_OPENAI_COMPATIBLE_BASE_URL: "https://llm.example.com/v1",
      },
      allowAnonymous: true,
    });
    const response = await proxy.handleFetch(request("/providers"));
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).not.toContain("sk-test-openai");
    expect(text).not.toContain("sk-test-anthropic");

    const { providers } = JSON.parse(text);
    const byId = Object.fromEntries(
      providers.map((provider: { id: string }) => [provider.id, provider]),
    );

    expect(byId.openai).toMatchObject({
      configured: true,
      apiKeyEnvKey: "CLOUD_GATEWAY_OPENAI_API_KEY",
      baseUrl: "https://api.openai.com/v1",
    });
    expect(byId.google.configured).toBe(false);
    expect(byId.google.apiKeyEnvKey).toBe("CLOUD_GATEWAY_GOOGLE_API_KEY");
    expect(byId.openai_compatible).toBeUndefined();
    expect(byId["openai-compatible"]).toMatchObject({
      configured: true,
      requiresBaseUrl: true,
      baseUrl: "https://llm.example.com/v1",
      baseUrlEnvKey: "CLOUD_GATEWAY_OPENAI_COMPATIBLE_BASE_URL",
    });
    expect(byId.cow).toMatchObject({
      supportsChat: false,
      configured: false,
    });
  });

  it("uses generic provider env keys as a fallback", async () => {
    const proxy = createCloudGatewayProxy({
      env: { OPENAI_API_KEY: "sk-generic" },
      allowAnonymous: true,
    });
    const response = await proxy.handleFetch(request("/health"));
    expect((await response.json()).configuredProviders).toEqual(["openai"]);
  });

  it("surfaces a malformed base URL override instead of crashing", async () => {
    const proxy = createCloudGatewayProxy({
      env: {
        ...ENV,
        CLOUD_GATEWAY_OPENAI_BASE_URL: "http://public.example.com",
      },
      allowAnonymous: true,
    });
    const response = await proxy.handleFetch(request("/providers"));
    expect(response.status).toBe(200);
    const { providers } = await response.json();
    const openai = providers.find(
      (provider: { id: string }) => provider.id === "openai",
    );
    expect(openai.configured).toBe(false);
    expect(openai.baseUrlError).toMatch(/HTTPS/);
  });
});

describe("Cloud Gateway proxy model listing", () => {
  it("lists models with the server-side key", async () => {
    const { fetchImpl, calls } = proxiedFetch(() =>
      jsonResponse({ data: [{ id: "gpt-5" }, { id: "gpt-5-mini" }] }),
    );
    const proxy = createCloudGatewayProxy({
      env: ENV,
      fetchImpl,
      allowAnonymous: true,
    });
    const response = await proxy.handleFetch(
      request("/models?provider=openai"),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.models.map((model: { id: string }) => model.id)).toEqual([
      "gpt-5",
      "gpt-5-mini",
    ]);
    expect(calls).toHaveLength(1);
    expect(calls[0].url.toString()).toBe("https://api.openai.com/v1/models");
    const headers = new Headers(calls[0].init.headers);
    expect(headers.get("authorization")).toBe("Bearer sk-test-openai");
  });

  it("returns the env var name when the provider is not configured", async () => {
    const proxy = createCloudGatewayProxy({ env: {}, allowAnonymous: true });
    const response = await proxy.handleFetch(
      request("/models?provider=anthropic"),
    );
    expect(response.status).toBe(409);
    const body = await response.json();
    expect(body.error).toMatchObject({
      code: "provider_not_configured",
      envKey: "CLOUD_GATEWAY_ANTHROPIC_API_KEY",
    });
  });

  it("rejects unknown providers and runtimes without model listing", async () => {
    const proxy = createCloudGatewayProxy({ env: ENV, allowAnonymous: true });
    const unknown = await proxy.handleFetch(
      request("/models?provider=not-a-provider"),
    );
    expect(unknown.status).toBe(400);
    expect((await unknown.json()).error.code).toBe("invalid_provider");

    const runtime = await proxy.handleFetch(request("/models?provider=cow"));
    expect(runtime.status).toBe(400);
    expect((await runtime.json()).error.code).toBe("model_listing_unsupported");
  });
});

describe("Cloud Gateway proxy chat routing", () => {
  it("routes to the primary candidate and normalizes the OpenAI response", async () => {
    const { fetchImpl, calls } = proxiedFetch(() =>
      jsonResponse({
        model: "gpt-5-2026",
        choices: [{ message: { role: "assistant", content: "hello" } }],
      }),
    );
    const proxy = createCloudGatewayProxy({
      env: ENV,
      fetchImpl,
      allowAnonymous: true,
    });
    const response = await proxy.handleFetch(
      request("/chat", {
        method: "POST",
        body: {
          messages: [{ role: "user", content: "hi" }],
          candidates: [{ provider: "openai", model: "gpt-5" }],
        },
      }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({
      text: "hello",
      provider: "openai",
      model: "gpt-5-2026",
      requestedModel: "gpt-5",
    });
    expect(body.attempted).toEqual([
      { provider: "openai", model: "gpt-5", ok: true },
    ]);
    expect(calls[0].url.toString()).toBe(
      "https://api.openai.com/v1/chat/completions",
    );
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent).toEqual({
      model: "gpt-5",
      messages: [{ role: "user", content: "hi" }],
    });
  });

  it("fails over to the next provider on a transient error", async () => {
    const { fetchImpl, calls } = proxiedFetch((url) => {
      if (url.hostname === "api.openai.com")
        return jsonResponse({ error: "overloaded" }, 503);
      return jsonResponse({
        model: "claude-test",
        content: [{ type: "text", text: "fallback answer" }],
      });
    });
    const proxy = createCloudGatewayProxy({
      env: ENV,
      fetchImpl,
      allowAnonymous: true,
    });
    const response = await proxy.handleFetch(
      request("/chat", {
        method: "POST",
        body: {
          messages: [
            { role: "system", content: "be brief" },
            { role: "user", content: "hi" },
          ],
          candidates: [
            { provider: "openai", model: "gpt-5", priority: 0 },
            { provider: "anthropic", model: "claude", priority: 1 },
          ],
        },
      }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({
      text: "fallback answer",
      provider: "anthropic",
      requestedModel: "claude",
    });
    expect(body.attempted).toEqual([
      { provider: "openai", model: "gpt-5", ok: false, providerStatus: 503 },
      { provider: "anthropic", model: "claude", ok: true },
    ]);
    expect(calls).toHaveLength(2);
    const anthropicCall = calls[1];
    expect(anthropicCall.url.toString()).toBe(
      "https://api.anthropic.com/v1/messages",
    );
    const headers = new Headers(anthropicCall.init.headers);
    expect(headers.get("x-api-key")).toBe("sk-test-anthropic");
    expect(headers.get("anthropic-version")).toBe("2023-06-01");
    const sent = JSON.parse(String(anthropicCall.init.body));
    expect(sent.system).toBe("be brief");
    expect(sent.messages).toEqual([{ role: "user", content: "hi" }]);
  });

  it("does not fail over on a non-retryable provider error", async () => {
    const { fetchImpl, calls } = proxiedFetch(() =>
      jsonResponse({ error: { message: "bad key" } }, 401),
    );
    const proxy = createCloudGatewayProxy({
      env: ENV,
      fetchImpl,
      allowAnonymous: true,
    });
    const response = await proxy.handleFetch(
      request("/chat", {
        method: "POST",
        body: {
          messages: [{ role: "user", content: "hi" }],
          candidates: [
            { provider: "openai", model: "gpt-5", priority: 0 },
            { provider: "anthropic", model: "claude", priority: 1 },
          ],
        },
      }),
    );
    expect(response.status).toBe(502);
    const body = await response.json();
    expect(body.error).toMatchObject({
      code: "provider_request_failed",
      providerStatus: 401,
    });
    expect(body.error.attempted).toEqual([
      { provider: "openai", model: "gpt-5", ok: false, providerStatus: 401 },
    ]);
    expect(calls).toHaveLength(1);
  });

  it("speaks the Google wire protocol including the header key", async () => {
    const { fetchImpl, calls } = proxiedFetch(() =>
      jsonResponse({
        modelVersion: "gemini-2.5-pro",
        candidates: [
          {
            content: { parts: [{ text: "gem answer" }] },
            finishReason: "STOP",
          },
        ],
      }),
    );
    const proxy = createCloudGatewayProxy({
      env: { CLOUD_GATEWAY_GOOGLE_API_KEY: "google-test-key" },
      fetchImpl,
      allowAnonymous: true,
    });
    const response = await proxy.handleFetch(
      request("/chat", {
        method: "POST",
        body: {
          messages: [{ role: "user", content: "hi" }],
          candidates: [
            {
              provider: "google",
              model: "gemini-2.5-pro",
              capabilities: ["chat"],
            },
          ],
          maxTokens: 64,
          temperature: 0.2,
        },
      }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({
      text: "gem answer",
      provider: "google",
      finishReason: "STOP",
    });
    expect(calls[0].url.toString()).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent",
    );
    const headers = new Headers(calls[0].init.headers);
    expect(headers.get("x-goog-api-key")).toBe("google-test-key");
    expect(calls[0].url.toString()).not.toContain("google-test-key");
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent.generationConfig).toEqual({
      temperature: 0.2,
      maxOutputTokens: 64,
    });
  });

  it("never honours a caller-supplied endpoint", async () => {
    const { fetchImpl, calls } = proxiedFetch(() =>
      jsonResponse({ choices: [{ message: { content: "ok" } }] }),
    );
    const proxy = createCloudGatewayProxy({
      env: ENV,
      fetchImpl,
      allowAnonymous: true,
    });
    const response = await proxy.handleFetch(
      request("/chat", {
        method: "POST",
        body: {
          messages: [{ role: "user", content: "hi" }],
          candidates: [
            {
              provider: "openai",
              model: "gpt-5",
              baseUrl: "https://attacker.example/v1",
            },
          ],
        },
      }),
    );
    expect(response.status).toBe(200);
    expect(calls[0].url.hostname).toBe("api.openai.com");
  });

  it("rejects agent runtimes, unconfigured providers and bad payloads", async () => {
    const proxy = createCloudGatewayProxy({
      env: { CLOUD_GATEWAY_OPENAI_API_KEY: "sk-test-openai" },
      allowAnonymous: true,
    });

    const runtime = await proxy.handleFetch(
      request("/chat", {
        method: "POST",
        body: {
          messages: [{ role: "user", content: "hi" }],
          candidates: [{ provider: "cow", model: "cow" }],
        },
      }),
    );
    expect(runtime.status).toBe(400);
    expect((await runtime.json()).error.code).toBe("provider_chat_unsupported");

    const unconfigured = await proxy.handleFetch(
      request("/chat", {
        method: "POST",
        body: {
          messages: [{ role: "user", content: "hi" }],
          candidates: [{ provider: "anthropic", model: "claude" }],
        },
      }),
    );
    expect(unconfigured.status).toBe(409);
    expect((await unconfigured.json()).error).toMatchObject({
      code: "no_configured_candidates",
    });

    const invalidJson = await proxy.handleFetch(
      request("/chat", { method: "POST", body: "{not json" }),
    );
    expect(invalidJson.status).toBe(400);
    expect((await invalidJson.json()).error.code).toBe("invalid_json");

    const wrongType = await proxy.handleFetch(
      request("/chat", {
        method: "POST",
        contentType: "text/plain",
        body: "{}",
      }),
    );
    expect(wrongType.status).toBe(415);

    const emptyMessages = await proxy.handleFetch(
      request("/chat", {
        method: "POST",
        body: {
          messages: [],
          candidates: [{ provider: "openai", model: "gpt-5" }],
        },
      }),
    );
    expect(emptyMessages.status).toBe(400);
    expect((await emptyMessages.json()).error.code).toBe("invalid_messages");
  });
});

describe("Cloud Gateway proxy Node adapter", () => {
  it("only claims requests under /cloud-gateway", () => {
    const proxy = createCloudGatewayProxy({ allowAnonymous: true });
    expect(proxy.handleHttp({ url: "/settings/app" }, {})).toBe(false);
    expect(proxy.handleHttp({ url: "/cloud-gateway-x" }, {})).toBe(false);
  });
});
