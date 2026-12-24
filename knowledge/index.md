# Knowledge Index

ดัชนีความรู้ทั้งหมด — อัปเดตทุกครั้งที่สร้างหรือแก้ไขหน้า

## sources/
- [AI Daily — 10 ธ.ค. 2026](sources/ai-daily-2026-12-10.md) — สรุปข่าว AI รอบวัน: AI โจมตีระบบว่างงาน 17 รัฐ, neuralese ของ Microsoft, Gemini Agent, Valkai $1.5B, ต้นทุนพลังงานต่อคำถาม

## concepts/
- [CowAgent — ระบบตั้งค่าโมเดล](concepts/cowagent-model-config.md) — config.json → bot_type/custom:<id> → session_prefs → system/models.json overlay: คีย์ไหนคุมอะไร, สถานะเครื่องนี้ + กับดัก 4 ข้อ
- [โหมดใช้แขนคุย — work loop แขนคิด/มือทำ](concepts/arm-as-voice-workloop.md) — ให้ Qwen3-235B ฟรีร่างคำตอบจริง: protocol [NEEDS_HANDS], WORK_RULE จับอาการโม้, ค่าใช้จ่าย 5-9 วิ + 2.9k tok/รอบ
- [Apexie.online — gateway ฟรี 250k tok/วัน](concepts/apexie-free-gateway.md) — reseller ไทย: Qwen3-235B + Nemotron-550B ฟรี ไม่ต้องผูกบัตร, OpenAI+Anthropic endpoints, PromptPay, ผล probe + wiring plan
- [Zero-key LLM — โมเดลขอแค่เน็ต](concepts/zero-key-local-llm.md) — llama.cpp prebuilt + GGUF รันบนเครื่องไม่มี root/ไม่มีคอมไพเลอร์: 13.5 tok/s, OpenAI-compatible, กับดัก 6 จุด + บันไดอิสะ 3 ขั้น
- [รีโมท = คอมพิวเตอร์ต่อเนื่อง (queue+agentd)](concepts/remote-persistent-control.md) — แพทเทิร์นเลี่ยงเพดานเวลาของ tool call: setsid/PPID=1, heartbeat+claim, idle-exit, ผลทดสอบ 40 วิ ข้าม session
- [Self-hosted MCP บน Vercel (lyra-mcp)](concepts/self-hosted-mcp-on-vercel.md) — MCP เป็น HTTP server ได้: endpoint ถาวรฟรี 24 ชม., 11 tools, สูตร deploy 5 ขั้น + 6 หลุมพราง (buildCommand/SSO/builds-vs-functions/exitCode)
- [Gmail App Password vs รหัสบัญชี — IMAP/SMTP](concepts/gmail-app-password-imap-smtp.md) — ทำไมรหัสบัญชีใช้ไม่ได้, รูปแบบ 16 ตัว vs backup codes, วิธีอ่าน log แยกว่า "ผิดรูปแบบ" หรือ "ผิดตัวอักษร"
- [ScriptRun.ai — OpenAI-compatible API](concepts/scriptrun-openai-compatible-api.md) — base_url `scriptrun.ai/v1`, Bearer vs X-Api-Key, ไม่มี /v1/models, ผล probe จริง + วิธีหา docs จาก JS chunk
- [Model Gateway — ตัวไหนเรียกได้จากเครื่องนี้](concepts/model-gateway-access.md) — GitHub Models retired ก.ค.2026, หลุมพราง "OK" stub, ตารางผลทดสอบ OpenRouter/Groq/Cerebras/Together + Pollinations keyless + OpenCode ฟรี
- [Vercel AI Gateway](concepts/vercel-ai-gateway.md) — host จริง `ai-gateway.vercel.sh`, เรียกผ่าน MCP ด้วย vcp token, 535 โมเดล แต่ 403 ถ้าไม่ผูกบัตร
- [AIPass Playground](concepts/aipass-playground.md) — framework multi-agent (ไม่ใช่ model gateway): ติดตั้งจริงใน Vercel Sandbox, กับดัก ensurepip/uv, bus `drone` + ai_mail ใช้งานได้, ต้องมี Claude Code/Codex/OpenCode + วิธีทำเครื่องถาวร (named sandbox + snapshot, Hobby ≤45 นาที/instance)
- [OpenHands Cloud API (app.all-hands.dev)](concepts/openhands-cloud-api.md) — device-flow login (93 วิ), endpoints V1 จริง, เครดิต 0.00 + 2 conv PAUSED, ไม่มี Discord, client `state/openhands.py` + tool `lyra_openhands`

## entities/
- [AI Pass (aipass.one)](entities/ai-pass-one.md) — monetization wallet + OpenAI-compatible proxy (sk-aikey-, LiteLLM, /v1/decisions): catalog 57 โมเดล = ชุด Arena, สมัครจริงวัดได้เครดิตเริ่ม 0 → ข้าม, คนละสินค้ากับ aipass.ai
- [TailRemote](entities/tailremote.md) — รีโมทเดสก์ท็อป native 0.5MB (TailRTC C11 + browser viewer ผ่าน Tailscale/LAN): ตรวจ API ยืนยันทุก claim, แก้ digest (v1.2.2 ไม่ใช่ v1.2.1), bus factor 1 + auto-close PR, ใช้กับเราไม่ได้จนกว่า Linux ออก
- [Arena AI (arena.ai / LMArena)](entities/arena-ai.md) — เครดิตฟรีรายวันเฉพาะฝั่งแชท · API `api.arena.ai/v1` ต้องมียอด (39 โมเดล, มี `usage.cost`) · 403 ที่เจอ = User-Agent ที่มีคำว่า python ไม่ใช่ IP

## analysis/
- [Unknowns Map — สิ่งที่เรายังไม่รู้](analysis/unknowns-map.md) = โจทย์วัดได้ {วิธีทดสอบ·ต้นทุน·สัญญาณ} 4 กลุ่ม: TailRemote, quota ของ stack เราเอง, งานวิจัย agent-to-agent, และ 3 หลักคิดจากการไม่เชื่อคำเคลม

# Knowledge index

_One line per page: `title — summary`. Grouped by category._

## projects

- [NovaAgent / PANUPHAN AI](projects/nova-agent.md) — thin Android/web client for OpenHands agents; Capacitor APK, Cow QR+IP connection channel, 512 MB cgroup blocks `npm ci` here

## concepts

- [Thin-client APK size](concepts/thin-client-apk-size.md) — where APK weight actually comes from, measured dep costs, and platform APIs that beat npm packages on Android

## entities

_(none yet)_

## sources

- [CowAgent Production (Railway)](sources/cowagent-production-00b02af9.md) — public console for CowAgent; exposes health, version, OpenAI-compatible /v1/…, QR+IP connection UI, CORS enabled
