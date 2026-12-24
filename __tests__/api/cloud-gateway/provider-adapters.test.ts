import { describe, expect, it } from "vitest";
import { listProviderModels } from "#/api/cloud-gateway/provider-adapters";

function jsonResponse(payload: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: async () => payload,
  } as unknown as Response;
}

describe("listProviderModels", () => {
  it("allows an HTTP loopback endpoint with an IPv6 host", async () => {
    const requested: string[] = [];
    const fetchImpl = (async (url: URL) => {
      requested.push(url.toString());
      return jsonResponse({ data: [{ id: "m1" }] });
    }) as unknown as typeof fetch;

    const models = await listProviderModels({
      provider: "openai-compatible",
      baseUrl: "http://[::1]:8000",
      fetchImpl,
    });

    expect(requested).toEqual(["http://[::1]:8000/models"]);
    expect(models).toEqual([
      { id: "m1", name: "m1", provider: "openai-compatible" },
    ]);
  });

  it("sends the Gemini key as a header, not in the URL", async () => {
    let seenUrl = "";
    let seenHeaders: Headers | undefined;
    const fetchImpl = (async (url: URL, init?: RequestInit) => {
      seenUrl = url.toString();
      seenHeaders = new Headers(init?.headers);
      return jsonResponse({
        models: [
          {
            name: "models/gemini-2.5-pro",
            supportedGenerationMethods: ["generateContent", "countTokens"],
          },
          {
            name: "models/text-embedding-004",
            supportedGenerationMethods: ["embedContent"],
          },
        ],
      });
    }) as unknown as typeof fetch;

    const models = await listProviderModels({
      provider: "google",
      apiKey: "secret-key",
      fetchImpl,
    });

    expect(seenUrl).not.toContain("secret-key");
    expect(seenUrl).not.toContain("key=");
    expect(seenHeaders?.get("x-goog-api-key")).toBe("secret-key");
    expect(models.map((model) => model.capabilities)).toEqual([
      ["chat"],
      ["embedding"],
    ]);
  });

  it("leaves capabilities undefined when a provider does not report them", async () => {
    const fetchImpl = (async () =>
      jsonResponse({
        data: [
          { id: "gpt-5", capabilities: ["chat", "tools"] },
          { id: "gpt-4o" },
        ],
      })) as unknown as typeof fetch;

    const models = await listProviderModels({
      provider: "openai-compatible",
      baseUrl: "https://api.example.com/v1/",
      fetchImpl,
    });

    expect(models[0].capabilities).toEqual(["chat", "tools"]);
    expect(models[1].capabilities).toBeUndefined();
  });

  it("rejects plain HTTP and embedded credentials", async () => {
    await expect(
      listProviderModels({
        provider: "openai-compatible",
        baseUrl: "http://example.com",
      }),
    ).rejects.toThrow(/HTTPS/);
    await expect(
      listProviderModels({
        provider: "openai-compatible",
        baseUrl: "https://user:pass@example.com",
      }),
    ).rejects.toThrow(/Credentials/);
  });
});
