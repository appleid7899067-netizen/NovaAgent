import { describe, expect, it, vi } from "vitest";
import { listProviderModels } from "./provider-adapters";

describe("provider model adapters", () => {
  it("parses OpenAI model responses", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [{ id: "gpt-test" }] }), {
        status: 200,
      }),
    );
    await expect(
      listProviderModels({ provider: "openai", apiKey: "secret", fetchImpl }),
    ).resolves.toEqual([
      { id: "gpt-test", name: "gpt-test", provider: "openai" },
    ]);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.any(URL),
      expect.objectContaining({ headers: expect.any(Headers) }),
    );
  });
  it("uses Anthropic authentication headers", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ data: [] }), { status: 200 }),
      );
    await listProviderModels({
      provider: "anthropic",
      apiKey: "secret",
      fetchImpl,
    });
    const init = fetchImpl.mock.calls[0]?.[1] as RequestInit;
    expect((init.headers as Headers).get("x-api-key")).toBe("secret");
    expect((init.headers as Headers).get("anthropic-version")).toBe(
      "2023-06-01",
    );
  });
  it("passes Google credentials as a query parameter and normalizes model names", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          models: [{ name: "models/gemini-test", displayName: "Gemini Test" }],
        }),
        { status: 200 },
      ),
    );
    await expect(
      listProviderModels({ provider: "google", apiKey: "secret", fetchImpl }),
    ).resolves.toEqual([
      { id: "gemini-test", name: "Gemini Test", provider: "google" },
    ]);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain("key=secret");
  });
  it("supports a custom OpenAI-compatible HTTPS endpoint", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [{ id: "local-model" }] }), {
        status: 200,
      }),
    );
    await listProviderModels({
      provider: "openai-compatible",
      baseUrl: "https://api.example.test/v1/",
      fetchImpl,
    });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe(
      "https://api.example.test/v1/models",
    );
  });
  it("allows HTTP only for localhost endpoints", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ data: [] }), { status: 200 }),
      );
    await expect(
      listProviderModels({
        provider: "openai-compatible",
        baseUrl: "http://localhost:8080/v1",
        fetchImpl,
      }),
    ).resolves.toEqual([]);
    await expect(
      listProviderModels({
        provider: "openai-compatible",
        baseUrl: "http://remote.example/v1",
        fetchImpl,
      }),
    ).rejects.toThrow("HTTPS");
  });
  it("rejects runtime-only providers and non-success responses", async () => {
    await expect(listProviderModels({ provider: "cow" })).rejects.toThrow(
      "does not expose model listing",
    );
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("", { status: 401 }));
    await expect(
      listProviderModels({ provider: "openai", fetchImpl }),
    ).rejects.toThrow("HTTP 401");
  });
});
