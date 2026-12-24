import { getProviderDefinition, type ProviderId } from "./provider-registry";

export interface ProviderModel {
  id: string;
  name: string;
  provider: ProviderId;
  contextLength?: number;
  capabilities?: string[];
}

export interface ListProviderModelsOptions {
  provider: ProviderId;
  apiKey?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

function normalizeBaseUrl(input: string): URL {
  let url: URL;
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

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** Google reports generation methods; map them onto the shared vocabulary. */
const GOOGLE_METHOD_CAPABILITIES: Record<string, string> = {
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
function parseCapabilities(
  provider: ProviderId,
  item: Record<string, unknown>,
): string[] | undefined {
  let raw: string[] = [];
  if (provider === "google" && Array.isArray(item.supportedGenerationMethods)) {
    raw = item.supportedGenerationMethods.flatMap((method) => {
      if (typeof method !== "string") return [];
      const capability = GOOGLE_METHOD_CAPABILITIES[method];
      return capability ? [capability] : [];
    });
  } else if (Array.isArray(item.capabilities)) {
    raw = item.capabilities.filter(
      (entry): entry is string => typeof entry === "string",
    );
  }
  const unique = [...new Set(raw)];
  return unique.length > 0 ? unique : undefined;
}

function parseModels(provider: ProviderId, payload: unknown): ProviderModel[] {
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

export async function listProviderModels(
  options: ListProviderModelsOptions,
): Promise<ProviderModel[]> {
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
