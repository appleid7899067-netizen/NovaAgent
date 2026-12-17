# Model Gateway — ตัวไหนเรียกได้จากเครื่องนี้

> สำรวจจริง 2026-12-10 · ทดสอบ 2 ทาง: Python tool (เครื่องนี้) + Vercel Sandbox (gVisor, iad1)
> บริบท: ต้องการ "สมัครใหม่แล้วมีเครดิตฟรีทดสอบโมเดล" → ดู [ScriptRun API](scriptrun-openai-compatible-api.md)

## สรุปสถานะ

| ผู้ให้บริการ | endpoint | ผลทดสอบ | ใช้ได้ไหม |
|---|---|---|---|
| **GitHub Models** | `models.github.ai/inference/...` | `200 text/plain "OK"` ทุก path | 🚫 **retired 30 ก.ค. 2026** |
| **ScriptRun.ai** | `scriptrun.ai/v1/chat/completions` | key ถูก → `403 API access disabled` | ⚠️ ต้องขอ admin |
| **OpenRouter** | `openrouter.ai/api/v1/models` | `200` JSON · 474 โมเดล (14 ตัว `:free`) | ✅ ขอแค่ key ฟรี |
| **Groq** | `api.groq.com/openai/v1/models` | `401 Invalid API Key` | ✅ live |
| **Cerebras** | `api.cerebras.ai/v1/chat/completions` | `401 Wrong API Key` | ✅ live |
| **Together AI** | `api.together.xyz/v1/models` | `401 Missing API key` | ✅ live |
| **Google (AI Studio / Gemini)** | `generativelanguage.googleapis.com/v1beta/models` | `403 Permission denied on the service` | ✅ ปกติ — เพราะไม่ส่ง key |
| **Vercel (sandbox/MCP)** | `api.vercel.com` | `200` จริงครบชุด | ✅ ผ่าน [hands.py](../../state/README.md) |
| **GitHub API** (ไม่ใช่โมเดล) | `api.github.com/user` | `200` → `appleid7899067-netizen` | ✅ PAT ยังใช้ได้ |

## 🛑 หลุมพรางที่เพิ่งตกไป

**"OK" ไม่ใช่คำตอบจริง** — `models.github.ai` ตอนนี้เป็น stub ที่ตอบ `200 OK` แบบ `text/plain` กับ *ทุก path* รวม path ที่ไร้สาระเช่น `/definitely-not-a-path-xyz`

ถ้าไม่ทันสังเกต จะตีความผิดว่า "API ทำงานแต่คืนค่าประหลาด" → **กฎ: ทุกครั้งที่ทดสอบ API ต้องส่ง path ที่ควรมีคำตอบต่างกัน (เช่น path ผิด, ไม่มี auth) เพื่อ prove ว่ามันตอบตาม logic จริง ไม่ใช่ echo ค่าคงที่**

อีกหลุม: 403 ≠ ถูกบล็อกเสมอไป — Google ให้ 403 เมื่อ *ไม่มี key* ซึ่งแปลว่า service มีชีวิต

## ✅ ลำดับที่แนะนำ (ฟรี + ไม่ต้องขออนุญาตใคร)

1. **OpenRouter** → สมัครได้ key ฟรีทันที, มี 14 โมเดล `:free`, คีย์เดียวครอบหลายค่าย
2. **Groq / Cerebras** → free tier เร็ว, ไม่ต้องผูกบัตร
3. **Together AI** → มีโมเดล `-Free` (คิวช้า)
4. ScriptRun → รอ admin เปิดสิทธิ์ก่อน (Telegram [t.me/scriptrunai](https://t.me/scriptrunai) / `support@scriptrun.ai`)

## โมเดล `:free` ที่เห็นบน OpenRouter ตอนสแกน (14 ตัว)

`nvidia/nemotron-3.5-super-vl`, `nvidia/nemotron-3.5-lightning`, `nvidia/nemotron-3-ultra-550b-a55b`,
`nvidia/nemotron-3-nano-omni-30b-a3b-reasoning`, `google/gemma-4-26b-a4b-it`, `google/gemma-4-31b-it`,
`liquid/lfm-3-1.7b`, `meta/muse-ember-1.1`, `recursive/flint-v1.1`, `scaledown/toolcall` ฯลฯ

## 🆓 Pollinations — ทาง keyless (พิสูจน์แล้วว่าใช้งานได้)

ไม่ต้องสมัคร ไม่ต้องมี key ไม่ต้องบัตร — เหมาะกับ "ขอทดสอบโมเดลเดี๋ยวนี้"

```python
import requests
from urllib.parse import quote
q = "1+1 เท่ากับเท่าไหร่"
r = requests.get("https://text.pollinations.ai/" + quote(q),
                 params={"model": "openai-fast", "referrer": "my-app"}, timeout=60)
print(r.text)          # → "2"
```

| เรื่อง | รายละเอียด |
|---|---|
| Endpoint | `GET https://text.pollinations.ai/{prompt}` (+ `/models`) |
| Limit **anon** | **1 ข้อความ / 45 วินาที / IP** → เกินได้ `402 Free limit reached` |
| โมเดล anon ที่เห็น | `openai-fast` (ตัว `openai` โดนตัดเหลือ fast ตอน quota หมด) |
| ตรวจซ้ำ | ✅ ยิงห่าง 33 วิ ได้คำตอบไทยยาว 3 ข้อถูกต้อง = ไม่ฟลุค |
| ภาพ | `https://image.pollinations.ai/prompt/{prompt}` ก็ keyless เช่นกัน |

## 🆓 OpenCode (เพิ่ม 2026-12-10) — CLI โมเดลฟรี ไม่ต้อง key

`opencode run "..."` หลัง **sign out** ใช้โมเดลฟรีของ OpenCode Zen (ที่เห็น = `big-pickle`) · ~7 วิ/คำตอบ
- ติดตั้งไม่ต้องมี node: โหลด `opencode-linux-x64-baseline.tar.gz` จาก [github.com/anomalyco/opencode/releases](https://github.com/anomalyco/opencode/releases) → 273 MB binary เดียว
- ⚠️ ตัว `-musl` ใช้ไม่ได้บน glibc distro (`cannot execute: required file not found`)
- ใช้เป็น provider ของ [AIPass](aipass-playground.md) ได้ → ได้ multi-agent ฟรีทั้ง fleet

## 🚧 Vercel AI Gateway — เห็น catalog แต่เรียกไม่ได้ถ้าไม่ผูกบัตร

ผ่าน MCP ใช้ `vcp_` token ได้เลย: `list_ai_gateway_models` = **535 โมเดล** ✅
แต่ `generate_ai_gateway_text` = `403 ... add a credit card` **แม้เลือกโมเดล price 0** 🚫
รายละเอียด + schema → [Vercel AI Gateway](vercel-ai-gateway.md)

## 🆕 freeaiapikey.com — gateway ที่ `OPENAI_API_BASE` ชี้อยู่ (ตรวจ 2026-12-12)

`https://api.freeaiapikey.com/v1` + Bearer key เดียวกับ env `OPENAI_API_KEY` → **ใช้ได้จริง 200**

- `/v1/models` คืน **14 ตัว**: `claude-opus-5.5 / opus-5 / opus-4.8 / sonnet-5.5`, `gpt-6.2-sol / gpt-6-Astra / gpt-5.6-sol`, `kimi-k3.1-pro`, `claude-fable-5.1`
- ⚠️ ไม่มี `:free` suffix แต่เรียกได้ — ใช้เป็น backend สำรองชั้นเดียวกับ Apexie
- กับดัก: reasoning model + `max_tokens` ต่ำ → `content: null` (token หมดกับ `reasoning`) → ส่ง ≥400 หรือ `reasoning_effort:"low"`
- ⚠️ **key นี้ไม่ใช่ของ OpenRouter** — ยิงไป `openrouter.ai/api/v1` ได้ `401 Invalid API key: ... start with "sk-or-"`
- ⚠️ endpoint `/api/v1/key` ของ OpenRouter ใช้ test ความจริงของ key ได้ (401 = ไม่ใช่ key OR)

## Arena API (ยืนยัน 2026-12-10)

- Cloudflare block ที่เห็นช่วงแรก **เป็นของชั่วคราว** → ยิงตรงจากเครื่องนี้ได้แล้ว (200) ถ้ากลับโดนอีกให้ fallback ไป sandbox อัตโนมัติ (โค้ด `state/arena.py` ทำไว้แล้ว)
- **39 โมเดล** เรียกได้ ต้องมีเครดิตในบัญชี + `usage.cost` บอก USD ต่อ request
- รายละเอียด + ราคาที่วัดได้ → [Arena AI](../entities/arena-ai.md)

## โยงกับ
- [ScriptRun.ai — OpenAI-compatible API](scriptrun-openai-compatible-api.md)
- [Vercel AI Gateway](vercel-ai-gateway.md)
- การยิงจาก shell อิสระ: `with Hands().shell() as vm:` → ดู [state/README.md](../../state/README.md)
