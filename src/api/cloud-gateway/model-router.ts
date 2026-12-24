import {
  isRetryableProviderError as isRetryableProviderErrorShared,
  rankCandidates as rankCandidatesShared,
  routeModel as routeModelShared,
} from "../../../scripts/cloud-gateway/router.mjs";

export interface ModelCandidate {
  id: string;
  provider: string;
  model: string;
  priority: number;
  enabled?: boolean;
  capabilities?: string[];
}

export interface RouteRequest {
  candidates: ModelCandidate[];
  requiredCapabilities?: string[];
  maxAttempts?: number;
}

export interface RouteAttempt<T> {
  candidate: ModelCandidate;
  result: T;
}

export function isRetryableProviderError(error: unknown): boolean {
  return isRetryableProviderErrorShared(error);
}

export function rankCandidates(
  candidates: ModelCandidate[],
  requiredCapabilities: string[] = [],
): ModelCandidate[] {
  return rankCandidatesShared(
    candidates,
    requiredCapabilities,
  ) as ModelCandidate[];
}

export function routeModel<T>(
  request: RouteRequest,
  execute: (candidate: ModelCandidate) => Promise<T>,
): Promise<RouteAttempt<T>> {
  return routeModelShared(request, execute) as Promise<RouteAttempt<T>>;
}
