import { describe, expect, it, vi } from "vitest";
import {
  isRetryableProviderError,
  rankCandidates,
  routeModel,
  type ModelCandidate,
} from "./model-router";

const candidates: ModelCandidate[] = [
  {
    id: "b",
    provider: "openai",
    model: "gpt-4",
    priority: 2,
    capabilities: ["text"],
  },
  {
    id: "a",
    provider: "anthropic",
    model: "claude",
    priority: 1,
    capabilities: ["text", "vision"],
  },
  {
    id: "off",
    provider: "google",
    model: "gemini",
    priority: 0,
    enabled: false,
    capabilities: ["text"],
  },
  {
    id: "dup",
    provider: "openai",
    model: "gpt-4",
    priority: 3,
    capabilities: ["text"],
  },
];

describe("model router", () => {
  it("orders by priority and removes disabled and duplicate candidates", () => {
    expect(rankCandidates(candidates).map((candidate) => candidate.id)).toEqual(
      ["a", "b"],
    );
  });
  it("filters by required capabilities", () => {
    expect(
      rankCandidates(candidates, ["vision"]).map((candidate) => candidate.id),
    ).toEqual(["a"]);
  });
  it("retries transient HTTP errors and returns the successful candidate", async () => {
    const execute = vi
      .fn()
      .mockRejectedValueOnce({ status: 429 })
      .mockResolvedValueOnce("ok");
    const result = await routeModel({ candidates }, execute);
    expect(result).toEqual({ candidate: candidates[0], result: "ok" });
    expect(execute).toHaveBeenCalledTimes(2);
  });
  it("does not retry authentication or validation failures", async () => {
    const execute = vi.fn().mockRejectedValue({ status: 401 });
    await expect(routeModel({ candidates }, execute)).rejects.toMatchObject({
      status: 401,
    });
    expect(execute).toHaveBeenCalledTimes(1);
  });
  it("caps attempts", async () => {
    const execute = vi.fn().mockRejectedValue({ status: 503 });
    await expect(
      routeModel({ candidates, maxAttempts: 1 }, execute),
    ).rejects.toMatchObject({ status: 503 });
    expect(execute).toHaveBeenCalledTimes(1);
  });
  it("recognizes transient network failures", () => {
    expect(isRetryableProviderError({ code: "ECONNRESET" })).toBe(true);
    expect(isRetryableProviderError({ code: "EINVAL" })).toBe(false);
    expect(isRetryableProviderError({ status: 400 })).toBe(false);
  });
  it("fails clearly when there are no eligible candidates", async () => {
    await expect(routeModel({ candidates: [] }, vi.fn())).rejects.toThrow(
      "No eligible model candidates",
    );
  });
});
