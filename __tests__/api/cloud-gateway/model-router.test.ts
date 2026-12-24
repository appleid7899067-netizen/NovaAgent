import { describe, expect, it } from "vitest";
import {
  isRetryableProviderError,
  rankCandidates,
  routeModel,
  type ModelCandidate,
} from "#/api/cloud-gateway/model-router";

describe("isRetryableProviderError", () => {
  it("retries transient HTTP statuses and socket codes", () => {
    expect(isRetryableProviderError({ status: 429 })).toBe(true);
    expect(isRetryableProviderError({ status: 503 })).toBe(true);
    expect(isRetryableProviderError({ code: "ECONNRESET" })).toBe(true);
    expect(isRetryableProviderError({ code: "ETIMEDOUT" })).toBe(true);
  });

  it("does not retry client errors or non-transient codes", () => {
    expect(isRetryableProviderError({ status: 400 })).toBe(false);
    expect(isRetryableProviderError({ status: 401 })).toBe(false);
    expect(isRetryableProviderError({ code: "ENOTFOUND" })).toBe(false);
  });

  it("retries only network-shaped TypeErrors", () => {
    expect(isRetryableProviderError(new TypeError("fetch failed"))).toBe(true);
    expect(
      isRetryableProviderError(
        new TypeError("fetch failed", {
          cause: Object.assign(new Error("socket"), { code: "ECONNREFUSED" }),
        }),
      ),
    ).toBe(true);
    // A programming bug must surface immediately instead of failing over.
    expect(
      isRetryableProviderError(
        new TypeError("Cannot read properties of undefined"),
      ),
    ).toBe(false);
  });
});

describe("rankCandidates", () => {
  const candidates: ModelCandidate[] = [
    { id: "openai", provider: "openai", model: "gpt-5", priority: 1 },
    {
      id: "google-embed",
      provider: "google",
      model: "text-embedding-004",
      priority: 2,
      capabilities: ["embedding"],
    },
    {
      id: "google-chat",
      provider: "google",
      model: "gemini-2.5-pro",
      priority: 3,
      capabilities: ["chat"],
    },
    {
      id: "disabled",
      provider: "openai",
      model: "gpt-disabled",
      priority: 0,
      enabled: false,
      capabilities: ["chat"],
    },
  ];

  it("keeps providers that do not report capabilities when a capability is required", () => {
    const ranked = rankCandidates(candidates, ["chat"]);
    expect(ranked.map((candidate) => candidate.id)).toEqual([
      "openai",
      "google-chat",
    ]);
  });

  it("filters out models that declare a different capability", () => {
    const ranked = rankCandidates(candidates, ["embedding"]);
    expect(ranked.map((candidate) => candidate.id)).toEqual([
      "openai",
      "google-embed",
    ]);
  });
});

describe("routeModel", () => {
  const candidates: ModelCandidate[] = [
    { id: "a", provider: "openai", model: "gpt-5", priority: 1 },
    { id: "b", provider: "anthropic", model: "claude", priority: 2 },
  ];

  it("fails over to the next candidate on a transient error", async () => {
    const attempt = await routeModel({ candidates }, async (candidate) => {
      if (candidate.id === "a") throw { status: 503 };
      return "ok";
    });
    expect(attempt.candidate.id).toBe("b");
    expect(attempt.result).toBe("ok");
  });

  it("rethrows a non-retryable error without trying another candidate", async () => {
    const execute = async () => {
      throw new TypeError("bad executor code");
    };
    await expect(routeModel({ candidates }, execute)).rejects.toThrow(
      "bad executor code",
    );
  });
});
