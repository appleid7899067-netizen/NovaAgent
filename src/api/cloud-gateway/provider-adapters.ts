import { getProviderDefinition, type ProviderId } from "./provider-registry";
import { normalizeProviderBaseUrl } from "./provider-url";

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

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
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
    const capabilities = Array.isArray(item.supportedGenerationMethods)
      ? item.supportedGenerationMethods.filter(
          (entry): entry is string => typeof entry === "string",
        )
      : undefined;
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
  const base = normalizeProviderBaseUrl(
    options.baseUrl ?? definition.defaultBaseUrl ?? "",
  );
  const headers = new Headers({ Accept: "application/json" });
  const url = new URL(`${base.toString()}/models`);
  if (options.apiKey) {
    if (options.provider === "anthropic") {
      headers.set("x-api-key", options.apiKey);
      headers.set("anthropic-version", "2023-06-01");
    } else if (options.provider === "google") {
      url.searchParams.set("key", options.apiKey);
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
