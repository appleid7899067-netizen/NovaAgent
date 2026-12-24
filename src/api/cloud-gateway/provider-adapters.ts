import { listProviderModels as listModels } from "../../../scripts/cloud-gateway/providers.mjs";
import type { ProviderId } from "./provider-registry";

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

export function listProviderModels(
  options: ListProviderModelsOptions,
): Promise<ProviderModel[]> {
  return listModels(options) as Promise<ProviderModel[]>;
}
