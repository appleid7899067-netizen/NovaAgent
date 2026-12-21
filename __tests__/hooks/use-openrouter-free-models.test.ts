import { describe, expect, it } from "vitest";
import { toOpenRouterFreeModels } from "#/hooks/query/use-openrouter-free-models";

const model = (
  id: string,
  prompt: string,
  completion: string,
  extra: Record<string, unknown> = {},
) => ({
  id,
  name: `Name ${id}`,
  context_length: 8192,
  pricing: { prompt, completion },
  ...extra,
});

describe("toOpenRouterFreeModels", () => {
  it("keeps only models that cost nothing to prompt and to complete", () => {
    const free = toOpenRouterFreeModels({
      data: [
        model("free/zero", "0", "0"),
        model("paid/prompt", "0.000001", "0"),
        model("paid/completion", "0", "0.000002"),
        model("paid/both", "0.0001", "0.0002"),
      ],
    });

    expect(free.map((item) => item.id)).toEqual(["free/zero"]);
  });

  it("accepts numeric prices as well as strings", () => {
    const free = toOpenRouterFreeModels({
      data: [model("free/numeric", 0 as never, 0 as never)],
    });

    expect(free).toHaveLength(1);
  });

  it("ranks the largest context window first, then by id", () => {
    const free = toOpenRouterFreeModels({
      data: [
        model("small/one", "0", "0", { context_length: 8_000 }),
        model("big/one", "0", "0", { context_length: 1_000_000 }),
        model("small/two", "0", "0", { context_length: 8_000 }),
      ],
    });

    expect(free.map((item) => item.id)).toEqual([
      "big/one",
      "small/one",
      "small/two",
    ]);
  });

  it("falls back to the id and a zero context window when metadata is missing", () => {
    const free = toOpenRouterFreeModels({
      data: [{ id: "bare/model", pricing: { prompt: "0", completion: "0" } }],
    });

    expect(free).toEqual([
      { id: "bare/model", name: "bare/model", contextLength: 0 },
    ]);
  });

  it("survives payloads that are not a model list", () => {
    expect(toOpenRouterFreeModels(null)).toEqual([]);
    expect(toOpenRouterFreeModels({})).toEqual([]);
    expect(toOpenRouterFreeModels({ data: "nope" })).toEqual([]);
    expect(toOpenRouterFreeModels({ data: [null, { id: 7 }] })).toEqual([]);
  });
});
