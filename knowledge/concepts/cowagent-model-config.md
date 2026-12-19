# CowAgent — ระบบตั้งค่าโมเดล (Model configuration)

ที่มา: อ่านโค้ดจริง `cow-kernel/config.py`, `models/bot_factory.py`, `models/model_catalog.py` + ไฟล์ config บนเครื่องนี้ (2026-12-20)

## 1. ไฟล์ config อยู่ตรงไหน
- **global**: `<data_root>/.cow/config.json` (บน Android = `/data/data/ai.cowagent.app/files/.cow/config.json`)
  - source deploy ใช้ CWD (**./**), desktop/mobile ใช้ `COW_DATA_DIR` (~/.cow) → config ไม่หายตอนอัปเดต
  - ไม่มีไฟล์ → fallback ไป `cow-kernel/config-template.json`
  - corrupt (เฉพาะ bundled app) → backup + สร้างใหม่จาก template อัตโนมัติ
- **per-session override**: `<workspace>/session_prefs.json` → `sessions.<channel>::<session_id>` = `{provider, model, permission, members}`
- **per-agent model catalog (overlay)**: `<workspace>/system/models.json` → `providers.<provider_id>.{overrides[], hidden[]}`

## 2. คีย์หลักที่กำหนดโมเดล
| คีย์ | หน้าที่ |
|---|---|
| `model` | ชื่อโมเดลจริงที่ส่งไป API |
| `bot_type` | provider id: `openai` / `deepseek` / `claude` / `cowagent` / **`custom:<id>`** · ว่าง = เดาจากชื่อโมเดล |
| `<provider>_api_key` / `_api_base` | คีย์และ base ของ provider ในตัว (open_ai_, claude_, deepseek_, qianfan_, dashscope_, gemini_, ark_, minimax_, moonshot_, …) |
| `custom_providers[]` | `{id, name, api_key, api_base, model}` — OpenAI-compatible หลายเจ้า เรียกผ่าน `bot_type: "custom:<id>"` |
| `chat_fallback` | `{enabled, chain:[{provider, model}]}` — chain ไม่จำกัดความยาว ข้ามตัวซ้ำ/ตัวหลักอัตโนมัติ |
| `enable_thinking` / `reasoning_effort` | โหมดคิดลึก + ระดับ reasoning (ค่าใช้ได้แล้วแต่ provider) |
| `reasoning_effort_by_model` | `{"<provider>:<model>": "<value>"}` ทับค่ากลobal รายโมเดล |
| `agent_max_context_tokens` / `_turns` / `agent_max_steps` | งบ context / จำนวนเทิร์น / สเต็ปของ agent mode |
| `embedding_provider` / `embedding_model` | โมเดล embedding แยกจากโมเดลแชท |

## 3. เส้นทางการ resolve (bot_factory)
`bot_type` → `custom:<id>` / `openai` / `chatgpt` / `custom` → `ChatGPTBot(credential_bot_type)` (OpenAI-compatible)
`cowagent` → `ChatGPTBot(cowagent)` · `claude` → `ClaudeAPIBot` · `gemini` → `GoogleGeminiBot` · `deepseek` → `DeepSeekBot` … · ไม่รู้จัก → `agent.plugin.provider_factory()`

## 4. Model catalog (`system/models.json`) = overlay ไม่ใช่ replacement
- `overrides`: แก้/เพิ่มโมเดล (ชื่อเดิม = ทับ preset, ชื่อใหม่ = โมเดลเพิ่ม)
- `hidden`: tombstone ลบ preset ไม่ให้กลับมา
- `capabilities`: `text | vision | video | image | embedding | asr | tts` → คุมว่าโผล่ในช่องไหน (dropdown แชทเอาเฉพาะ `text`)
- `alias`: ชื่อโชว์ใน picker (req/บันทึกใช้ชื่อจริงเสมอ) · `context_window` override ได้
- provider `custom:*` ไม่มี preset → `overrides` คือลิสต์โมเดลทั้งหมด
- ของเก่า `provider_model_catalog` ใน config.json ถูก migrate เข้า overlay อัตโนมัติ

## 5. สถานะบนเครื่องนี้ (2026-12-20)
- active: `bot_type=custom:4ac864bf` (name `ui`, base `https://api.sandbase.ai/v1`) · `model=deepseek/deepseek-v4.1-flash:free`
- custom providers 6 เจ้า: `free`→aipass.one · `t`→api.arena.ai · `apexie`→api.apexie.online · `openqi`→openrouter (api_base เขียนเป็น `/api/v1/models` ⚠️ น่าจะต้องเป็น `/api/v1`) · `to` (sandbase, `free`) · `ui` (sandbase, deepseek-v4.1-flash:free)
- `enable_thinking=true` · `reasoning_effort=high` · `agent_max_context_tokens=200000` · `agent_permission_mode=workspace-write`
- `chat_fallback` **ไม่มีในไฟล์ = ปิด** (ไม่มี fallback chain)
- embedding: `openai` + `text-embedding-3-small`
- session_prefs มี 11 session ย้อนหลัง ใช้ provider ผสมกัน (openai gpt-5.6-luna/gpt-6.2-sol, cowagent deepseek-v4-flash, custom:* หลายตัว)

## 6. กับดักที่เจอ
- `custom:<id>` ต้องมี entry ใน `custom_providers` ด้วย id ตรงกัน ไม่งั้นสร้าง bot ไม่ได้
- เปลี่ยน `model` อย่างเดียวไม่สลับ provider ถ้า `bot_type` ถูกตั้งไว้ (โหมด custom)
- `openqi` api_base ชี้ไป `/api/v1/models` (endpoint list) ไม่ใช่ base ของ chat → เรียกแชทจะ 404
- `to` กับ `ui` ชี้ base เดียวกัน (sandbase) แต่คนละ id/model → ซ้ำซ้อน
