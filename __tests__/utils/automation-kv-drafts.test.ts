import { describe, expect, it } from "vitest";
import type { AutomationKvEntry } from "#/types/automation";
import { formatKvValue, resolveKvDrafts } from "#/utils/automation-kv-drafts";

const entry = (key: string, value: unknown): AutomationKvEntry => ({
  key,
  value,
  version: 1,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
});

describe("formatKvValue", () => {
  it("pretty-prints with two-space indentation", () => {
    expect(formatKvValue({ attempts: 3 })).toBe('{\n  "attempts": 3\n}');
  });

  it("serializes primitives", () => {
    expect(formatKvValue("queued")).toBe('"queued"');
    expect(formatKvValue(null)).toBe("null");
    expect(formatKvValue(0)).toBe("0");
  });
});

describe("resolveKvDrafts", () => {
  const entries = [
    entry("count", 3),
    entry("config", { retries: 2, verbose: false }),
  ];

  it("reports nothing when there are no drafts", () => {
    const result = resolveKvDrafts(entries, {});

    expect(result.changes).toEqual([]);
    expect(result.invalidKeys.size).toBe(0);
  });

  it("ignores a draft identical to the stored value's formatted text", () => {
    const result = resolveKvDrafts(entries, {
      count: formatKvValue(3),
      config: formatKvValue({ retries: 2, verbose: false }),
    });

    expect(result.changes).toEqual([]);
    expect(result.invalidKeys.size).toBe(0);
  });

  it("treats a reformat-only edit as neither a change nor invalid", () => {
    const result = resolveKvDrafts(entries, {
      config: '{"retries":2,"verbose":false}',
    });

    expect(result.changes).toEqual([]);
    expect(result.invalidKeys.size).toBe(0);
  });

  it("returns the parsed value for a real edit", () => {
    const result = resolveKvDrafts(entries, {
      count: "4",
      config: '{"retries": 5, "verbose": true}',
    });

    expect(result.changes).toEqual([
      { key: "count", value: 4 },
      { key: "config", value: { retries: 5, verbose: true } },
    ]);
    expect(result.invalidKeys.size).toBe(0);
  });

  it("flags drafts that are not valid JSON", () => {
    const result = resolveKvDrafts(entries, {
      count: "not json",
      config: "{ retries: 2 }",
    });

    expect(result.changes).toEqual([]);
    expect([...result.invalidKeys].sort()).toEqual(["config", "count"]);
  });

  it("separates valid changes from invalid drafts in one pass", () => {
    const result = resolveKvDrafts(entries, {
      count: "7",
      config: "[1,",
    });

    expect(result.changes).toEqual([{ key: "count", value: 7 }]);
    expect([...result.invalidKeys]).toEqual(["config"]);
  });

  it("ignores drafts for keys that are not stored entries", () => {
    const result = resolveKvDrafts(entries, {
      count: formatKvValue(3),
      removed: "true",
      unknown: "{",
    });

    expect(result.changes).toEqual([]);
    expect(result.invalidKeys.size).toBe(0);
  });

  it("counts a reordered object as a change", () => {
    const result = resolveKvDrafts([entry("config", { a: 1, b: 2 })], {
      config: '{"b": 2, "a": 1}',
    });

    expect(result.changes).toEqual([{ key: "config", value: { b: 2, a: 1 } }]);
  });

  it("returns empty results for an automation with no entries", () => {
    const result = resolveKvDrafts([], { stale: "1" });

    expect(result.changes).toEqual([]);
    expect(result.invalidKeys.size).toBe(0);
  });
});
