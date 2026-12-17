# AI Pass (aipass.one) — Monetization layer สำหรับแอป AI

> https://aipass.one · ผู้ใช้ส่งลิงก์ `/panel/auth` มาให้ดู เมื่อ 2026-12-11
> ⚠️ **คนละสินค้ากับ [AIPass Playground](../concepts/aipass-playground.md)** (aipass.ai = agent OS ของ AIOSAI) — ชื่อเหมือนกัน เป้าคนละอย่าง

## มันคืออะไร (สรุปจากหน้าเว็บ + ทดสอบจริง)

- "Your users bring a wallet, not a key" — แอป AI เก็บเงินผู้ใช้ผ่าน **wallet กลางของ AI Pass**
  เจ้าของแอปไม่ต้องถือ API key ของ provider และไม่ต้องเขียน billing code เอง
- **OpenAI-compatible proxy**: base URL `https://aipass.one/v1` · key ขึ้นต้น `sk-aikey-`
  (สร้างจาก Developer Dashboard) · ใต้ hood map ไป **LiteLLM virtual key** → provider ไม่เห็น key ของเรา
- Endpoints ที่ allowlist (ทางอื่นคืน 403 "Endpoint not allowed"):
  `/v1/chat/completions` (stream ได้) `/v1/completions` `/v1/embeddings` `/v1/images/generations|edits`
  `/v1/audio/transcriptions|speech` `/v1/responses` `/v1/videos` + ของแปลก **`/v1/decisions`**
  (โมเดล "decision" คืน typed answer + probability สำหรับ routing/triage/moderation — เจาะตลาด agent)
- Web SDK (`/aipass-sdk.js` v2.2.0, MIT): OAuth2+PKCE + ปุ่ม login สำเร็จรูป + UI show balance
- โมเดล niche: **jev-1.14** ราคา $0.042/1M input, **output ฟรี** (decision model)
- App-funded AI: เจ้าของแอปอุดหนุนเครดิตให้ผู้ใช้ตัวเองได้ + ระบบ allowance/limit ต่อผู้ใช้ (doc "AI Credit Management")
- ช่องทางเงินเข้า: checkout session + **gift card** (`/api/v1/giftcard/redeem`, ต้อง login) — ไม่มีหน้า pricing สาธารณะ (401)

## ผลตรวจสอบจริง (2026-12-11, ทุกบรรทัดรันเอง)

| สิ่งที่ทดสอบ | ผล |
|---|---|
| `GET /v1/models` แบบไม่มี key | **200 → 57 โมเดล** browse ได้สาธารณะ ชุดเดียวกับ [Arena API](arena-ai.md): gpt-6.2-sol, claude-opus-5-5, gemini-4-neon, qwen3.8-max, kimi-k3, deepseek-v4.1-flash … |
| `POST /v1/chat/completions` ไม่มี key | 401 "Missing or invalid API credential" |
| วิธี login ของ panel (สแกน JS chunks) | email+password (`/api/auth/register|login`) · **passkey/WebAuthn เต็มรูปแบบ** · gmail OAuth · JWT เก็บ localStorage |
| **สมัครบัญชีทดสอบจริง** (disposable email) | register ตอบ 200 **ทันที ไม่มี email verification** · ได้ JWT ตอบกลับใน response |
| ยอดเครดิตเริ่มต้น | `/api/v1/usage/me/summary` → totalCost 0, maxBudget 0, **remainingBudget 0 = ไม่มี free credit** |
| คำว่า free tier/trial ทั้งเว็บ | เจอแค่ใน ToS ("free credits/trials/grants ถูกเว้นจาก revenue share") = ระบบมี free credit เป็นประเภท แต่ไม่แจกตอน signup |
| feature ลับ | `/api/public/settings/nova-visibility` → `mode: HIDDEN` ("Nova" onboarding step มีใน user model แต่ยังซ่อน) |
| ลบบัญชีผ่าน API | ไม่มี endpoint (ลอง 6 path = 404/405) → ต้องขอ support/Discord; บัญชีทดสอบ `jrjjftnn@guerrillamailblock.com` ทิ้งไว้เฉย ๆ (creds: `state/_aipass_one_test.json`, 600) |

## ตัดสินใจสำหรับ stack ของเรา

**ข้าม** — ไม่ใช่แหล่งโมเดลฟรี:
- นโยบายปัจจุบันคือฟรี 100% (ดู MEMORY) ส่วน aipass.one = balance-based เติมเงินก่อนใช้
- โมเดลชุดเดียวกับที่เรามีอยู่แล้วผ่าน **Arena API** (backend หลัก) และ Apexie (ฟรี 250k tok/วัน) → ไม่มี ofered เพิ่ม
- คุณค่าที่เก็บได้: (1) ใช้ `/v1/models` เป็น **catologเทียบราคา** ระหว่าง provider (2) แนวคิด `/v1/decisions` + App-funded wallet = pattern น่าสนใจถ้าวันหนึ่งอยาก monetize ตัว agent เอง (3) ถ้าเจอ gift card/referral ค่อยกลับไป

## โยงกับ
- [AIPass Playground](../concepts/aipass-playground.md) — aipass.ai คนละสินค้า (agent OS) ชื่อบังเอิญชน
- [Arena AI](arena-ai.md) — upstream เดียวกันของ catalog
- [Model Gateway](../concepts/model-gateway-access.md) — aipass.one = gateway เสียเงิน เข้าได้แต่ต้องเติม
