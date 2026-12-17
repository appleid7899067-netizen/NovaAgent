# Vercel AI Gateway — ผ่าน Vercel MCP (ทดสอบจริง)

> 2026-12-10 · ใช้ `vcp_` project token ผ่าน [hands.py](../../state/README.md)
> เกี่ยวข้อง: [Model Gateway ตัวไหนเรียกได้](model-gateway-access.md) · [ScriptRun API](scriptrun-openai-compatible-api.md)

## TL;DR

**เห็นแต่กินไม่ได้** — token เดิมเรียก catalog + usage ได้ครบ (535 โมเดล)
แต่ tool ที่ *generate* ตอบ **403 ทุกตัวแม้เป็นโมเดลฟรี** เพราะ Vercel บังคับ**ผูกบัตรเครดิต**ก่อนใช้เครดิตฟรี

## 🚪 ทางเข้าที่ถูกต้อง

| อย่าง | ค่า |
|---|---|
| Host จริงของ AI Gateway | `https://ai-gateway.vercel.sh/v1` (OpenAI-compatible) |
| ❌ ไม่ใช่ | `gateway.ai.vercel.com` (SSL error / ไม่ resolve จากเครื่องนี้) |
| Key ที่มันต้องการ | `AI_GATEWAY_API_KEY` = token `AIGateway_...` ของทีม — **คนละตัวกับ `vcp_`/`vcu_`** |
| ทางลัด | ผ่าน **Vercel MCP** (`mcp.vercel.com`) ใช้ token เดิมของเราได้เลย |

MCP มี tool เกี่ยวกับ gateway 19 ตัว เช่น `list_ai_gateway_models`, `generate_ai_gateway_text`,
`generate_ai_gateway_image`, `create_ai_gateway_api_key`, `get_ai_gateway_usage`

### Schema ของ `generate_ai_gateway_text`
```
required: teamId, model, messages
model        → แบบ "creator/model" เช่น anthropic/claude-sonnet-5, openai/gpt-5
system       → optional
maxOutputTokens → สูงสุด 32000 (default 8000)
temperature  → optional
```

## 📊 ผลทดสอบ (team `team_wJCMvBl6HPXQSrX8UZfiOW6Q`)

| call | ผล |
|---|---|
| `list_ai_gateway_models` | ✅ **535 โมเดล** (language / image / video / embedding + pricing ต่อ token) |
| `get_ai_gateway_usage` | ✅ `{"rows": []}` = ยังไม่เคยใช้ |
| `list_ai_gateway_virtual_models` | ✅ ว่าง (ยังไม่เคย set) |
| `generate_ai_gateway_text` (qwen3.7-flash) | 🚫 `403 To use free AI Gateway credit, add a credit card` |
| generate ด้วย 7 โมเดล **price = 0** | 🚫 403 ข้อความเดียวกันหมด |

### โมเดล language ที่ pricing = 0 ใน catalog (7 ตัว)
`meta/muse-ember-1.1` · `nvidia/nemotron-3.5-lightning-free` · `recursive/flint-v1.1` ·
`reflection/beam-contributor` · `scaledown/toolcall` · `stealth/glyph-cluster` · `subquadratic/subq-savant-1.4`

→ **"ฟรี" ของ Vercel = ฟรีค่า token แต่ยังต้องใช้บัตรเป็นหลักประกันตัวตน**

## 🧭 สรุป

ถ้าไม่อยากผูกบัตร → Vercel ใช้ได้แค่ *metadata* + sandbox (ซึ่งมี shell อิสระ เอาไปยิงเจ้าอื่นได้)
ตัวเลือก keyless ที่พิสูจน์แล้ว: **Pollinations** → ดูหัวข้อ Pollinations ใน [Model Gateway](model-gateway-access.md)
