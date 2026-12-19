# OpenHands Cloud API (app.all-hands.dev) — ต่อจากแอปได้ตรง ๆ

> ต่อสำเร็จ 2026-12-20 · บัญชี `wirunxdthn26@gmail.com` · key `sk-oh-…` อยู่ใน env_config `OPENHANDS_CLOUD_API_KEY` + `state/openhands_token.json` (600)

## 🔑 Auth — 2 ทาง

1. **Device flow (ไม่ต้องคัดลอกคีย์)** — ใช้ตอนนี้:
   - `POST https://app.all-hands.dev/oauth/device/authorize` → `{device_code, user_code, verification_uri, verification_uri_complete, expires_in:600, interval:5}`
   - ให้ผู้ใช้เปิด `verification_uri_complete` แล้วกดยืนยัน (ต้องล็อกอินเว็บก่อน)
   - `POST /oauth/device/token` (form: `device_code=…`) → ระหว่างรอได้ `400 {"error":"authorization_pending"}` → พอ approve ได้ `{access_token:"sk-oh-…", token_type:"Bearer", expires_in:null}`
   - ใช้เวลา ~93 วิในรอบเรา · token = API key ปกติ ใช้ `Authorization: Bearer`
2. **API key** — สร้างที่ https://app.all-hands.dev/settings/api-keys (เห็นครั้งเดียว)

## 📡 Endpoints ที่ใช้จริง (V1)

| งาน | method path |
|---|---|
| ตัวตน | `GET /api/v1/users/me` → email, language, … |
| เครดิต | `GET /api/billing/credits` → `{"credits":"0.00"}` |
| subscription | `GET /api/billing/subscription-access` → `null` |
| key ที่ใช้อยู่ | `GET /api/keys/current` → name/id/org (ไม่คืนคีย์) |
| list conv | `GET /api/v1/app-conversations/search?limit=20` → `items[]` (id, sandbox_id, execution_status, sandbox_status, title, updated_at) |
| count | `GET /api/v1/app-conversations/count` |
| เริ่ม conv | `POST /api/v1/app-conversations` body `{initial_message:{role:"user",content:[{type:"text",text}]}, llm_model?, selected_repository?, title?, sandbox_id?}` → `AppConversationStartTask` (id = task id, ต้อง poll) |
| รอ start-task | `GET /api/v1/app-conversations/start-tasks?ids=<task_id>` → READY → `app_conversation_id` |
| ส่งข้อความ | `POST /api/v1/app-conversations/{id}/send-message` `{content:[…], run:true}` |
| events | `GET /api/v1/conversation/{id}/events/search?limit=` |
| ไฟล์ | `GET /api/v1/app-conversations/{id}/file?file_path=/workspace/...` |
| diff | `GET /api/v1/app-conversations/{id}/git/diff?path=…` · `/git/changes` |
| pause/resume | `PATCH /api/v1/app-conversations/{id}` · `POST /api/v1/sandboxes/{id}/pause|resume` |
| ลบ | `DELETE /api/v1/app-conversations/{id}` |
| ui | `https://app.all-hands.dev/conversations/{id}` |

OpenAPI ครบ 156 paths: https://docs.openhands.dev/openapi/openhands-cloud.json · index: https://docs.openhands.dev/llms.txt

## ⚠️ ข้อเท็จจริงที่วัดได้ (2026-12-20)

- บัญชีนี้ **เครดิต 0.00**, subscription = null → เริ่ม conversation ใหม่น่าจะติด billing (ยังไม่ได้ลอง — เปลือง)
- มี conversation เก่า 2 อัน **PAUSED**: `8fb33a83…` "สร้างข่าว AI รายวัน" (19 ธ.ค. 15:54), `ee62082d…` "หวัดดี" (19 ธ.ค. 19:17)
- **ไม่มี Discord integration** — integrations มี GitHub/GitLab/Bitbucket/Slack/Jira เท่านั้น
  - ทางเชื่อม Discord ได้เอง: (ก) Discord bot → เรียก API (หรือ lyra-mcp) (ข) event-based automation รับ custom webhook URL → trigger automation
  - webhooks ที่มี: `POST /api/v1/webhooks/conversations` (conversation update), `/api/v1/webhooks/events/{conversation_id}`, `GET /api/v1/webhooks/secrets`
  - ไม่มีฟิลด์ `webhook_url` ในสคีมา → outbound ต้อง poll events เอง
- `GET /api/billing/has-payment-method` คืน HTML (ไม่ใช่ JSON) → parse ไม่ได้
- หน้า pricing: Open Source ฟรี (self-host), Teams $500/เดือน 10 users, Enterprise custom

## 🧰 Client ใน workspace

- `state/openhands.py` — `OpenHands()` อ่านคีย์จาก env `OPENHANDS_CLOUD_API_KEY` หรือ `state/.openhands_key`
  · `me()` · `credits()` · `conversations(limit=)` · `start(prompt, repo=, confirm=True)` · `wait_start(task_id)` · `wait(id)` · `events(id)` · `ui_url(id)`
- `state/openhands_token.json` (600) — `{api_key, created, note}`
- lyra-mcp v1.5.0 มี `lyra_openhands` (action=me|credits|list|get|task|events|start|send|pause|resume|delete|models|repos|branches|file|diff|ui) — **ยัง deploy ไม่ได้** เพราะ Vercel token หลุด scope (403 `bossnu`)

## 🔗 เกี่ยวเนื่อง

- [lyra-mcp บน Vercel](self-hosted-mcp-on-vercel.md) — ที่วาง tool `lyra_openhands`
- [Model gateway ที่เรียกได้](model-gateway-access.md)
