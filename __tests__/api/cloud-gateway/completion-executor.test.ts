import { describe, expect, it, vi } from "vitest";

import {
  createCompletionExecutor,
  ProviderRequestError,
  routeCompletion,
  type ChatMessage,
  type CompletionRequest,
} from "#/api/cloud-gateway/completion-executor";
import {
  isRetryableProviderError,
  type ModelCandidate,
} from "#/api/cloud-gateway/model-router";
import type { ProviderId } from "#/api/cloud-gateway/provider-registry";

const MESSAGES: ChatMessage[] = [
  { role: "system", content: "You are terse." },
  { role: "user", content: "Say hi." },
];

function candidate(
  provider: ProviderId,
  model: string,
  priority = 0,
): ModelCandidate {
  return { id: `${provider}:${model}`, provider, model, priority };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function fetchReturning(...responses: Response[]) {
  const calls: Array<{ url: URL; init: RequestInit }> = [];
  let index = 0;
  const fetchImpl = vi.fn(
    async (input: URL | RequestInfo, init?: RequestInit) => {
      calls.push({ url: new URL(String(input)), init: init ?? {} });
      const response = responses[Math.min(index, responses.length - 1)];
      index += 1;
      return response;
    },
  ) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

function body(call: { init: RequestInit }): Record<string, unknown> {
  return JSON.parse(String(call.init.body));
}

function headers(call: { init: RequestInit }): Record<string, string> {
  return call.init.headers as Record<string, string>;
}

describe("createCompletionExecutor", () => {
  it("posts an OpenAI chat completion and normalizes the reply", async () => {
    const { fetchImpl, calls } = fetchReturning(
      json({
        choices: [{ message: { content: "hi" }, finish_reason: "stop" }],
        usage: { prompt_tokens: 7, completion_tokens: 2 },
      }),
    );

    const execute = createCompletionExecutor(
      { messages: MESSAGES, temperature: 0.2, maxTokens: 64 },
      { resolveCredential: () => "sk-test", fetchImpl },
    );
    const result = await execute(candidate("openai", "gpt-4.1"));

    expect(calls[0].url.toString()).toBe(
      "https://api.openai.com/v1/chat/completions",
    );
    expect(calls[0].init.method).toBe("POST");
    expect(headers(calls[0]).Authorization).toBe("Bearer sk-test");
    expect(body(calls[0])).toMatchObject({
      model: "gpt-4.1",
      messages: MESSAGES,
      max_tokens: 64,
      temperature: 0.2,
    });
    expect(result).toMatchObject({
      provider: "openai",
      model: "gpt-4.1",
      content: "hi",
      finishReason: "stop",
      usage: { promptTokens: 7, completionTokens: 2 },
    });
  });

  it("calls an OpenAI-compatible endpoint on its configured base URL", async () => {
    const { fetchImpl, calls } = fetchReturning(
      json({ choices: [{ message: { content: "ok" } }] }),
    );

    const execute = createCompletionExecutor(
      { messages: MESSAGES },
      {
        resolveCredential: () => "local-key",
        fetchImpl,
        baseUrls: { "openai-compatible": "https://llm.internal/v1" },
      },
    );
    const result = await execute(candidate("openai-compatible", "qwen3"));

    expect(calls[0].url.toString()).toBe(
      "https://llm.internal/v1/chat/completions",
    );
    expect(result).not.toHaveProperty("usage");
  });

  it("refuses a plain-HTTP remote endpoint", async () => {
    const execute = createCompletionExecutor(
      { messages: MESSAGES },
      {
        resolveCredential: () => "key",
        fetchImpl: vi.fn() as unknown as typeof fetch,
        baseUrls: { "openai-compatible": "http://llm.internal/v1" },
      },
    );

    await expect(
      execute(candidate("openai-compatible", "qwen3")),
    ).rejects.toThrow(/HTTPS/);
  });

  it("hoists system messages into Anthropic's system field", async () => {
    const { fetchImpl, calls } = fetchReturning(
      json({
        content: [
          { type: "text", text: "hi " },
          { type: "text", text: "there" },
        ],
        stop_reason: "end_turn",
        usage: { input_tokens: 9, output_tokens: 3 },
      }),
    );

    const execute = createCompletionExecutor(
      { messages: MESSAGES },
      { resolveCredential: () => "anthropic-key", fetchImpl },
    );
    const result = await execute(candidate("anthropic", "claude-sonnet-4-5"));

    expect(calls[0].url.toString()).toBe(
      "https://api.anthropic.com/v1/messages",
    );
    expect(headers(calls[0])).toMatchObject({
      "x-api-key": "anthropic-key",
      "anthropic-version": "2023-06-01",
    });
    expect(body(calls[0])).toMatchObject({
      model: "claude-sonnet-4-5",
      max_tokens: 1024,
      system: "You are terse.",
      messages: [{ role: "user", content: "Say hi." }],
    });
    expect(result).toMatchObject({
      content: "hi there",
      finishReason: "end_turn",
      usage: { promptTokens: 9, completionTokens: 3 },
    });
  });

  it("maps Gemini turns and reads the first candidate", async () => {
    const { fetchImpl, calls } = fetchReturning(
      json({
        candidates: [
          { content: { parts: [{ text: "hi" }] }, finishReason: "STOP" },
        ],
        usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 1 },
      }),
    );

    const execute = createCompletionExecutor(
      {
        messages: [
          ...MESSAGES,
          { role: "assistant", content: "hello" },
          { role: "user", content: "again" },
        ],
      },
      { resolveCredential: () => "google-key", fetchImpl },
    );
    const result = await execute(candidate("google", "gemini-2.5-pro"));

    expect(calls[0].url.pathname).toBe(
      "/v1beta/models/gemini-2.5-pro:generateContent",
    );
    expect(calls[0].url.searchParams.get("key")).toBe("google-key");
    expect(body(calls[0])).toMatchObject({
      contents: [
        { role: "user", parts: [{ text: "Say hi." }] },
        { role: "model", parts: [{ text: "hello" }] },
        { role: "user", parts: [{ text: "again" }] },
      ],
      systemInstruction: { parts: [{ text: "You are terse." }] },
    });
    expect(result).toMatchObject({
      content: "hi",
      usage: { promptTokens: 5, completionTokens: 1 },
    });
  });

  it("asks the caller for the credential and fails fast when none is set", async () => {
    const resolveCredential = vi.fn<(provider: ProviderId) => undefined>();
    resolveCredential.mockReturnValue(undefined);
    const execute = createCompletionExecutor(
      { messages: MESSAGES },
      { resolveCredential, fetchImpl: vi.fn() as unknown as typeof fetch },
    );

    await expect(execute(candidate("openai", "gpt-4.1"))).rejects.toThrow(
      /No credential is configured for OpenAI/,
    );
    expect(resolveCredential).toHaveBeenCalledWith("openai");
  });

  it("delegates runtime providers to the supplied runtime executor", async () => {
    const request: CompletionRequest = { messages: MESSAGES };
    const runtimeCompletion = vi.fn(async () => ({
      provider: "cow" as const,
      model: "cow-agent",
      content: "from cow",
    }));
    const execute = createCompletionExecutor(request, {
      resolveCredential: () => undefined,
      runtimeCompletion,
    });

    const result = await execute(candidate("cow", "cow-agent"));

    expect(runtimeCompletion).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "cow" }),
      request,
    );
    expect(result.content).toBe("from cow");
  });

  it("surfaces a timeout as a retryable provider failure", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new DOMException("timed out", "TimeoutError");
    }) as unknown as typeof fetch;
    const execute = createCompletionExecutor(
      { messages: MESSAGES },
      { resolveCredential: () => "key", fetchImpl, timeoutMs: 5 },
    );

    const error = await execute(candidate("openai", "gpt-4.1")).catch(
      (failure: unknown) => failure,
    );

    expect(error).toBeInstanceOf(ProviderRequestError);
    expect((error as ProviderRequestError).code).toBe("ETIMEDOUT");
    expect(isRetryableProviderError(error)).toBe(true);
  });

  it("reports missing runtime wiring instead of silently skipping it", async () => {
    const execute = createCompletionExecutor(
      { messages: MESSAGES },
      { resolveCredential: () => "key" },
    );

    await expect(execute(candidate("openhands", "agent"))).rejects.toThrow(
      /require a runtime executor/,
    );
  });
});

describe("routeCompletion", () => {
  it("falls back to the next candidate on a transient provider failure", async () => {
    const { fetchImpl, calls } = fetchReturning(
      json({ error: "upstream down" }, 503),
      json({ choices: [{ message: { content: "backup" } }] }),
    );

    const attempt = await routeCompletion(
      { messages: MESSAGES },
      [candidate("openrouter", "auto", 0), candidate("openai", "gpt-4.1", 1)],
      { resolveCredential: () => "key", fetchImpl },
    );

    expect(calls).toHaveLength(2);
    expect(attempt.candidate.provider).toBe("openai");
    expect(attempt.result.content).toBe("backup");
  });

  it("stops at a non-retryable provider error", async () => {
    const { fetchImpl, calls } = fetchReturning(
      json({ error: { message: "bad request" } }, 400),
      json({ choices: [{ message: { content: "unused" } }] }),
    );

    const error = await routeCompletion(
      { messages: MESSAGES },
      [candidate("openai", "gpt-4.1", 0), candidate("anthropic", "x", 1)],
      { resolveCredential: () => "key", fetchImpl },
    ).catch((failure: unknown) => failure);

    expect(error).toBeInstanceOf(ProviderRequestError);
    expect((error as ProviderRequestError).status).toBe(400);
    expect(calls).toHaveLength(1);
  });

  it("rejects an empty message list before calling any provider", async () => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;

    await expect(
      routeCompletion({ messages: [] }, [candidate("openai", "gpt-4.1")], {
        resolveCredential: () => "key",
        fetchImpl,
      }),
    ).rejects.toThrow(/at least one message/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
