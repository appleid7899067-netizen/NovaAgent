import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sessionKeyMock = vi.hoisted(() => vi.fn<() => string | null>(() => null));

vi.mock("#/api/agent-server-config", () => ({
  getAgentServerSessionApiKey: sessionKeyMock,
}));

import {
  CloudGatewayError,
  fetchCloudGatewayProviders,
  fetchCloudGatewayStatus,
  readCloudGatewayToken,
  sendCloudGatewayChat,
  writeCloudGatewayToken,
} from "#/api/cloud-gateway/client";

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fetchMock = vi.fn();

describe("Cloud Gateway client", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    sessionKeyMock.mockReset();
    sessionKeyMock.mockReturnValue(null);
    vi.stubGlobal("fetch", fetchMock);
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.sessionStorage.clear();
  });

  it("reads the gateway status without any token on a loopback dev server", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          ok: true,
          service: "cloud-gateway-proxy",
          authRequired: false,
          configuredProviders: ["openai"],
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          providers: [{ id: "openai", configured: true }],
        }),
      );

    const status = await fetchCloudGatewayStatus();

    expect(status.health.configuredProviders).toEqual(["openai"]);
    expect(status.providers).toHaveLength(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/cloud-gateway/health");
    const headers = new Headers(init.headers);
    expect(headers.get("authorization")).toBeNull();
    expect(headers.get("x-session-api-key")).toBeNull();
  });

  it("sends the stored token as a bearer and the session key when present", async () => {
    writeCloudGatewayToken("  gateway-secret  ");
    sessionKeyMock.mockReturnValue("session-key");
    fetchMock.mockResolvedValueOnce(jsonResponse({ providers: [] }));

    await fetchCloudGatewayProviders();

    expect(readCloudGatewayToken()).toBe("gateway-secret");
    const init = fetchMock.mock.calls[0][1];
    const headers = new Headers(init.headers);
    expect(headers.get("authorization")).toBe("Bearer gateway-secret");
    expect(headers.get("x-session-api-key")).toBe("session-key");
  });

  it("maps an unauthorized response to a CloudGatewayError", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "unauthorized",
            message: "Cloud Gateway requires an access token.",
          },
        },
        401,
      ),
    );

    await expect(fetchCloudGatewayProviders()).rejects.toMatchObject({
      name: "CloudGatewayError",
      status: 401,
      code: "unauthorized",
    });
  });

  it("treats an HTML SPA fallback as an unreachable proxy", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("<!doctype html><html></html>", {
        status: 200,
        headers: { "Content-Type": "text/html" },
      }),
    );

    const error = await fetchCloudGatewayProviders().catch((caught) => caught);
    expect(error).toBeInstanceOf(CloudGatewayError);
    expect(error.code).toBe("proxy_unreachable");
  });

  it("keeps provider error details without any key material", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "no_configured_candidates",
            message: "None of the requested providers are configured.",
            unconfigured: [
              {
                provider: "anthropic",
                envKey: "CLOUD_GATEWAY_ANTHROPIC_API_KEY",
              },
            ],
          },
        },
        409,
      ),
    );

    await expect(
      sendCloudGatewayChat({
        messages: [{ role: "user", content: "hi" }],
        candidates: [{ provider: "anthropic", model: "claude" }],
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: "no_configured_candidates",
    });
  });

  it("clears the stored token when asked", () => {
    writeCloudGatewayToken("token");
    expect(readCloudGatewayToken()).toBe("token");
    writeCloudGatewayToken("");
    expect(readCloudGatewayToken()).toBe("");
  });
});
