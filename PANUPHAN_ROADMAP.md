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
