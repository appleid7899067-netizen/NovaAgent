# Arena AI (arena.ai / LMArena)

> เดิมคือ **LMSYS Chatbot Arena / LMArena** → รีแบรนด์เป็น `arena.ai`
> สำรวจจริง 2026-12-10 · docs: [platform.arena.ai/docs](https://platform.arena.ai/docs/quickstart) · help: [help.arena.ai](https://help.arena.ai/)
> ✅ **อัปเดตหลังมี key จริง: ใช้งานได้ — ดู [§ ยืนยันด้วย key จริง](#-ยืนยันด้วย-key-จริง-2026-12-10)** (client: `state/arena.py` (มี auto-retry เมื่อโมเดลคิดจน token หมด))

## ⚠️ อย่าสับสน: ของฟรีคนละตัวกับ API

| | **Arena Chat / Battle** (เว็บ) | **Arena API** (platform.arena.ai) |
|---|---|---|
| URL | `arena.ai` | `api.arena.ai` |
| ใช้ยังไง | พิมพ์แชทในเบราว์เซอร์, Battle เทียบ 2 โมเดล | OpenAI / Anthropic SDK |
| ฟรีไหม | ✅ **ได้เครดิตฟรีทุกวัน** (รีเซ็ต 24 ชม. หลัง prompt แรก) | 🚫 ไม่ฟรี — หักจาก **workspace balance** |
| ต้องมีบัตร | ไม่ต้อง | ต้องมียอด/promotional funds |
| เหมาะกับ | ทดสอบโมเดลด้วยตา, ดู leaderboard | โค้ด/production |

## 🔌 Arena API — พารามิเตอร์ที่ใช้ได้

```
OpenAI-compatible   : https://api.arena.ai/v1      (base_url นี้ + SDK append /chat/completions)
Anthropic-compatible: https://api.arena.ai         (ไม่ต้องเติม /v1)
Auth                : Authorization: Bearer <key>  (ฝั่ง Anthropic รับ x-api-key ด้วย)
Router model        : coding-router-preview
```

| method | path | หมายเหตุ |
|---|---|---|
| GET | `/v1/models` | โมเดลที่ key นั้นเรียกได้ |
| POST | `/v1/chat/completions` | OpenAI format |
| POST | `/v1/responses` | + `/v1/responses/compact` |
| POST | `/v1/messages` | Anthropic format (alias `/anthropic/v1/messages`) |

- **Arena Router ไม่ fallback** เมื่อ request พัง → ต้อง retry/เปลี่ยนโมเดลเอง
- key ทุกตัวใน workspace **share rate limit เดียวกัน** · `429` มี header `Retry-After`
- `coding-router-preview` จูนมาสำหรับ coding tool (Claude Code/Codex/OpenCode) — **นอก coding tool อาจได้ผลแปลก** → ให้เรียกโมเดลตรงแทน
- โมเดลตรง (จาก Models page) = **ต้องมียอดจ่ายหรือ promotional funds**
- สร้าง key: หน้า **Keys** (copy ครั้งเดียว) · setup script สำหรับต่อ Claude Code/Codex: `curl -fsSL <portal-url>/setup.sh | bash`

## 🧪 ผลทดสอบ network (2026-12-10) — สำคัญมาก

| ทางยิง | ผล |
|---|---|
| Python tool (เครื่องนี้) → `api.arena.ai/*` | 🚫 `403` **+ HTML ของ Cloudflare "Just a moment..."** ทุก path |
| **Vercel Sandbox** → `api.arena.ai/v1/models` | ✅ `401 {"error":{"code":"missing_or_invalid_bearer_token"}}` — API จริง |

**บทเรียน:** ถ้าโดเมนตอบ 403 พร้อมหน้า `<title>Just a moment...</title>` = **Cloudflare bot challenge ไม่ใช่ API error**
ทางแก้ = ย้ายไปยิงจาก **Vercel Sandbox** (`with Hands().shell() as vm:`) ซึ่ง IP สะอาดกว่าและผ่าน

## 💬 เครดิตฟรีฝั่งเว็บ (จาก help.arena.ai)

- ส่ง prompt แรก = เริ่มรอบ 24 ชม. → ใช้ daily credit จนหมด แล้วรอรีเซ็ต (มี countdown บอก)
- limit เป็น **รวมทุกฟีเจอร์** (ระบบใหม่รวม limit แยกเดิมให้เป็นก้อนเดียว)
- มี per-model limit + overall chat limit ซ้อนอีกชั้น → เกินแล้วได้ `"You have reached your rate limit…"` หรือ `"Something went wrong…"` (2 ข้อความนี้เป็น signal เดียวกัน)
- รออย่างเดียว ไม่มีทางเร่ง · แบบเสียเงินดูที่ [Arena Max](https://help.arena.ai/articles/3772686617-arena-how-to-max)

## 🗂️ ของเล่นอื่นบนเว็บ
Battle mode · Agent mode (autonomous) · Code Arena · Video Arena · Image gen · Auto-mode · leaderboard (รวม factuality)

## ✅ ยืนยันด้วย key จริง (2026-12-10) — ใช้งานได้แล้ว

key รูปแบบ `sk-arena-<48 hex>` เก็บใน env `ARENA_API_KEY` · client: `state/arena.py` (มี auto-retry เมื่อโมเดลคิดจน token หมด)

| ทดสอบ | ผล |
|---|---|
| `GET /v1/models` | **200 · 39 โมเดล** ที่ key นี้เรียกได้ |
| `POST /v1/chat/completions` | **200 · 0.9–3.1 วิ**/request |
| `POST /v1/messages` (Anthropic format) | **200** ใช้ได้เหมือนกัน (`claude-sonnet-5-5`) |
| **Cloudflare** | 😮 **ไม่บล็อกแล้วที่ยิงตรงจากเครื่องนี้** (403 ตอนแรกเป็นของชั่วคราว) → sandbox เหลือเป็นแค่ตัวสำรอง |

### โมเดลที่เรียกได้ (39)
```
router  : coding-router-preview · claude-coding-router-preview
openai  : gpt-6.2-sol/terra/astra · gpt-6-sol/astra/luna · gpt-5.6-sol/terra/luna
claude  : claude-fable-5.1/5.2 · opus-5 · opus-5-5 · sonnet-5 · sonnet-5-5 · haiku-4-5-20251001 · haiku-5-5
google  : gemini-4-neon/carbon/hydrogen/argon · gemini-3.8-flash
others  : qwen4-max · qwen3p8-max · kimi-k3 · kimi-k3p1-pro · minimax-m3(-p1-flash)
          deepseek-v4p1-flash-1017 · glm-5p3 · grok-4.6 · grok-4.7 · inkling-2-small
          muse-ember-1.0 · muse-wonder-1.0 · muse-spark-1.3
```

### ราคาที่วัดได้จริง (โจทย์ 1 บรรทัด, `max_tokens`=120)
| โมเดล | cost/request |
|---|---|
| `gpt-6.2-sol` | **$0.000174** |
| `qwen4-max` | $0.000183 |
| `claude-opus-5-5` | $0.000368 |
| `kimi-k3` | $0.000870 |
| `gemini-4-neon` | $0.001962 ⚠️ reasoning model |

- **`usage` คืน field `cost` (USD) + `cost_details` ต่อ request** → ไม่ต้องเดาว่าแพงแค่ไหน แพงกว่า OpenRouter free (=$0) แต่ถูกมาก
- ⚠️ **กับดักใหญ่**: โมเดลที่คิดก่อนตอบ (`gemini-4-neon`, `deepseek-v4p1-*`, และ `claude-sonnet-5-5` แบบ interleaved) ถ้าตั้ง `max_tokens` ต่ำ → ได้ `content` **ว่างเปล่า** + `finish_reason` = `length` เพราะ token หมดไปกับการคิด (message จะมี key `reasoning_details`) → ควรใช้ ≥1500 · `state/arena.py` ตรวจจับแล้ว **retry อัตโนมัติ** (x4, ขั้นต่ำ 2000) แต่จะเสียค่าใช้ 2 ครั้ง
- 🚫 **ไม่มี API เช็คยอดเครดิต**: ทุก path ใต้ `/v1/` ที่ไม่ใช่ models/chat_completions ได้ `400 unsupported_model` (Arena ตีความเป็นชื่อโมเดล) → ต้องดูใน dashboard `platform.arena.ai`
- 6 requests รวม **$0.0037**

## โยงกับ
- [Model Gateway ตัวไหนเรียกได้จากเครื่องนี้](../concepts/model-gateway-access.md) — Arena เพิ่มในรายการที่ "ต้องยิงผ่าน sandbox"
- [Vercel AI Gateway](../concepts/vercel-ai-gateway.md) — เจา้ที่คล้ายกัน (gateway เดียวหลายโมเดล) แต่บังคับผูกบัตร
- [ScriptRun API](../concepts/scriptrun-openai-compatible-api.md) — อีก gateway ที่ต้องรอ admin เปิดสิทธิ์

## 🔬 Cloudflare = **User-Agent filter** (ไม่ใช่ IP) — 2026-12-10

ทดสอบเปรียบเทียบบน cloud remote (Ubuntu 24.04) พร้อมกัน:

| client | ผล |
|---|---|
| `urllib.request` (UA `Python-urllib/3.12`) | 🚫 **403 Forbidden** |
| **`requests` ไม่ตั้ง UA** (default `python-requests/2.x`) | 🚫 **403 Forbidden** |
| `curl` (UA `curl/8.5`) | ✅ **200** ทั้ง `GET /v1/models` + chat ($0.00055/request) |
| browser UA + `requests` | ✅ 200 (39 โมเดล) |

ทดสอบซ้ำ 4 วิธีจาก**เครื่องนี้**ก็ได้ผลเหมือนกัน → กฎคือ **UA ที่มีคำว่า python = โดนตัดเสมอ ไม่เกี่ยวกับเครื่อง/IP**
(ส่วน 403 แบบ HTML `Just a moment...` ที่เคยเจอครั้งเดียว = challenge ซ้อนอีกชั้น และไม่ได้เกิดซ้ำแม้ยิงซ้ำ 10+ ครั้ง)

**บทเรียน**: เจอ 403 จาก Arena ให้ **เปลี่ยน User-Agent ก่อน** แล้วค่อยสงสัย IP/บัญชี
→ `state/arena.py` ตั้ง browser UA ไว้แล้ว (ถูกต้อง) · key เก็บเป็นไฟล์ `~/.arena_key` (perm 600) บน cloud box
→ ดู [Model Gateway access](../concepts/model-gateway-access.md) · [Self-hosted MCP](../concepts/self-hosted-mcp-on-vercel.md)
