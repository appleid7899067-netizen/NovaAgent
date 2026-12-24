/**
 * Cloud Gateway provider catalog and wire adapters.
 *
 * One implementation shared by the browser (typed wrappers under
 * `src/api/cloud-gateway/`) and the server proxy (`scripts/cloud-gateway/proxy.mjs`),
 * so the provider table, model-list parsing and chat request shapes cannot
 * drift between the UI and the proxy. Browser-safe: no Node built-ins and no
 * environment access in this module — the proxy passes `env` in explicitly.
 */

export const PROVIDER_REGISTRY = [
  {
    id: "openai",
    name: "OpenAI",
    category: "hosted",
    supportsModelListing: true,
    defaultBaseUrl: "https://api.openai.com/v1",
    credentialPrefix: "PANUPHAN_CLOUD_OPENAI",
    envPrefix: "CLOUD_GATEWAY_OPENAI",
    fallbackEnvKeys: ["OPENAI_API_KEY"],
    protocol: "openai",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    category: "hosted",
    supportsModelListing: true,
    defaultBaseUrl: "https://api.anthropic.com/v1",
    credentialPrefix: "PANUPHAN_CLOUD_ANTHROPIC",
    envPrefix: "CLOUD_GATEWAY_ANTHROPIC",
    fallbackEnvKeys: ["ANTHROPIC_API_KEY"],
    protocol: "anthropic",
  },
  {
    id: "google",
    name: "Google Gemini",
    category: "hosted",
    supportsModelListing: true,
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
    credentialPrefix: "PANUPHAN_CLOUD_GOOGLE",
    envPrefix: "CLOUD_GATEWAY_GOOGLE",
    fallbackEnvKeys: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
    protocol: "google",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    category: "gateway",
    supportsModelListing: true,
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    credentialPrefix: "PANUPHAN_CLOUD_OPENROUTER",
    envPrefix: "CLOUD_GATEWAY_OPENROUTER",
    fallbackEnvKeys: ["OPENROUTER_API_KEY"],
    protocol: "openai",
  },
  {
    id: "openai-compatible",
    name: "OpenAI-compatible",
    category: "compatible",
    supportsModelListing: true,
    credentialPrefix: "PANUPHAN_CLOUD_OPENAI_COMPATIBLE",
    envPrefix: "CLOUD_GATEWAY_OPENAI_COMPATIBLE",
    fallbackEnvKeys: [],
    protocol: "openai",
  },
  {
    id: "openhands",
    name: "OpenHands",
    category: "runtime",
    supportsModelListing: false,
    credentialPrefix: "PANUPHAN_CLOUD_OPENHANDS",
    envPrefix: "CLOUD_GATEWAY_OPENHANDS",
    fallbackEnvKeys: [],
    protocol: null,
  },
  {
    id: "cow",
    name: "CowAgent",
    category: "runtime",
    supportsModelListing: false,
    credentialPrefix: "PANUPHAN_CLOUD_COW",
    envPrefix: "CLOUD_GATEWAY_COW",
    fallbackEnvKeys: [],
    protocol: null,
  },
];

export function getProviderDefinition(provider) {
  const definition = PROVIDER_REGISTRY.find((item) => item.id === provider);
  if (!definition) throw new Error(`Unsupported provider: ${provider}`);
  return definition;
}

export function isProviderId(value) {
  return PROVIDER_REGISTRY.some((provider) => provider.id === value);
}

export function listProviders() {
  return PROVIDER_REGISTRY;
}

/** Environment variable names an operator sets for a provider. */
export function providerEnvNames(provider) {
  const definition = getProviderDefinition(provider);
  return {
    apiKeyEnvKey: `${definition.envPrefix}_API_KEY`,
    baseUrlEnvKey: `${definition.envPrefix}_BASE_URL`,
    fallbackApiKeyEnvKeys: [...definition.fallbackEnvKeys],
  };
}

function firstNonEmpty(values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

/**
 * Resolve a provider's server-side credentials and endpoint from `env`.
 *
 * Keys never leave the server: callers only forward `apiKey` to the provider.
 * `baseUrl` is also operator-configured — the proxy never accepts an endpoint
 * from a request body, so a caller cannot point it at an arbitrary host.
 */
export function resolveProviderRuntime(provider, env = {}) {
  const definition = getProviderDefinition(provider);
  const names = providerEnvNames(provider);
  const apiKey = firstNonEmpty([
    env[names.apiKeyEnvKey],
    ...names.fallbackApiKeyEnvKeys.map((name) => env[name]),
  ]);
  const baseUrlOverride = firstNonEmpty([env[names.baseUrlEnvKey]]);
  let baseUrl;
  let baseUrlError;
  try {
    baseUrl =
      (baseUrlOverride ?? definition.defaultBaseUrl)
        ? normalizeBaseUrl(baseUrlOverride ?? definition.defaultBaseUrl)
            .toString()
            .replace(/\/+$/, "")
        : undefined;
  } catch (error) {
    // A malformed override must not crash every status request; report it so
    // the operator sees which variable to fix.
    baseUrlError = error instanceof Error ? error.message : "Invalid base URL.";
  }
  // Local OpenAI-compatible servers may not require a key at all.
  const hasCredential =
    Boolean(apiKey) || definition.id === "openai-compatible";
  const configured =
    Boolean(definition.protocol) && Boolean(baseUrl) && hasCredential;
  return {
    provider: definition.id,
    apiKey,
    baseUrl,
    baseUrlError,
    configured,
    apiKeyEnvKey: names.apiKeyEnvKey,
    baseUrlEnvKey: names.baseUrlEnvKey,
    fallbackApiKeyEnvKeys: names.fallbackApiKeyEnvKeys,
    explicitBaseUrl: Boolean(baseUrlOverride),
  };
}

/**
 * Provider status as the UI sees it: names and endpoint, never key values.
 */
export function describeProvider(provider, env = {}) {
  const definition = getProviderDefinition(provider);
  const runtime = resolveProviderRuntime(provider, env);
  return {
    id: definition.id,
    name: definition.name,
    category: definition.category,
    supportsModelListing: definition.supportsModelListing,
    supportsChat: Boolean(definition.protocol),
    requiresBaseUrl: definition.id === "openai-compatible",
    apiKeyEnvKey: runtime.apiKeyEnvKey,
    baseUrlEnvKey: runtime.baseUrlEnvKey,
    fallbackApiKeyEnvKeys: runtime.fallbackApiKeyEnvKeys,
    baseUrl: runtime.baseUrl ?? null,
    baseUrlOverridden: runtime.explicitBaseUrl,
    ...(runtime.baseUrlError ? { baseUrlError: runtime.baseUrlError } : {}),
    configured: runtime.configured,
  };
}

export function normalizeBaseUrl(input) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new Error("Provider base URL must be a valid absolute URL.");
  }
  // WHATWG URL keeps the brackets on IPv6 hostnames (`[::1]`).
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const local = ["localhost", "127.0.0.1", "::1"].includes(hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error(
      "Provider endpoints must use HTTPS, except localhost HTTP endpoints.",
    );
  }
  if (url.username || url.password)
    throw new Error("Credentials must not be embedded in provider URLs.");
  url.hash = "";
  url.search = "";
  url.pathname = url.pathname.replace(/\/+$/, "");
  return url;
}

function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}

function text(value) {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** Google reports generation methods; map them onto the shared vocabulary. */
const GOOGLE_METHOD_CAPABILITIES = {
  generateContent: "chat",
  generateText: "chat",
  embedContent: "embedding",
  batchEmbedContents: "embedding",
  embedText: "embedding",
};

/**
 * Capabilities in one vocabulary across providers, or undefined when the
 * provider's model list does not report any (undeclared is not "none" — the
 * router treats it as unknown rather than incompatible).
 */
function parseCapabilities(provider, item) {
  let raw = [];
  if (provider === "google" && Array.isArray(item.supportedGenerationMethods)) {
    raw = item.supportedGenerationMethods.flatMap((method) => {
      if (typeof method !== "string") return [];
      const capability = GOOGLE_METHOD_CAPABILITIES[method];
      return capability ? [capability] : [];
    });
  } else if (Array.isArray(item.capabilities)) {
    raw = item.capabilities.filter((entry) => typeof entry === "string");
  }
  const unique = [...new Set(raw)];
  return unique.length > 0 ? unique : undefined;
}

export function parseModels(provider, payload) {
  const root = asRecord(payload);
  const rows = provider === "google" ? root.models : root.data;
  if (!Array.isArray(rows))
    throw new Error("Provider returned an invalid model-list response.");
  return rows.flatMap((row) => {
    const item = asRecord(row);
    const rawId =
      provider === "google"
        ? text(item.name)?.replace(/^models\//, "")
        : text(item.id);
    if (!rawId) return [];
    const name =
      text(item.display_name) ??
      text(item.displayName) ??
      text(item.name) ??
      rawId;
    const contextLength =
      typeof item.context_length === "number" ? item.context_length : undefined;
    const capabilities = parseCapabilities(provider, item);
    return [
      {
        id: rawId,
        name,
        provider,
        ...(contextLength ? { contextLength } : {}),
        ...(capabilities ? { capabilities } : {}),
      },
    ];
  });
}

export async function listProviderModels(options) {
  const definition = getProviderDefinition(options.provider);
  if (!definition.supportsModelListing)
    throw new Error(
      `${definition.name} does not expose model listing through this adapter.`,
    );
  const base = normalizeBaseUrl(
    options.baseUrl ?? definition.defaultBaseUrl ?? "",
  );
  const headers = new Headers({ Accept: "application/json" });
  // Build the path instead of string-concatenating: an origin-only base URL
  // normalises its pathname to "/", which would produce "//models".
  const url = new URL(base);
  url.pathname = `${base.pathname.replace(/\/+$/, "")}/models`;
  if (options.apiKey) {
    if (options.provider === "anthropic") {
      headers.set("x-api-key", options.apiKey);
      headers.set("anthropic-version", "2023-06-01");
    } else if (options.provider === "google") {
      // A header keeps the key out of URLs, proxy logs and browser history.
      headers.set("x-goog-api-key", options.apiKey);
    } else {
      headers.set("Authorization", `Bearer ${options.apiKey}`);
    }
  }
  const response = await (options.fetchImpl ?? fetch)(url, {
    method: "GET",
    headers,
  });
  if (!response.ok)
    throw new Error(
      `Provider model listing failed with HTTP ${response.status}.`,
    );
  return parseModels(options.provider, await response.json());
}

function authHeaders(provider, apiKey) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (!apiKey) return headers;
  if (provider === "anthropic") {
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
  } else if (provider === "google") {
    headers["x-goog-api-key"] = apiKey;
  } else {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

function joinSystemMessages(messages) {
  const parts = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content);
  return parts.length > 0 ? parts.join("\n\n") : undefined;
}

/**
 * Build the provider request for one chat turn. `options.messages` are
 * OpenAI-shaped (`{ role: "system" | "user" | "assistant", content }`); system
 * turns are lifted into each protocol's dedicated field.
 */
export function buildChatRequest(providerId, options, credentials) {
  const definition = getProviderDefinition(providerId);
  if (!definition.protocol)
    throw new Error(
      `${definition.name} does not support chat through the Cloud Gateway proxy.`,
    );
  const base = normalizeBaseUrl(
    credentials.baseUrl ?? definition.defaultBaseUrl ?? "",
  );
  const url = new URL(base);
  const prefix = base.pathname.replace(/\/+$/, "");
  const headers = authHeaders(providerId, credentials.apiKey);
  const model = options.model;
  const temperature =
    typeof options.temperature === "number" ? options.temperature : undefined;
  const maxTokens =
    typeof options.maxTokens === "number" ? options.maxTokens : undefined;
  const messages = options.messages;

  if (definition.protocol === "anthropic") {
    url.pathname = `${prefix}/messages`;
    const body = {
      model,
      max_tokens: maxTokens ?? 1024,
      messages: messages
        .filter((message) => message.role !== "system")
        .map((message) => ({ role: message.role, content: message.content })),
    };
    const system = joinSystemMessages(messages);
    if (system) body.system = system;
    if (temperature !== undefined) body.temperature = temperature;
    return { url: url.toString(), headers, body };
  }

  if (definition.protocol === "google") {
    // Model ids such as `tunedModels/abc` carry a real slash that stays a path
    // separator; every other character is percent-encoded.
    const modelPath = String(model)
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/");
    url.pathname = `${prefix}/models/${modelPath}:generateContent`;
    const contents = messages
      .filter((message) => message.role !== "system")
      .map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }],
      }));
    const body = { contents };
    const system = joinSystemMessages(messages);
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    if (temperature !== undefined || maxTokens !== undefined) {
      body.generationConfig = {
        ...(temperature !== undefined ? { temperature } : {}),
        ...(maxTokens !== undefined ? { maxOutputTokens: maxTokens } : {}),
      };
    }
    return { url: url.toString(), headers, body };
  }

  url.pathname = `${prefix}/chat/completions`;
  const body = {
    model,
    messages: messages.map(({ role, content }) => ({ role, content })),
  };
  if (temperature !== undefined) body.temperature = temperature;
  if (maxTokens !== undefined) body.max_tokens = maxTokens;
  return { url: url.toString(), headers, body };
}

/**
 * Extract the assistant text from a provider chat response, in the same shape
 * for every protocol.
 */
export function parseChatResponse(providerId, payload) {
  const definition = getProviderDefinition(providerId);
  const root = asRecord(payload);

  if (definition.protocol === "anthropic") {
    const blocks = Array.isArray(root.content) ? root.content : [];
    const answer = blocks
      .map(asRecord)
      .filter(
        (block) => block.type === "text" && typeof block.text === "string",
      )
      .map((block) => block.text)
      .join("");
    return { text: answer, model: text(root.model) };
  }

  if (definition.protocol === "google") {
    const candidates = Array.isArray(root.candidates) ? root.candidates : [];
    const first = asRecord(candidates[0]);
    const parts = asRecord(first.content).parts;
    const answer = Array.isArray(parts)
      ? parts
          .map(asRecord)
          .map((part) => (typeof part.text === "string" ? part.text : ""))
          .join("")
      : "";
    return {
      text: answer,
      model: text(root.modelVersion),
      finishReason: text(first.finishReason),
    };
  }

  const choices = Array.isArray(root.choices) ? root.choices : [];
  const firstChoice = asRecord(choices[0]);
  const message = asRecord(firstChoice.message);
  const content = message.content;
  const answer =
    typeof content === "string"
      ? content
      : Array.isArray(content)
        ? content
            .map(asRecord)
            .map((part) => (typeof part.text === "string" ? part.text : ""))
            .join("")
        : "";
  return {
    text: answer,
    model: text(root.model),
    finishReason: text(firstChoice.finish_reason),
  };
}
