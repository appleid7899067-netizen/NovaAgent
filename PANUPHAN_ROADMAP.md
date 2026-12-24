# PANUPHAN Cloud Gateway

This increment adds a provider registry, provider model-list adapters, a metadata-only credential vault, deterministic model routing, a same-origin server proxy, and the Settings → Cloud Gateway screen that drives it.

## Included

- Provider registry: OpenAI, Anthropic, Google Gemini, OpenRouter, OpenAI-compatible endpoints, OpenHands, and CowAgent.
- Model discovery adapters for OpenAI, Anthropic, Google Gemini, OpenRouter, and OpenAI-compatible APIs.
- Remote provider endpoints require HTTPS. HTTP is permitted only for localhost development endpoints.
- Model routing sorts by explicit priority, filters disabled and capability-incompatible candidates, removes duplicates, bounds attempts, and retries only transient failures.
- Shared core (`scripts/cloud-gateway/providers.mjs`, `router.mjs`) used by both the browser wrappers in `src/api/cloud-gateway/` and the server proxy, so the provider table and routing policy cannot drift.

## Server proxy (`/cloud-gateway/*`)

The browser never holds provider keys. It calls the same-origin proxy:

| Route | Purpose |
| --- | --- |
| `GET /cloud-gateway/health` | Proxy liveness, configured provider ids, whether auth is required |
| `GET /cloud-gateway/providers` | Provider catalog with configured state, endpoint and env var names (never key values) |
| `GET /cloud-gateway/models?provider=<id>` | Model listing executed with the server-side key |
| `POST /cloud-gateway/chat` | Chat turn routed via `routeModel` with bounded failover |

Credentials come from the server environment only:

- `CLOUD_GATEWAY_<PROVIDER>_API_KEY` (falls back to `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `GOOGLE_API_KEY`, `OPENROUTER_API_KEY`).
- `CLOUD_GATEWAY_<PROVIDER>_BASE_URL` for endpoint overrides; `CLOUD_GATEWAY_OPENAI_COMPATIBLE_BASE_URL` is required for the OpenAI-compatible provider. Caller-supplied endpoints are ignored (no SSRF through request bodies).
- `CLOUD_GATEWAY_ACCESS_TOKEN` gates the proxy. When it (or the host server's session key) is set, requests must present `Authorization: Bearer <token>` or `X-Session-API-Key`. Without a token the proxy serves only loopback dev/desktop binds and fails closed elsewhere, including Vercel.

Where it is mounted:

- Vite dev middleware (`vite.config.ts`) — reads `CLOUD_GATEWAY_*` from `.env*`.
- `scripts/static-server.mjs` (Docker, desktop, static builds).
- `api/cloud-gateway/[...path].ts` with a `vercel.json` rewrite for Vercel deployments.

## UI (Settings → Cloud Gateway)

`src/components/features/settings/cloud-gateway/` shows proxy status, per-provider readiness plus the env var names to set, a "Load models" action that goes through the proxy, and a route tester that sends one prompt through `POST /cloud-gateway/chat` across the discovered chat models. The access token is entered in the page and kept in `sessionStorage` only.

## Remaining boundaries

- `CredentialVault` still stores metadata-only credentials through `SecretsService`; the proxy does not read those values (the cloud Secrets API has no value-read operation). Execution uses the server env vars above.
- The OpenAI-compatible provider covers Chat Completions (`POST /chat/completions`); streaming responses are not proxied yet — `/chat` returns a completed answer.
