import {
  routeModel,
  type ModelCandidate,
  type RouteAttempt,
} from "./model-router";
import {
  getProviderDefinition,
  isProviderId,
  type ProviderId,
} from "./provider-registry";
import { normalizeProviderBaseUrl } from "./provider-url";

export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface CompletionRequest {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
}

export interface CompletionUsage {
  promptTokens?: number;
  completionTokens?: number;
}

export interface ChatCompletion {
  provider: ProviderId;
  model: string;
  content: string;
  finishReason?: string;
  usage?: CompletionUsage;
}

export type CredentialResolver = (
  provider: ProviderId,
) => string | undefined | Promise<string | undefined>;

/** Bridge for providers this gateway cannot call directly (OpenHands, Cow). */
export type RuntimeCompletion = (
  candidate: ModelCandidate,
  request: CompletionRequest,
) => Promise<ChatCompletion>;

export interface CompletionExecutorOptions {
  resolveCredential: CredentialResolver;
  fetchImpl?: typeof fetch;
  baseUrls?: Partial<Record<ProviderId, string>>;
  runtimeCompletion?: RuntimeCompletion;
  timeoutMs?: number;
  defaultMaxTokens?: number;
}

const RUNTIME_PROVIDERS = new Set<ProviderId>(["openhands", "cow"]);
const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_MAX_TOKENS = 1024;

/**
 * Carries the HTTP status or network code so `isRetryableProviderError` can
 * decide whether routing should fall through to the next candidate.
 */
export class ProviderRequestError extends Error {
  readonly status?: number;
  readonly code?: string;

  constructor(
    message: string,
    details: { status?: number; code?: string } = {},
  ) {
    super(message);
    this.name = "ProviderRequestError";
    if (details.status !== undefined) this.status = details.status;
    if (details.code !== undefined) this.code = details.code;
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function count(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function usageFrom(
  promptTokens: unknown,
  completionTokens: unknown,
): CompletionUsage | undefined {
  const prompt = count(promptTokens);
  const completion = count(completionTokens);
  if (prompt === undefined && completion === undefined) return undefined;
  return {
    ...(prompt !== undefined ? { promptTokens: prompt } : {}),
    ...(completion !== undefined ? { completionTokens: completion } : {}),
  };
}

function toProviderId(provider: string): ProviderId {
  if (!isProviderId(provider))
    throw new ProviderRequestError(`Unsupported provider: ${provider}`);
  return provider;
}

function splitMessages(messages: ChatMessage[]) {
  const system = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n");
  const turns = messages.filter((message) => message.role !== "system");
  return { system, turns };
}

function invalidResponse(provider: ProviderId): ProviderRequestError {
  return new ProviderRequestError(
    `${getProviderDefinition(provider).name} returned an invalid completion response.`,
  );
}

async function postJson(
  provider: ProviderId,
  url: URL,
  init: RequestInit,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error instanceof TypeError) throw error;
    const name = asRecord(error).name;
    if (name === "TimeoutError" || name === "AbortError")
      throw new ProviderRequestError(
        `${getProviderDefinition(provider).name} request timed out.`,
        { code: "ETIMEDOUT" },
      );
    throw error;
  }
  if (!response.ok) {
    throw new ProviderRequestError(
      `${getProviderDefinition(provider).name} request failed with HTTP ${response.status}.`,
      { status: response.status },
    );
  }
  try {
    return asRecord(await response.json());
  } catch {
    throw invalidResponse(provider);
  }
}

async function completeOpenAiCompatible(
  provider: ProviderId,
  candidate: ModelCandidate,
  request: CompletionRequest,
  url: URL,
  apiKey: string,
  options: Required<Pick<CompletionExecutorOptions, "timeoutMs">> & {
    fetchImpl: typeof fetch;
    maxTokens: number;
  },
): Promise<ChatCompletion> {
  const payload = await postJson(
    provider,
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: candidate.model,
        messages: request.messages.map(({ role, content }) => ({
          role,
          content,
        })),
        max_tokens: options.maxTokens,
        ...(request.temperature !== undefined
          ? { temperature: request.temperature }
          : {}),
      }),
    },
    options.fetchImpl,
    options.timeoutMs,
  );
  const choice = asRecord(asArray(payload.choices)[0]);
  const content = text(asRecord(choice.message).content);
  if (content === undefined) throw invalidResponse(provider);
  const usage = asRecord(payload.usage);
  const normalizedUsage = usageFrom(
    usage.prompt_tokens,
    usage.completion_tokens,
  );
  return {
    provider,
    model: candidate.model,
    content,
    ...(text(choice.finish_reason)
      ? { finishReason: text(choice.finish_reason) }
      : {}),
    ...(normalizedUsage ? { usage: normalizedUsage } : {}),
  };
}

async function completeAnthropic(
  candidate: ModelCandidate,
  request: CompletionRequest,
  url: URL,
  apiKey: string,
  options: { fetchImpl: typeof fetch; timeoutMs: number; maxTokens: number },
): Promise<ChatCompletion> {
  const { system, turns } = splitMessages(request.messages);
  if (turns.length === 0)
    throw new ProviderRequestError(
      "Anthropic requires at least one user or assistant message.",
    );
  const payload = await postJson(
    "anthropic",
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: candidate.model,
        max_tokens: options.maxTokens,
        messages: turns.map(({ role, content }) => ({ role, content })),
        ...(system ? { system } : {}),
        ...(request.temperature !== undefined
          ? { temperature: request.temperature }
          : {}),
      }),
    },
    options.fetchImpl,
    options.timeoutMs,
  );
  const content = asArray(payload.content)
    .filter((block) => asRecord(block).type === "text")
    .map((block) => text(asRecord(block).text) ?? "")
    .join("");
  if (!content) throw invalidResponse("anthropic");
  const usage = asRecord(payload.usage);
  const normalizedUsage = usageFrom(usage.input_tokens, usage.output_tokens);
  return {
    provider: "anthropic",
    model: candidate.model,
    content,
    ...(text(payload.stop_reason)
      ? { finishReason: text(payload.stop_reason) }
      : {}),
    ...(normalizedUsage ? { usage: normalizedUsage } : {}),
  };
}

async function completeGoogle(
  candidate: ModelCandidate,
  request: CompletionRequest,
  base: URL,
  apiKey: string,
  options: { fetchImpl: typeof fetch; timeoutMs: number; maxTokens: number },
): Promise<ChatCompletion> {
  const { system, turns } = splitMessages(request.messages);
  const url = new URL(
    `${base.toString()}/models/${encodeURIComponent(candidate.model)}:generateContent`,
  );
  url.searchParams.set("key", apiKey);
  const generationConfig = {
    maxOutputTokens: options.maxTokens,
    ...(request.temperature !== undefined
      ? { temperature: request.temperature }
      : {}),
  };
  const payload = await postJson(
    "google",
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        contents: turns.map(({ role, content }) => ({
          role: role === "assistant" ? "model" : "user",
          parts: [{ text: content }],
        })),
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        generationConfig,
      }),
    },
    options.fetchImpl,
    options.timeoutMs,
  );
  const candidateResult = asRecord(asArray(payload.candidates)[0]);
  const content = asArray(asRecord(candidateResult.content).parts)
    .map((part) => text(asRecord(part).text) ?? "")
    .join("");
  if (!content) throw invalidResponse("google");
  const usage = asRecord(payload.usageMetadata);
  const normalizedUsage = usageFrom(
    usage.promptTokenCount,
    usage.candidatesTokenCount,
  );
  return {
    provider: "google",
    model: candidate.model,
    content,
    ...(text(candidateResult.finishReason)
      ? { finishReason: text(candidateResult.finishReason) }
      : {}),
    ...(normalizedUsage ? { usage: normalizedUsage } : {}),
  };
}

function completionUrl(base: URL, path: string): URL {
  return new URL(`${base.toString()}${path}`);
}

/**
 * Builds the `routeModel` executor: each candidate is called through its own
 * provider API. Credentials come from the caller because the cloud Secrets API
 * has no value-read operation.
 */
export function createCompletionExecutor(
  request: CompletionRequest,
  options: CompletionExecutorOptions,
): (candidate: ModelCandidate) => Promise<ChatCompletion> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxTokens = options.defaultMaxTokens ?? DEFAULT_MAX_TOKENS;

  return async function execute(candidate) {
    const provider = toProviderId(candidate.provider);
    if (RUNTIME_PROVIDERS.has(provider)) {
      if (!options.runtimeCompletion)
        throw new ProviderRequestError(
          `${getProviderDefinition(provider).name} completions require a runtime executor.`,
        );
      return options.runtimeCompletion(candidate, request);
    }
    const definition = getProviderDefinition(provider);
    const apiKey = await options.resolveCredential(provider);
    if (!apiKey?.trim())
      throw new ProviderRequestError(
        `No credential is configured for ${definition.name}.`,
        { code: "ENOCREDENTIAL" },
      );
    const base = normalizeProviderBaseUrl(
      options.baseUrls?.[provider] ?? definition.defaultBaseUrl ?? "",
    );
    const shared = {
      fetchImpl,
      timeoutMs,
      maxTokens: request.maxTokens ?? maxTokens,
    };
    switch (provider) {
      case "anthropic":
        return completeAnthropic(
          candidate,
          request,
          completionUrl(base, "/messages"),
          apiKey,
          shared,
        );
      case "google":
        return completeGoogle(candidate, request, base, apiKey, shared);
      default:
        return completeOpenAiCompatible(
          provider,
          candidate,
          request,
          completionUrl(base, "/chat/completions"),
          apiKey,
          shared,
        );
    }
  };
}

export async function routeCompletion(
  request: CompletionRequest,
  candidates: ModelCandidate[],
  options: CompletionExecutorOptions,
): Promise<RouteAttempt<ChatCompletion>> {
  if (request.messages.length === 0)
    throw new ProviderRequestError(
      "A completion request needs at least one message.",
    );
  return routeModel({ candidates }, createCompletionExecutor(request, options));
}
