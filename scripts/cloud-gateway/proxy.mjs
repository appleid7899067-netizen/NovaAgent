/**
 * Cloud Gateway server proxy.
 *
 * The same-origin half of the Cloud Gateway: the browser calls
 * `/cloud-gateway/*` and this handler talks to the model providers with keys
 * read from the server's environment. Provider keys never enter a response —
 * `/providers` reports configured state and the env var name only.
 *
 * Routes (under `/cloud-gateway`):
 *   GET  /health                     proxy liveness + configured providers
 *   GET  /providers                  provider catalog with configured state
 *   GET  /models?provider=<id>       model listing through a server-side key
 *   POST /chat                       routed chat turn (failover via routeModel)
 *
 * Trust model: when `CLOUD_GATEWAY_ACCESS_TOKEN` or the host server's session
 * key is configured, every request must present it as `Authorization: Bearer`
 * or `X-Session-API-Key`. With neither configured the proxy answers only when
 * the caller passed `allowAnonymous: true` (loopback dev / desktop); elsewhere
 * it fails closed with `gateway_disabled` so a public deployment cannot spend
 * the operator's provider keys by accident. Caller-supplied endpoints are never
 * honoured: base URLs come from the registry or `CLOUD_GATEWAY_<ID>_BASE_URL`.
 *
 * Mounted by: vite dev middleware (vite.config.ts), scripts/static-server.mjs,
 * and the Vercel function api/cloud-gateway/[...path].ts.
 */

import { createHash, timingSafeEqual } from "node:crypto";

import { readRequestBody } from "../http-body.mjs";
import {
  buildChatRequest,
  describeProvider,
  getProviderDefinition,
  isProviderId,
  listProviderModels,
  listProviders,
  parseChatResponse,
  resolveProviderRuntime,
} from "./providers.mjs";
import { isRetryableProviderError, routeModel } from "./router.mjs";

export const CLOUD_GATEWAY_PREFIX = "/cloud-gateway";

const MAX_BODY_BYTES = 1024 * 1024;
const MAX_MESSAGES = 50;
const MAX_MESSAGE_CHARS = 32_000;
const MAX_CANDIDATES = 10;
const MAX_ATTEMPTS = 5;
const MAX_CAPABILITIES = 8;
const MAX_CAPABILITY_CHARS = 32;
const MODEL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:/@+-]{0,199}$/;
const ROLES = new Set(["system", "user", "assistant"]);
const CHAT_PROVIDER_TIMEOUT_MS = 60_000;

class GatewayRequestError extends Error {
  constructor(status, code, message, details, headers) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.headers = headers;
  }
}

/** A provider answered with a non-2xx status; `status` makes it retryable. */
class ProviderRequestError extends Error {
  constructor(status, provider, model) {
    super(`Provider request failed with HTTP ${status}.`);
    this.status = status;
    this.provider = provider;
    this.model = model;
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readHeader(headers, name) {
  if (typeof headers?.get === "function") return headers.get(name) ?? undefined;
  const value = headers?.[name] ?? headers?.[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}

function digest(value) {
  return createHash("sha256").update(value, "utf8").digest();
}

function matchesToken(candidate, tokens) {
  if (typeof candidate !== "string" || !candidate) return false;
  const hashed = digest(candidate);
  return tokens.some((token) => timingSafeEqual(hashed, digest(token)));
}

function parseChatBody(body) {
  if (!isPlainObject(body))
    throw new GatewayRequestError(
      400,
      "invalid_request",
      "Request body must be a JSON object.",
    );

  const rawMessages = body.messages;
  if (
    !Array.isArray(rawMessages) ||
    rawMessages.length === 0 ||
    rawMessages.length > MAX_MESSAGES
  )
    throw new GatewayRequestError(
      400,
      "invalid_messages",
      `messages must be an array of 1-${MAX_MESSAGES} chat messages.`,
    );
  const messages = rawMessages.map((raw) => {
    if (!isPlainObject(raw)) throw invalidMessages();
    const { role, content } = raw;
    if (typeof role !== "string" || !ROLES.has(role)) throw invalidMessages();
    if (
      typeof content !== "string" ||
      content.length === 0 ||
      content.length > MAX_MESSAGE_CHARS
    )
      throw invalidMessages();
    return { role, content };
  });
  if (!messages.some((message) => message.role !== "system"))
    throw new GatewayRequestError(
      400,
      "invalid_messages",
      "At least one user or assistant message is required.",
    );

  const rawCandidates = body.candidates;
  if (
    !Array.isArray(rawCandidates) ||
    rawCandidates.length === 0 ||
    rawCandidates.length > MAX_CANDIDATES
  )
    throw new GatewayRequestError(
      400,
      "invalid_candidates",
      `candidates must be an array of 1-${MAX_CANDIDATES} models.`,
    );
  const candidates = rawCandidates.map((raw, index) => {
    if (!isPlainObject(raw)) throw invalidCandidates();
    const { provider, model } = raw;
    if (typeof provider !== "string" || !isProviderId(provider))
      throw invalidCandidates();
    const definition = getProviderDefinition(provider);
    if (!definition.protocol)
      throw new GatewayRequestError(
        400,
        "provider_chat_unsupported",
        `${definition.name} does not support chat through the Cloud Gateway proxy.`,
      );
    if (typeof model !== "string" || !MODEL_ID_PATTERN.test(model))
      throw invalidCandidates();
    const priority = raw.priority === undefined ? index : raw.priority;
    if (typeof priority !== "number" || !Number.isFinite(priority))
      throw invalidCandidates();
    if (raw.enabled !== undefined && typeof raw.enabled !== "boolean")
      throw invalidCandidates();
    let capabilities;
    if (raw.capabilities !== undefined) {
      if (
        !Array.isArray(raw.capabilities) ||
        raw.capabilities.length > MAX_CAPABILITIES ||
        raw.capabilities.some(
          (entry) =>
            typeof entry !== "string" ||
            entry.length === 0 ||
            entry.length > MAX_CAPABILITY_CHARS,
        )
      )
        throw invalidCandidates();
      capabilities = [...raw.capabilities];
    }
    const id =
      typeof raw.id === "string" && raw.id.length > 0 && raw.id.length <= 100
        ? raw.id
        : `${provider}:${model}`;
    return {
      id,
      provider,
      model,
      priority,
      ...(raw.enabled !== undefined ? { enabled: raw.enabled } : {}),
      ...(capabilities ? { capabilities } : {}),
    };
  });

  let requiredCapabilities = ["chat"];
  if (body.requiredCapabilities !== undefined) {
    if (
      !Array.isArray(body.requiredCapabilities) ||
      body.requiredCapabilities.length > MAX_CAPABILITIES ||
      body.requiredCapabilities.some(
        (entry) =>
          typeof entry !== "string" ||
          entry.length === 0 ||
          entry.length > MAX_CAPABILITY_CHARS,
      )
    )
      throw new GatewayRequestError(
        400,
        "invalid_request",
        "requiredCapabilities must be a short list of capability names.",
      );
    requiredCapabilities = [...body.requiredCapabilities];
  }

  let maxAttempts;
  if (body.maxAttempts !== undefined) {
    if (
      !Number.isInteger(body.maxAttempts) ||
      body.maxAttempts < 1 ||
      body.maxAttempts > MAX_ATTEMPTS
    )
      throw new GatewayRequestError(
        400,
        "invalid_request",
        `maxAttempts must be an integer from 1 to ${MAX_ATTEMPTS}.`,
      );
    maxAttempts = body.maxAttempts;
  }

  let temperature;
  if (body.temperature !== undefined) {
    if (
      typeof body.temperature !== "number" ||
      !Number.isFinite(body.temperature) ||
      body.temperature < 0 ||
      body.temperature > 2
    )
      throw new GatewayRequestError(
        400,
        "invalid_request",
        "temperature must be a number from 0 to 2.",
      );
    temperature = body.temperature;
  }

  let maxTokens;
  if (body.maxTokens !== undefined) {
    if (
      !Number.isInteger(body.maxTokens) ||
      body.maxTokens < 1 ||
      body.maxTokens > 8192
    )
      throw new GatewayRequestError(
        400,
        "invalid_request",
        "maxTokens must be an integer from 1 to 8192.",
      );
    maxTokens = body.maxTokens;
  }

  return {
    messages,
    candidates,
    requiredCapabilities,
    maxAttempts,
    temperature,
    maxTokens,
  };
}

function invalidMessages() {
  return new GatewayRequestError(
    400,
    "invalid_messages",
    `Each message needs a system/user/assistant role and up to ${MAX_MESSAGE_CHARS} characters of content.`,
  );
}

function invalidCandidates() {
  return new GatewayRequestError(
    400,
    "invalid_candidates",
    "Each candidate needs a registered provider and a valid model id.",
  );
}

/**
 * @param {object} [options]
 * @param {Record<string, string | undefined>} [options.env]
 * @param {typeof fetch} [options.fetchImpl]
 * @param {string | null} [options.sessionApiKey] Host server's session key;
 *   accepted as an access token when no explicit token is configured.
 * @param {boolean} [options.allowAnonymous] Serve without a token. Only pass
 *   this for loopback dev/desktop servers.
 * @param {(message: string) => void} [options.log]
 */
export function createCloudGatewayProxy({
  env = process.env,
  fetchImpl = fetch,
  sessionApiKey = null,
  allowAnonymous = false,
  log = (message) => console.warn(`[cloud-gateway] ${message}`),
} = {}) {
  const accessTokens = [];
  const explicitToken = env.CLOUD_GATEWAY_ACCESS_TOKEN?.trim();
  if (explicitToken) accessTokens.push(explicitToken);
  const hostSessionKey =
    typeof sessionApiKey === "string" ? sessionApiKey.trim() : "";
  if (hostSessionKey && !accessTokens.includes(hostSessionKey))
    accessTokens.push(hostSessionKey);

  function authorize(headers) {
    if (accessTokens.length === 0) {
      if (allowAnonymous) return;
      throw new GatewayRequestError(
        503,
        "gateway_disabled",
        "Cloud Gateway proxy is disabled on this server. Set CLOUD_GATEWAY_ACCESS_TOKEN to enable it.",
      );
    }
    const authorization = readHeader(headers, "authorization")?.trim() ?? "";
    const bearer = /^Bearer\s+(.+)$/i.exec(authorization)?.[1]?.trim();
    const presentedSessionKey = readHeader(
      headers,
      "x-session-api-key",
    )?.trim();
    if (
      matchesToken(bearer, accessTokens) ||
      matchesToken(presentedSessionKey, accessTokens)
    )
      return;
    throw new GatewayRequestError(
      401,
      "unauthorized",
      "Cloud Gateway requires an access token.",
    );
  }

  async function handleModels(searchParams) {
    const provider = searchParams.get("provider") ?? "";
    if (!isProviderId(provider))
      throw new GatewayRequestError(
        400,
        "invalid_provider",
        "provider must be a registered Cloud Gateway provider.",
      );
    const definition = getProviderDefinition(provider);
    if (!definition.supportsModelListing)
      throw new GatewayRequestError(
        400,
        "model_listing_unsupported",
        `${definition.name} does not expose model listing through this adapter.`,
      );
    const runtime = resolveProviderRuntime(provider, env);
    if (!runtime.configured || !runtime.baseUrl) {
      if (runtime.baseUrlError)
        throw new GatewayRequestError(
          500,
          "invalid_base_url",
          runtime.baseUrlError,
        );
      throw new GatewayRequestError(
        409,
        "provider_not_configured",
        `${definition.name} is not configured on the server. Set ${runtime.apiKeyEnvKey}.`,
        {
          envKey: runtime.apiKeyEnvKey,
          ...(definition.id === "openai-compatible"
            ? { baseUrlEnvKey: runtime.baseUrlEnvKey }
            : {}),
        },
      );
    }
    try {
      const models = await listProviderModels({
        provider,
        apiKey: runtime.apiKey,
        baseUrl: runtime.baseUrl,
        fetchImpl,
      });
      return { status: 200, body: { provider, models } };
    } catch (error) {
      throw new GatewayRequestError(
        502,
        "provider_request_failed",
        error instanceof Error
          ? error.message
          : "Provider model listing failed.",
      );
    }
  }

  async function handleChat(bodyText) {
    let parsedBody;
    try {
      parsedBody = bodyText ? JSON.parse(bodyText) : null;
    } catch {
      throw new GatewayRequestError(
        400,
        "invalid_json",
        "Request body must be valid JSON.",
      );
    }
    const request = parseChatBody(parsedBody);

    const eligible = [];
    const unconfigured = [];
    for (const candidate of request.candidates) {
      const runtime = resolveProviderRuntime(candidate.provider, env);
      if (runtime.configured && runtime.baseUrl) {
        eligible.push({ candidate, runtime });
      } else {
        unconfigured.push({
          provider: candidate.provider,
          envKey: runtime.apiKeyEnvKey,
          ...(candidate.provider === "openai-compatible"
            ? { baseUrlEnvKey: runtime.baseUrlEnvKey }
            : {}),
        });
      }
    }
    if (eligible.length === 0)
      throw new GatewayRequestError(
        409,
        "no_configured_candidates",
        "None of the requested providers are configured on this server.",
        { unconfigured },
      );

    const runtimeByCandidate = new Map(
      eligible.map((entry) => [entry.candidate, entry.runtime]),
    );
    const attempted = [];
    let attempt;
    try {
      attempt = await routeModel(
        {
          candidates: eligible.map((entry) => entry.candidate),
          requiredCapabilities: request.requiredCapabilities,
          ...(request.maxAttempts !== undefined
            ? { maxAttempts: request.maxAttempts }
            : {}),
        },
        async (candidate) => {
          const runtime = runtimeByCandidate.get(candidate);
          try {
            const upstream = buildChatRequest(
              candidate.provider,
              {
                model: candidate.model,
                messages: request.messages,
                ...(request.temperature !== undefined
                  ? { temperature: request.temperature }
                  : {}),
                ...(request.maxTokens !== undefined
                  ? { maxTokens: request.maxTokens }
                  : {}),
              },
              { apiKey: runtime.apiKey, baseUrl: runtime.baseUrl },
            );
            // AbortSignal.timeout is missing from some test/webview runtimes;
            // the request still works without the timeout there.
            const signal =
              typeof AbortSignal !== "undefined" &&
              typeof AbortSignal.timeout === "function"
                ? AbortSignal.timeout(CHAT_PROVIDER_TIMEOUT_MS)
                : undefined;
            const response = await fetchImpl(upstream.url, {
              method: "POST",
              headers: upstream.headers,
              body: JSON.stringify(upstream.body),
              ...(signal ? { signal } : {}),
            });
            if (!response.ok)
              throw new ProviderRequestError(
                response.status,
                candidate.provider,
                candidate.model,
              );
            let payload;
            try {
              payload = await response.json();
            } catch {
              throw new Error("Provider returned a non-JSON response.");
            }
            const result = parseChatResponse(candidate.provider, payload);
            attempted.push({
              provider: candidate.provider,
              model: candidate.model,
              ok: true,
            });
            return result;
          } catch (error) {
            attempted.push({
              provider: candidate.provider,
              model: candidate.model,
              ok: false,
              ...(typeof error?.status === "number"
                ? { providerStatus: error.status }
                : {}),
            });
            throw error;
          }
        },
      );
    } catch (error) {
      if (error instanceof GatewayRequestError) throw error;
      if (error instanceof ProviderRequestError)
        throw new GatewayRequestError(
          502,
          "provider_request_failed",
          error.message,
          {
            provider: error.provider,
            model: error.model,
            providerStatus: error.status,
            attempted,
          },
        );
      if (
        error instanceof Error &&
        error.message.startsWith("No eligible model candidates")
      )
        throw new GatewayRequestError(
          400,
          "no_eligible_candidates",
          error.message,
          { attempted },
        );
      if (isRetryableProviderError(error))
        throw new GatewayRequestError(
          502,
          "provider_unreachable",
          "Could not reach any configured model provider.",
          { attempted },
        );
      throw new GatewayRequestError(
        502,
        "provider_request_failed",
        error instanceof Error ? error.message : "Provider request failed.",
        { attempted },
      );
    }

    return {
      status: 200,
      body: {
        text: attempt.result.text,
        provider: attempt.candidate.provider,
        model: attempt.result.model ?? attempt.candidate.model,
        requestedModel: attempt.candidate.model,
        candidateId: attempt.candidate.id,
        finishReason: attempt.result.finishReason ?? null,
        attempted,
      },
    };
  }

  async function handleCore({
    method,
    pathname,
    searchParams,
    headers,
    bodyText,
  }) {
    authorize(headers);
    const relative =
      pathname === CLOUD_GATEWAY_PREFIX
        ? "/"
        : pathname.startsWith(`${CLOUD_GATEWAY_PREFIX}/`)
          ? pathname.slice(CLOUD_GATEWAY_PREFIX.length)
          : null;
    if (relative === null)
      throw new GatewayRequestError(
        404,
        "not_found",
        "Unknown Cloud Gateway route.",
      );

    if (method === "GET") {
      if (relative === "/" || relative === "/health") {
        const configuredProviders = listProviders()
          .filter(
            (provider) => resolveProviderRuntime(provider.id, env).configured,
          )
          .map((provider) => provider.id);
        return {
          status: 200,
          body: {
            ok: true,
            service: "cloud-gateway-proxy",
            authRequired: accessTokens.length > 0,
            configuredProviders,
          },
        };
      }
      if (relative === "/providers") {
        return {
          status: 200,
          body: {
            providers: listProviders().map((provider) =>
              describeProvider(provider.id, env),
            ),
          },
        };
      }
      if (relative === "/models") return handleModels(searchParams);
      throw new GatewayRequestError(
        404,
        "not_found",
        "Unknown Cloud Gateway route.",
      );
    }

    if (method === "POST") {
      if (relative === "/chat") return handleChat(bodyText);
      throw new GatewayRequestError(
        404,
        "not_found",
        "Unknown Cloud Gateway route.",
      );
    }

    throw new GatewayRequestError(
      405,
      "method_not_allowed",
      "Method not allowed.",
      undefined,
      { Allow: "GET, POST" },
    );
  }

  function errorResponse(error) {
    if (error instanceof GatewayRequestError) {
      return {
        status: error.status,
        body: {
          error: {
            code: error.code,
            message: error.message,
            ...(error.details ?? {}),
          },
        },
        headers: error.headers,
      };
    }
    log(
      `request failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    return {
      status: 500,
      body: {
        error: {
          code: "internal_error",
          message: "Cloud Gateway proxy failed.",
        },
      },
    };
  }

  return {
    prefix: CLOUD_GATEWAY_PREFIX,

    /**
     * Handle a same-origin Fetch API request. Used by tests and any runtime
     * that already speaks Request/Response.
     */
    async handleFetch(request) {
      const url = new URL(request.url);
      const method = request.method.toUpperCase();
      let bodyText;
      try {
        if (method === "POST") {
          const contentType = (
            readHeader(request.headers, "content-type") ?? ""
          )
            .split(";")[0]
            .trim()
            .toLowerCase();
          if (contentType !== "application/json")
            throw new GatewayRequestError(
              415,
              "unsupported_media_type",
              "Send JSON with Content-Type: application/json.",
            );
          bodyText = await request.text();
          if (bodyText.length > MAX_BODY_BYTES)
            throw new GatewayRequestError(
              413,
              "payload_too_large",
              "Request body is too large.",
            );
        }
        const result = await handleCore({
          method,
          pathname: url.pathname,
          searchParams: url.searchParams,
          headers: request.headers,
          bodyText,
        });
        return new Response(JSON.stringify(result.body), {
          status: result.status,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            ...(result.headers ?? {}),
          },
        });
      } catch (error) {
        const response = errorResponse(error);
        return new Response(JSON.stringify(response.body), {
          status: response.status,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            ...(response.headers ?? {}),
          },
        });
      }
    },

    /**
     * Node request handler for static-server / ingress-style servers. Returns
     * true when the URL belongs to `/cloud-gateway`, so the caller can fall
     * through to its other routes otherwise.
     */
    handleHttp(req, res) {
      const rawUrl = req.url ?? "/";
      const queryIndex = rawUrl.indexOf("?");
      const pathPart = queryIndex === -1 ? rawUrl : rawUrl.slice(0, queryIndex);
      if (
        pathPart !== CLOUD_GATEWAY_PREFIX &&
        !pathPart.startsWith(`${CLOUD_GATEWAY_PREFIX}/`)
      )
        return false;

      void (async () => {
        try {
          const method = (req.method ?? "GET").toUpperCase();
          if (method !== "GET" && method !== "POST") {
            writeNodeJson(
              res,
              405,
              {
                error: {
                  code: "method_not_allowed",
                  message: "Method not allowed.",
                },
              },
              { Allow: "GET, POST" },
            );
            return;
          }
          let bodyText;
          if (method === "POST") {
            const contentType = String(req.headers["content-type"] ?? "")
              .split(";")[0]
              .trim()
              .toLowerCase();
            if (contentType !== "application/json") {
              writeNodeJson(res, 415, {
                error: {
                  code: "unsupported_media_type",
                  message: "Send JSON with Content-Type: application/json.",
                },
              });
              return;
            }
            try {
              const buffer = await readRequestBody(req, MAX_BODY_BYTES);
              bodyText = buffer.toString("utf8");
            } catch {
              writeNodeJson(res, 413, {
                error: {
                  code: "payload_too_large",
                  message: "Request body is too large.",
                },
              });
              return;
            }
          }
          const url = new URL(rawUrl, "http://cloud-gateway.local");
          const result = await handleCore({
            method,
            pathname: url.pathname,
            searchParams: url.searchParams,
            headers: req.headers,
            bodyText,
          });
          writeNodeJson(res, result.status, result.body, result.headers);
        } catch (error) {
          const response = errorResponse(error);
          writeNodeJson(res, response.status, response.body, response.headers);
        }
      })();

      return true;
    },
  };
}

function writeNodeJson(res, status, body, extraHeaders = {}) {
  if (res.headersSent) {
    res.end();
    return;
  }
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
    ...(extraHeaders ?? {}),
  });
  res.end(payload);
}
