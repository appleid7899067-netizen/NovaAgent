# ScriptRun.ai — OpenAI-compatible API

> ถอดรหัสจาก docs + ทดสอบ endpoint จริง เมื่อ 2026-12-10
> ของ: PIXEL LORIS IT SERVICES L.L.C. · [scriptrun.ai](https://scriptrun.ai) · docs: <https://docs.scriptrun.ai>

## TL;DR

เรียกโมเดลได้ **จริง** ผ่าน gateway แบบ OpenAI-compatible 50+ โมเดล (GPT, Claude, Llama, Mistral, Qwen…)
มีแผนฟรี $0 = **250 SR tokens ≈ 75 API requests** ไม่ต้องผูกบัตร (ตามหน้า Pricing)

## 🎯 สอง API คนละโลก (จุดที่งงง่ายที่สุด)

| | Platform API | Model Gateway |
|---|---|---|
| Path | `https://scriptrun.ai/api/v1/` | `https://scriptrun.ai/v1/` |
| ใช้ทำอะไร | projects, workflows, scenarios, api-keys, billing | เรียกโมเดล (chat/completions) |
| Auth header | `X-Api-Key: <key>` | `Authorization: Bearer <key>` (แบบ OpenAI) |
| Backend | Django REST (เห็น API root 71 endpoints) | proxy ไป provider แล้วคืน response เดิม |

docs เน้นว่า `/v1/...` **ไม่ได้อยู่ใต้** `/api/v1/` เพื่อให้ OpenAI SDK ต่อ `base_url` แล้ว append path ได้เอง

## 🔌 Chat Completions

```
POST https://scriptrun.ai/v1/chat/completions
Authorization: Bearer <ScriptRun API Key>
Content-Type: application/json
```

Body = มาตรฐาน OpenAI (`model`, `messages`, + พารามิเตอร์อื่น pass-through) · รองรับ streaming, tools/functions, embeddings, vision

**ใช้กับ OpenAI SDK:**
```python
from openai import OpenAI
client = OpenAI(api_key="<key>", base_url="https://scriptrun.ai/v1")
r = client.chat.completions.create(model="gpt-4o",
        messages=[{"role":"user","content":"Hello!"}])
```

## 🧪 ผลทดสอบจริง (ไม่มี key)

| probe | ผล | แปลว่า |
|---|---|---|
| `POST /v1/chat/completions` ไม่มี auth | `403 Authentication credentials were not provided.` | endpoint มีชีวิต ✅ |
| `POST` + `Bearer sr_fake` | `403 Invalid API Key` | ผ่าน auth layer ของ gateway |
| `POST` + `X-Api-Key: sr_fake` | `401 Invalid API key.` (คนละ format กับข้างบน) | อีกรouteหนึ่ง — ใช้ X-Api-Key แทนได้ |
| `GET /v1/models` | `404` (HTML ของ Next.js) | **ไม่มี** listing endpoint → ต้องรู้ชื่อโมเดลเอง |
| `GET /api/v1/` ไม่ใช้ key | `200` + รายชื่อ 71 endpoints | API root เปิดรายการไว้สาธารณะ |
| `GET /api/v1/plans/` | `200 []` | ต้องมี key ถึงเห็นข้อมูล |

## 🚫 สถานะบัญชีจริง (ทดสอบ 2026-12-10)

key ใช้งานได้ (เก็บใน env `SCRIPTRUN_API_KEY`) แต่ถูกระงับสิทธิ์ API:

| ยิงด้วย key จริง | คำตอบ |
|---|---|
| `POST /v1/chat/completions` | `403 {"detail":"API access disabled"}` |
| `GET /api/v1/*` (ทุก endpoint) | `401 {"detail": "API Access denied."}` |

**อ่าน message ให้ออก** — ต่างจาก key ปลอมที่จะตอบ `Invalid API key.`
→ `API Access denied` = *auth ผ่าน* แต่ *permission ปิด* (คนละเรื่องกับรหัสผิด)

**วิธีแก้** (docs ระบุไว้ตรง ๆ): ต้องขอสิทธิ์จาก admin ก่อน
- Telegram: <https://t.me/scriptrunai>
- Email: `support@scriptrun.ai` (ซ่อนด้วย Cloudflare obfuscation ในหน้า docs)

## ⚠️ ข้อจำกัดที่ควรรู้

- **ไม่มี `/v1/models`** → ชื่อโมเดลต้องดูจาก UI หรือหน้า pricing
- ต้อง **ขอสิทธิ์จาก admin** กว่า key ยิงได้ (docs ระบุชัด) — default limit 60 req/min
- rate/retry มี smart routing + failover ระหว่าง provider อัตโนมัติ
- สร้าง key ที่ **Profile → API keys → Create API Key** (หน้า `/profile/about` เป็นโปรไฟล์ล้วน ๆ ไม่ใช่ docs)

## 🔗 เบาะแสที่กว่าจะหา base URL เจอ

หน้าเว็บเป็น SPA → `web_fetch` เห็นแต่ nav. ต้องไล่จาก
`HTML home` → grep JS chunks หา host → เจอ `docs.scriptrun.ai` → `sitemap.xml` → `/api/chat-completions`

## เกี่ยวข้อง
- [Gmail App Password vs รหัสบัญชี](gmail-app-password-imap-smtp.md) — อีกบริการที่ auth แบบ Bearer vs custom headerต่างกัน
- โทนเดียวกับ [OpenRouter / proxy gateway] ที่อยู่ในรายงาน [AI Daily](../sources/ai-daily-2026-12-10.md)
