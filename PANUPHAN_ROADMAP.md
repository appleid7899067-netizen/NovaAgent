# PANUPHAN Cloud Gateway

This increment adds a provider registry, provider model-list adapters, a metadata-only credential vault, and deterministic model routing.

## Included

- Provider registry: OpenAI, Anthropic, Google Gemini, OpenRouter, OpenAI-compatible endpoints, OpenHands, and CowAgent.
- Model discovery adapters for OpenAI, Anthropic, Google Gemini, OpenRouter, and OpenAI-compatible APIs.
- Remote provider endpoints require HTTPS. HTTP is permitted only for localhost development endpoints.
- Credential metadata is stored through the existing `SecretsService`; list operations expose names and descriptions only.
- Model routing sorts by explicit priority, filters disabled and capability-incompatible candidates, removes duplicates, bounds attempts, and retries only transient failures.

## Runtime credential limitation

The cloud Secrets API used by this application does not expose a value-read operation. Credentials can be saved and their configured state can be displayed, but this vault cannot yet retrieve cloud-stored values for runtime model execution. Do not treat credential storage as proof that provider execution is connected.

## Integration boundary

`routeModel` accepts an executor callback. It provides routing and retry policy but is not itself wired to the Agent Server completion API. A follow-up integration must supply that executor and resolve credentials through a supported secure runtime path.

## Completion execution

`completion-executor.ts` now supplies that executor for the hosted and gateway providers:

- `createCompletionExecutor(request, options)` returns the `(candidate) => Promise<ChatCompletion>`
  callback that `routeModel` expects. Each candidate is called on its own provider API: OpenAI-style
  `/chat/completions` (OpenAI, OpenRouter, OpenAI-compatible), Anthropic `/messages`, and Google
  `models/{model}:generateContent`.
- `routeCompletion(request, candidates, options)` combines the executor with `routeModel`, so a
  transient provider failure (5xx, 408/409/425/429, timeout, network `TypeError`) moves on to the
  next candidate while a 4xx provider error stops routing.
- Provider endpoints go through the shared HTTPS-only URL guard; `openai-compatible` needs an
  explicit `baseUrls` entry because it has no default.
- Credentials arrive through the caller's `resolveCredential` callback, which keeps the limitation
  above intact: the cloud Secrets API cannot read stored values. A provider without a credential
  fails with a named error instead of sending an unauthenticated request.
- `openhands` and `cow` are runtime providers. The gateway does not know their wire protocol, so
  `runtimeCompletion` must be supplied; without it the attempt fails loudly instead of vanishing.

Remaining gap: no agent-server-backed `runtimeCompletion` implementation ships yet. That hook is
where the Agent Server completion client plugs in once its credential path exists.
