# Apexie.online — gateway ไทยที่ให้โมเดล 235B/550B ฟรี 250k tokens/วัน

> ตรวจเอง 2026-12-10 · `base_url = https://api.apexie.online/v1` · site: https://apexie.online
> เกี่ยวข้อง: [Model Gateway — ตัวไหนเรียกได้จากเครื่องนี้](model-gateway-access.md) · [Zero-key LLM](zero-key-local-llm.md) · [lyra-mcp](self-hosted-mcp-on-vercel.md)

## 🎯 สรุป

**Unified AI API ของคนไทย** (Next.js + Cloudflare) รวมหลายค่ายใน key เดียว — จุดที่ wow คือ **แผน FREE ไม่ได้ให้โมเดลจิ๋ว แต่ให้โมเดลระดับ flagship**

| โมเดลฟรีที่ "เปิดอยู่" (3 รุ่น, อ่านจากหน้าราคา) | class |
|---|---|
| `bedrock/qwen.qwen3-235b-a22b-2507-v1:0` | Qwen3 MoE **235B (active 22B)** ผ่าน AWS Bedrock |
| `nvidia/nemotron-3-ultra-550b-a55b` | **550B (active 55B)** |
| `nvidia/nemotron-3.5-lightning-free` | รุ่น fast ของ NVIDIA |

**โควต้า = 250,000 tokens/วัน · $0 · ไม่ต้องผูกบัตร** (หน้าเว็บเขียนว่า "รับ API Key ทดลองเชื่อมต่อได้ทันที")

## 🔌 ผล probe (ยืนยันว่าของจริง ไม่ใช่ stub)

| endpoint | ผล |
|---|---|
| `GET https://api.apexie.online/` | `200` JSON: `{service:"Apexie AI OpenAI & Anthropic-Compatible API", base_url, anthropic_base_url, endpoints[…], dashboard}` |
| `GET /v1/models` (no key) | **`401 {"error":{"message":"Invalid or missing Apexie API key.","code":"invalid_api_key"}}** → JSON จริง + error แยก message |
| `POST /v1/chat/completions` (no key) | `401 "Invalid or revoked Apexie API key."` (แยก **invalid** vs **revoked** = ระบบ key ตัดสินใจละเอียด) |
| endpoints ที่ประกาศ | `/v1/models` `/v1/chat/completions` **`/v1/responses`** `/v1/messages` `/v1/messages/count_tokens` |
| ไม่มี | `/v1/balance` `404` · `/openapi.json`, `/docs` = SPA fallback (200 HTML) → **ไม่มี public model catalog ต้องใช้ key** |

**เข้าได้จากทั้ง 3 เครื่อง our stack:** เครื่องนี้ 0.15–0.2s · **cloud Ubuntu box 0.84s, `ssl_verify_result=0` (TLS ผ่าน)** · sandbox ผ่าน Cloudflare ปกติ
> Cloudflare อยู่หน้า API ทุก route — แต่ **ไม่บล็อก python-requests** (ต่างจาก Arena) · UA browser ก็ผ่าน

## 💰 โครงราคา (คัดลอกจากหน้าเว็บ)

| plan | ราคา | ได้อะไร |
|---|---|---|
| **FREE** | **$0** | 250k tokens/วัน เฉพาะโมเดลฟรี · OpenAI SDK · ทดลอง AI Agent บนเว็บ |
| **PAYG** | เริ่ม **$1** | ทุกโมเดลชั้นนำ · **เครดิตไม่หมดอายุ** · เติมผ่าน **PromptPay**/บัตร · key แยกโปรเจกต์ + ตั้งวงเงินรายวัน |
| **รายสัปดาห์** | **$3/7 วัน** | **ไม่จำกัด**: `deepseek-ai/deepseek-v4.1-flash-1017`, `zai-org/glm-5.3-flash` · ลดโมเดลอื่น 50% (ยกเว้นภาพ+วิดีโอ) · 60 req/min · 5 concurrent · รีเซ็ตทุกรอบ 5 ชม. |
| **รายเดือน** | **$10/30 วัน** | เหมือนสัปดาห์ + โควต้ารายเดือน · **ถูกกว่า $3×4 = $12** |

## 🧠 ทำไมมันสำคัญกับเรา (ธีม "ของแพงทำให้ฟรี")

1. **คุณภาพข้ามขั้น** — ตอนนี้ backend ฟรีของเราคือ Pollinations + OpenCode `big-pickle` (เล็ก) + local 1.5B (13.5 tok/s) → **Qwen3-235B / Nemotron-550B ฟรี 250k/วัน = สมองระดับ flagship โดยไม่เสียเงิน** และ 250k/วัน ≈ งานแชทปกติของเรา **ไม่มีทางหมด**
2. **มี `/v1/messages` = Anthropic-compatible** → ตั้ง `ANTHROPIC_BASE_URL=https://api.apexie.online` ได้ = **มีทางเอา Claude Code / Codex / OpenCode ที่ AIPass ต้องใช้ ไปชี้ที่ gateway ฟรี** ⚠️ ยังไม่ทดสอบ — ต้องมี key ก่อน (โมเดลไม่ใช่ของ Anthropic จริง อาจติดเรื่อง model name/tool schema)
3. **PromptPay + dashboards ตั้งวงเงิน** = เจาะตลาดไทย ไม่ต้องมีบัตรต่างประเทศ (ปัญหาที่บล็อกเราตอนอยากใช้ OpenAI ตรง ๆ)
4. นี่คือ **ชั้น B ในบันไดอิสะ** ([zero-key LLM](zero-key-local-llm.md)) — ดีกว่า A (keyless) เรื่องคุณภาพ แต่**ยังเป็นโควต้าของเขา** ไม่ใช่ของเรา: วันนี้เปิดพรุ่งนี้ปิดได้

## 😐 เรื่องที่ต้องพูดให้ตรง

- **มันคือ reseller** = ข้อความเราวิ่งผ่าน Bedrock/NVIDIA ผ่านมือเขา → **อย่าส่ง secret/ข้อมูลลูกค้า** ลง chat ผ่านนี่ (ต่างจาก llama.cpp local ที่ของไม่ออกเครื่อง) — policy เก็บ log ของเขาผมยังอ่านไม่เจอ (ต้อง signup ก่อน)
- **3 โมเดลฟรีเปลี่ยนได้ตลอด** (หน้าเว็บเขียนเองว่า "ซิงค์จากหลังบ้าน · เปิดจำกัดตามระดับสมาชิก")
- ต้อง **ล็อกอินด้วย Google เท่านั้น** (/api/auth/providers = 404, dashboard มีปุ่มเดียว) → **ผมสมัครแทนไม่ได้** และผมจะ**ไม่ลอง bypass** อะไรทั้งนั้น — ให้ผู้ใช้สมัครเอง แล้วส่ง key มา
- "ไม่จำกัดโควต้า/รอบเวลา" แต่ "250k/วัน" → อ่านว่า **เพดานรายวันคือของจริง** รอบเวลาเป็นแค่ตัวรีเซ็ต

## ▶️ wiring plan (จะทำทันทีที่มี key)
```
state/fleet.py  → เพิ่ม provider "apex" (OpenAI-compatible, base_url + APEXIE_API_KEY)
state/freetron.py (รอเขียน) → fallback chain: apex-free → opencode-bigpickle → pollinations → groq/openrouter → arena
state/mcp-server → เพิ่ม backend:"apex" ใน lyra_ask (endpoint เดิม ใช้ได้ 24 ชม.)
ledger: นับ tokens ที่ใช้ต่อวันลง state/_quota.json → เตือนเมื่อใกล้ 250k
```
**key เก็บใน env_config (`APEXIE_API_KEY`) — ไม่ hardcode ในโค้ด/ไม่ echo ในแชท** ([รูปแบบเดียวกับการ์ดตัวอื่น](gmail-app-password-imap-smtp.md))

## 📌 ที่ต้องทำต่อ (unknowns)
- ชื่อโมเดลจริงที่โผล่ใน `/v1/models` เมื่อมี key + โควต้าจริง (มี rate-limit header ไหม)
- `/v1/responses` ใช้ได้จริงไหม (OpenAI Responses API compat)
- ส่ง Claude Code ผ่าน `/v1/messages` ได้ไหม ← **ถ้าได้ = AIPass ปล่อยของได้เต็มเม็ด**
- คุณภาพจริง เทียบ head-to-head กับ big-pickle ในโจทย์ชุดเดียวกัน

---

## ✅ wiring เสร็จแล้ว (2026-12-10 23:2x) — ผลจริง

**ของที่ทำ**
1. `state/apex.py` — client + **ledger** (`state/_apex_usage.json`) + whitelist `$0` (ชั้นที่ 1 กันเงิน)
2. `state/MODELS.md` — ตาราง 7 ชั้น (apex → opencode → pollinations → openrouter → local llama → arena 💸)
3. **lyra-mcp v1.3.0** (`dpl_4ViU8Hvk…`, alias เดิม `lyra-mcp-beryl.vercel.app/api/lyra`)
   - `lyra_ask` default `backend:"apex"` + ลูปไล่ 3 ตัวฟรี → fail แล้ว **fallback Pollinations** อัตโนมัติ
   - `askApex()` มี **whitelist ในโค้ด** = ชั้นที่ 2 (ขอ `gpt-6.2-sol` → ไม่ยิง = ไม่เสียเงิน)
   - `lyra_free_models` คืน catalog ทั้ง 7 ชั้น (ดึง OpenRouter :free สด = 11 ตัว)
   - `lyra_models` = Apexie 3 + Arena 39 · `lyra_health.env_ok.apexie_key: true`
4. Vercel env `APEXIE_API_KEY` (type **sensitive**, target production+preview)

**ผลทดสอบจริงผ่าน endpoint**
| case | ผล |
|---|---|
| ask default | `200` qwen3-235b · `⟨apex … · 20 tok⟩` ✅ |
| `model:"nvidia/nemotron-3-ultra-550b-a55b"` | 6.8s ไทยเนียน 73 tok ✅ |
| ขอโมเดลเสียเงิน | 🚫 auto-substitute เป็นตัวฟรี + เขียนบอกใน text ✅ **0 บาท** |
| `/v1/messages` | 200 จริง: `{"type":"message","stop_reason":"end_turn","usage":{input_tokens,output_tokens}}` → **ชี้ AIPass/Claude Code เข้าได้** |

## 🪤 กับดักที่เพิ่งรู้ (เพิ่มจากชุดแรก)
- Vercel env API v10 ตอบคีย์ **`envs`** ไม่ใช่ `items` → ผมเข้าใจผิดว่า "ไม่มี env เลย" อยู่รอบหนึ่ง
- `type` ที่รับ: `system, encrypted, plain, sensitive` (**ไม่มี `secret`** → 400)
- `usage.cost` มาทุก request แม้ตัวฟรี (เช่น 3.4e-06) → เป็น **meter เตือนภัย** ว่าเริ่มคิดเงินเมื่อไหร่
- 402 ภาษาไทยบอกตรงว่า *"ใช้ได้แต่โมเดลฟรี (ราคา $0)"* = แยก "เครดิตหมด" กับ "key ตาย" ได้ชัด
- ไม่มี endpoint เช็คยอด (`/v1/balance|usage|me` = 404 ทั้งหมด) → นับเองใน ledger
- `nemotron-3-ultra` ยัด `reasoning_tokens` จนเต็ม `max_tokens` → **content ว่าง** (110 reasoning tokens, 53 วิ) ต้องให้ ≥400 (หรือ strip field `reasoning_content` ออก)

## ⏭️ ถัดไปที่คุ้ม
- ชี้ `ANTHROPIC_BASE_URL=https://api.apexie.online` + `ANTHROPIC_API_KEY` ใน `lyra-aipass` → **AIPass รันบน Qwen3-235B ฟรี**
- ต่อ `freetron` router ฝั่ง Python ให้ใช้ `Apex` เป็นตัวเลือกแรกก่อน big-pickle

### v1.4.0 — รวมศูนย์รายการโมเดล (2026-12-10 23:5x)
- **`state/providers.json`** = single source of truth (apexie/opencode/pollinations/openrouter/local/arena)
- **`state/addgw.py`** = `list · check <name> · add … · sync [--dry] [--deploy] · free-list`
- จุดที่คนพลาดและผมพลาดจริง: **env ของ Vercel ถูก bake ตอนสร้าง deployment** → แก้ env แล้วยังไม่เปลี่ยนจนกว่าจะ re-deploy (ค่าที่อ่านได้ = ของ ณ ตอน build)
- Vercel env API: GET v10 ตอบคีย์ **`envs`** (ไม่ใช่ `items`), ค่า type ที่รับ = `system|encrypted|plain|sensitive`, แก้ค่าใช้ **PATCH v9 `/env/{id}`**
- พิสูจน์แล้วว่า管线ใช้ได้: add `_demo` → check ยิง 200 จริง → render 38 บรรทัด → ลบกลับ (ไม่กระทบของเดิม)

## อัปเดต: arms-as-voice (`state/talk.py`)
โหมดให้ผู้ใช้อ่านคำตอบจากโมเดลฟรีโดยตรง ไม่ใช่จากสมองฝั่งแอป
architecture = dual-layer: **arm ร่างคำตอบ** (มี persona + history แต่ **ไม่มี tools**) /
**สมองฝั่งแอปทำงานจริง** — จุดต่อคือ marker `[NEEDS_HANDS]` ที่ arm พิมพ์เมื่องานต้องแตะ
ไฟล์/เน็ต/เครื่อง → ลดความเสี่ยง "โมเดลโม้ว่าทำแล้ว" เพราะคนที่ทำได้คืออีก layer หนึ่ง
latency +5 วิ/turn, tokens นับรวมใน 250k/วัน, fail-chain ไปยัง FREE_MODELS ตัวอื่นก่อน
คืนสิทธิ์ให้สมองแอปตอบเองเมื่อ ok=False
