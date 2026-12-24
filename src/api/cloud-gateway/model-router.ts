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

const TRANSIENT_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EAI_AGAIN",
  "ENETUNREACH",
]);

const NETWORK_FAILURE_MESSAGE =
  /fetch failed|failed to fetch|networkerror|load failed/i;

export function isRetryableProviderError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const value = error as { status?: unknown; code?: unknown; cause?: unknown };
  if (typeof value.status === "number")
    return [408, 409, 425, 429].includes(value.status) || value.status >= 500;
  if (typeof value.code === "string") return TRANSIENT_CODES.has(value.code);
  if (error instanceof TypeError) {
    // fetch rejects with a TypeError whose cause carries the socket error code.
    const cause = value.cause;
    if (cause && typeof cause === "object") {
      const causeCode = (cause as { code?: unknown }).code;
      if (typeof causeCode === "string") return TRANSIENT_CODES.has(causeCode);
    }
    // Other TypeErrors are bugs in the executor or our own code, not transient
    // provider failures, so only recognised network failures fail over.
    return NETWORK_FAILURE_MESSAGE.test(error.message);
  }
  return false;
}

export function rankCandidates(
  candidates: ModelCandidate[],
  requiredCapabilities: string[] = [],
): ModelCandidate[] {
  const seen = new Set<string>();
  return (
    candidates
      .filter((candidate) => candidate.enabled !== false)
      // A candidate whose provider does not report capabilities is unknown, not
      // incompatible: filtering it out would drop every model from such providers.
      .filter((candidate) =>
        requiredCapabilities.every(
          (capability) =>
            candidate.capabilities === undefined ||
            candidate.capabilities.includes(capability),
        ),
      )
      .sort(
        (a, b) =>
          a.priority - b.priority ||
          a.provider.localeCompare(b.provider) ||
          a.model.localeCompare(b.model),
      )
      .filter((candidate) => {
        const key = `${candidate.provider}:${candidate.model}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
  );
}

export async function routeModel<T>(
  request: RouteRequest,
  execute: (candidate: ModelCandidate) => Promise<T>,
): Promise<RouteAttempt<T>> {
  const candidates = rankCandidates(
    request.candidates,
    request.requiredCapabilities,
  );
  const maxAttempts = Math.max(
    1,
    Math.min(request.maxAttempts ?? candidates.length, candidates.length),
  );
  let lastError: unknown;
  let attempts = 0;
  for (const candidate of candidates) {
    if (attempts >= maxAttempts) break;
    attempts += 1;
    try {
      return { candidate, result: await execute(candidate) };
    } catch (error) {
      lastError = error;
      if (!isRetryableProviderError(error)) throw error;
    }
  }
  if (lastError) throw lastError;
  throw new Error(
    "No eligible model candidates are available for this request.",
  );
}
