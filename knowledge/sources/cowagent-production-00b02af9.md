# CowAgent Production (Railway)

**URL**: https://cowagent-production-00b02af9.up.railway.app

## Overview
- Public instance of the **CowAgent console** (OpenHands front‑end) hosted on Railway.
- Serves a web UI for connecting a local Cow workspace via QR code or manual address.
- Provides an **OpenAI‑compatible API surface** under `/v1/…` (e.g. `/v1/chat/completions`).
- Requires an **API key** (Bearer token) – unauthenticated requests receive `401`.
- CORS: pre‑flight `OPTIONS` returns `405` (method not allowed) but normal `GET` requests succeed and include `Access‑Control‑Allow‑Origin: *`.
- Health endpoint: `/api/health` returns `{"status":"ok"}` (200).
- Version endpoint: `/api/version` returns JSON with version `2.3.1` and a flag `update_supported: false`.
- The UI exposes an API‑key entry field (`COW$API_KEY_LABEL`) and shows errors via `COW$ERR_KEY`, `COW$ERR_HOST`, etc.
- No JDK/Android SDK on the server – building APK must be done locally.

## Relevant API Endpoints
| Path | Method | Auth | Description |
|------|--------|------|-------------|
| `/api/health` | GET | none | Simple health check (`{"status":"ok"}`). |
| `/api/version` | GET | none | Returns version info (`{"version":"2.3.1",...}`). |
| `/v1/models` | GET | Bearer token | Returns available model list (401 without key). |
| `/v1/chat/completions` | POST | Bearer token | OpenAI‑style chat completion endpoint. |
| `/v1/embeddings` | GET/POST | – | Not implemented (404). |

## How the App Connects
- **QR code** encodes a Cow payload like `cowagent://connect?host=…&key=…` which is parsed by `src/api/backend-registry/cow-endpoint.ts`.
- **Manual address** uses the same parser (`parsePlainAddress`).
- Validation is performed by `validateLocalBackend`, which probes `/api/settings` (auth) and `/server_info` (version floor) – see `src/api/agent-server-compatibility.ts`.

## Useful Front‑end Keys
- `COW$TITLE`, `COW$SUBTITLE` – modal title & description.
- `COW$HOST_LABEL`, `COW$HOST_PLACEHOLDER`, `COW$HOST_HELPER` – host input.
- `COW$API_KEY_LABEL`, `COW$API_KEY_HELPER` – API‑key input.
- Error keys: `COW$ERR_HOST`, `COW$ERR_INSECURE`, `COW$ERR_UNREACHABLE`, `COW$ERR_KEY`, `COW$ERR_OLD_SERVER`.

## How to Use
1. In the **NovaAgent** app, open *Add Backend* → *Cow agent*.
2. Scan the QR code shown at the above URL, or paste the address `https://cowagent-production-00b02af9.up.railway.app`.
3. Provide a valid API key (e.g. a test key for a local OpenAI‑compatible server) to enable `/v1/chat/completions`.
4. The app will run `validateLocalBackend` to confirm connectivity before storing the backend.

---
*Collected 2026‑12‑22 via automated probing.*