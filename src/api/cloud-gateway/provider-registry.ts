import {
  PROVIDER_REGISTRY as SHARED_PROVIDER_REGISTRY,
  getProviderDefinition as findProviderDefinition,
  isProviderId as isSharedProviderId,
  listProviders as listSharedProviders,
} from "../../../scripts/cloud-gateway/providers.mjs";

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "openrouter"
  | "openai-compatible"
  | "openhands"
  | "cow";

export type ProviderCategory = "hosted" | "gateway" | "compatible" | "runtime";

export type ProviderProtocol = "openai" | "anthropic" | "google";

export interface ProviderDefinition {
  id: ProviderId;
  name: string;
  category: ProviderCategory;
  supportsModelListing: boolean;
  defaultBaseUrl?: string;
  credentialPrefix: string;
  /** Prefix for the server proxy's `<prefix>_API_KEY` / `<prefix>_BASE_URL`. */
  envPrefix: string;
  /** Generic operator env vars accepted when the prefixed key is unset. */
  fallbackEnvKeys: readonly string[];
  /** Wire protocol the proxy speaks for this provider; null for runtimes. */
  protocol: ProviderProtocol | null;
}

export const PROVIDER_REGISTRY =
  SHARED_PROVIDER_REGISTRY as unknown as readonly ProviderDefinition[];

export function getProviderDefinition(
  provider: ProviderId,
): ProviderDefinition {
  return findProviderDefinition(provider) as ProviderDefinition;
}

export function isProviderId(value: string): value is ProviderId {
  return isSharedProviderId(value);
}

export function listProviders(): readonly ProviderDefinition[] {
  return listSharedProviders() as readonly ProviderDefinition[];
}
