import { getAgentServerSessionApiKey } from "#/api/agent-server-config";
import type { ProviderModel } from "./provider-adapters";
import type { ProviderId } from "./provider-registry";

/**
 * Browser client for the same-origin Cloud Gateway proxy
 * (`scripts/cloud-gateway/proxy.mjs`). Provider keys never reach this module:
 * the proxy reports configured state and env var names only.
 */

export const CLOUD_GATEWAY_BASE_PATH = "/cloud-gateway";

/** The access token lives in sessionStorage so it is not persisted at rest. */
export const CLOUD_GATEWAY_TOKEN_STORAGE_KEY = "cloud-gateway-access-token";

export interface CloudGatewayAttempt {
  provider: string;
  model: string;
  ok: boolean;
  providerStatus?: number;
}

export interface CloudGatewayHealth {
  ok: true;
  service: string;
  authRequired: boolean;
  configuredProviders: ProviderId[];
}

export interface CloudGatewayProviderStatus {
  id: ProviderId;
  name: string;
  category: string;
  supportsModelListing: boolean;
  supportsChat: boolean;
  requiresBaseUrl: boolean;
  apiKeyEnvKey: string;
  baseUrlEnvKey: string;
  fallbackApiKeyEnvKeys: string[];
  baseUrl: string | null;
  baseUrlOverridden: boolean;
  baseUrlError?: string;
  configured: boolean;
}

export interface CloudGatewayStatus {
  health: CloudGatewayHealth;
  providers: CloudGatewayProviderStatus[];
}

export interface CloudGatewayChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface CloudGatewayChatCandidate {
  provider: ProviderId;
  model: string;
  priority?: number;
  enabled?: boolean;
  capabilities?: string[];
}

export interface CloudGatewayChatRequest {
  messages: CloudGatewayChatMessage[];
  candidates: CloudGatewayChatCandidate[];
  requiredCapabilities?: string[];
  maxAttempts?: number;
  temperature?: number;
  maxTokens?: number;
}

export interface CloudGatewayChatResult {
  text: string;
  provider: ProviderId;
  model: string;
  requestedModel: string;
  candidateId: string;
  finishReason: string | null;
  attempted: CloudGatewayAttempt[];
}

/**
 * `proxy_unreachable` is client-side (no HTTP response); every other code is
 * the proxy's own `error.code`.
 */
export type CloudGatewayErrorCode =
  | "proxy_unreachable"
  | "gateway_disabled"
  | "unauthorized"
  | "provider_not_configured"
  | "no_configured_candidates"
  | "no_eligible_candidates"
  | "provider_request_failed"
  | "provider_unreachable"
  | "invalid_base_url"
  | "invalid_request"
  | "invalid_messages"
  | "invalid_candidates"
  | "invalid_provider"
  | "invalid_json"
  | "model_listing_unsupported"
  | "provider_chat_unsupported"
  | "unsupported_media_type"
  | "payload_too_large"
  | "method_not_allowed"
  | "not_found"
  | "internal_error";

export interface CloudGatewayErrorDetails {
  envKey?: string;
  baseUrlEnvKey?: string;
  providerStatus?: number;
  attempted?: CloudGatewayAttempt[];
}

export class CloudGatewayError extends Error {
  readonly status: number;
  readonly code: CloudGatewayErrorCode | string;
  readonly details: CloudGatewayErrorDetails;

  constructor(
    status: number,
    code: CloudGatewayErrorCode | string,
    message: string,
    details: CloudGatewayErrorDetails = {},
  ) {
    super(message);
    this.name = "CloudGatewayError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function readCloudGatewayToken(): string {
  if (typeof window === "undefined") return "";
  try {
    return (
      window.sessionStorage.getItem(CLOUD_GATEWAY_TOKEN_STORAGE_KEY)?.trim() ??
      ""
    );
  } catch {
    return "";
  }
}

export function writeCloudGatewayToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = token.trim();
    if (trimmed) {
      window.sessionStorage.setItem(CLOUD_GATEWAY_TOKEN_STORAGE_KEY, trimmed);
    } else {
      window.sessionStorage.removeItem(CLOUD_GATEWAY_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Storage unavailable (private mode): the token just isn't remembered.
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function readText(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

async function readJson(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function cloudGatewayRequest<T>(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = readCloudGatewayToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const sessionKey = getAgentServerSessionApiKey();
  if (sessionKey) headers["X-Session-API-Key"] = sessionKey;
  let body: string | undefined;
  if (init.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.body);
  }

  let response: Response;
  try {
    response = await fetch(`${CLOUD_GATEWAY_BASE_PATH}${path}`, {
      method: init.method ?? "GET",
      headers,
      body,
      signal: init.signal,
      credentials: "same-origin",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    throw new CloudGatewayError(
      0,
      "proxy_unreachable",
      "Cloud Gateway proxy is not reachable from this page.",
    );
  }

  const payload = await readJson(response);
  if (!response.ok || payload === null) {
    const error = asRecord(asRecord(payload).error);
    const code =
      readText(error.code) ??
      (payload === null ? "proxy_unreachable" : "internal_error");
    const message =
      readText(error.message) ??
      (payload === null
        ? "Cloud Gateway proxy is not reachable from this page."
        : `Cloud Gateway request failed with HTTP ${response.status}.`);
    throw new CloudGatewayError(response.status, code, message, {
      envKey: readText(error.envKey),
      baseUrlEnvKey: readText(error.baseUrlEnvKey),
      providerStatus:
        typeof error.providerStatus === "number"
          ? error.providerStatus
          : undefined,
      attempted: Array.isArray(error.attempted)
        ? (error.attempted as CloudGatewayAttempt[])
        : undefined,
    });
  }
  return payload as T;
}

export function fetchCloudGatewayHealth(
  signal?: AbortSignal,
): Promise<CloudGatewayHealth> {
  return cloudGatewayRequest<CloudGatewayHealth>("/health", { signal });
}

export async function fetchCloudGatewayProviders(
  signal?: AbortSignal,
): Promise<CloudGatewayProviderStatus[]> {
  const response = await cloudGatewayRequest<{
    providers: CloudGatewayProviderStatus[];
  }>("/providers", { signal });
  return Array.isArray(response.providers) ? response.providers : [];
}

export async function fetchCloudGatewayStatus(
  signal?: AbortSignal,
): Promise<CloudGatewayStatus> {
  const [health, providers] = await Promise.all([
    fetchCloudGatewayHealth(signal),
    fetchCloudGatewayProviders(signal),
  ]);
  return { health, providers };
}

export async function fetchCloudGatewayModels(
  provider: ProviderId,
  signal?: AbortSignal,
): Promise<ProviderModel[]> {
  const response = await cloudGatewayRequest<{
    provider: ProviderId;
    models: ProviderModel[];
  }>(`/models?provider=${encodeURIComponent(provider)}`, { signal });
  return Array.isArray(response.models) ? response.models : [];
}

export function sendCloudGatewayChat(
  request: CloudGatewayChatRequest,
  signal?: AbortSignal,
): Promise<CloudGatewayChatResult> {
  return cloudGatewayRequest<CloudGatewayChatResult>("/chat", {
    method: "POST",
    body: request,
    signal,
  });
}
