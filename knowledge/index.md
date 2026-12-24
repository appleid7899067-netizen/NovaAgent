# 知识库目录

## analysis
- [Unknowns Map — สิ่งที่เรายังไม่รู้ (และวิธีทำให้รู้)](./analysis/unknowns-map.md)

## concepts
- [AIPass Playground (`aipass-playground`)](./concepts/aipass-playground.md) — framework multi-agent (ไม่ใช่ model gateway): ติดตั้งจริงใน Vercel Sandbox, กับดัก ensurepip/uv, bus `drone` + ai_mail ใช้งานได้, ต้องมี Claude Code/Codex/OpenCode + วิธีทำเครื่องถาวร (named sandbox + snapshot, Hobby ≤45 นาที/instance)
- [Apexie.online — gateway ไทยที่ให้โมเดล 235B/550B ฟรี 250k tokens/วัน](./concepts/apexie-free-gateway.md) — reseller ไทย: Qwen3-235B + Nemotron-550B ฟรี ไม่ต้องผูกบัตร, OpenAI+Anthropic endpoints, PromptPay, ผล probe + wiring plan
- [โหมด "ใช้แขนคุย" — work loop แขนคิด / มือทำ](./concepts/arm-as-voice-workloop.md) — ให้ Qwen3-235B ฟรีร่างคำตอบจริง: protocol [NEEDS_HANDS], WORK_RULE จับอาการโม้, ค่าใช้จ่าย 5-9 วิ + 2.9k tok/รอบ
- [CowAgent — ระบบตั้งค่าโมเดล (Model configuration)](./concepts/cowagent-model-config.md) — config.json → bot_type/custom:<id> → session_prefs → system/models.json overlay: คีย์ไหนคุมอะไร, สถานะเครื่องนี้ + กับดัก 4 ข้อ
- [Gmail App Password vs รหัสบัญชี — การวินิจฉัย IMAP/SMTP](./concepts/gmail-app-password-imap-smtp.md) — ทำไมรหัสบัญชีใช้ไม่ได้, รูปแบบ 16 ตัว vs backup codes, วิธีอ่าน log แยกว่า "ผิดรูปแบบ" หรือ "ผิดตัวอักษร"
- [Model Gateway — ตัวไหนเรียกได้จากเครื่องนี้](./concepts/model-gateway-access.md) — GitHub Models retired ก.ค.2026, หลุมพราง "OK" stub, ตารางผลทดสอบ OpenRouter/Groq/Cerebras/Together + Pollinations keyless + OpenCode ฟรี
- [OpenHands Cloud API (app.all-hands.dev) — ต่อจากแอปได้ตรง ๆ](./concepts/openhands-cloud-api.md) — device-flow login (93 วิ), endpoints V1 จริง, เครดิต 0.00 + 2 conv PAUSED, ไม่มี Discord, client `state/openhands.py` + tool `lyra_openhands`
- [ทำให้รีโมท/เซิร์ฟเวอร์เป็น "คอมพิวเตอร์ที่ควบคุมต่อเนื่อง"](./concepts/remote-persistent-control.md) — แพทเทิร์นเลี่ยงเพดานเวลาของ tool call: setsid/PPID=1, heartbeat+claim, idle-exit, ผลทดสอบ 40 วิ ข้าม session
- [ScriptRun.ai — OpenAI-compatible API](./concepts/scriptrun-openai-compatible-api.md) — base_url `scriptrun.ai/v1`, Bearer vs X-Api-Key, ไม่มี /v1/models, ผล probe จริง + วิธีหา docs จาก JS chunk
- [Self-hosted MCP server บน Vercel (lyra-mcp)](./concepts/self-hosted-mcp-on-vercel.md) — MCP เป็น HTTP server ได้: endpoint ถาวรฟรี 24 ชม., 11 tools, สูตร deploy 5 ขั้น + 6 หลุมพราง (buildCommand/SSO/builds-vs-functions/exitCode)
- [Thin-client APK: how to stay small while reaching any cloud](./concepts/thin-client-apk-size.md) — where APK weight actually comes from, measured dep costs, and platform APIs that beat npm packages on Android
- [Vercel AI Gateway — ผ่าน Vercel MCP (ทดสอบจริง)](./concepts/vercel-ai-gateway.md) — host จริง `ai-gateway.vercel.sh`, เรียกผ่าน MCP ด้วย vcp token, 535 โมเดล แต่ 403 ถ้าไม่ผูกบัตร
- [Zero-key LLM — "โมเดลที่ขอแค่อินเทอร์เน็ต" (ทำจริงแล้ว 2026-12-10)](./concepts/zero-key-local-llm.md) — llama.cpp prebuilt + GGUF รันบนเครื่องไม่มี root/ไม่มีคอมไพเลอร์: 13.5 tok/s, OpenAI-compatible, กับดัก 6 จุด + บันไดอิสะ 3 ขั้น

## entities
- [AI Pass (aipass.one) — Monetization layer สำหรับแอป AI](./entities/ai-pass-one.md) — monetization wallet + OpenAI-compatible proxy (sk-aikey-, LiteLLM, /v1/decisions): catalog 57 โมเดล = ชุด Arena, สมัครจริงวัดได้เครดิตเริ่ม 0 → ข้าม, คนละสินค้ากับ aipass.ai
- [Arena AI (arena.ai / LMArena)](./entities/arena-ai.md) — เครดิตฟรีรายวันเฉพาะฝั่งแชท · API `api.arena.ai/v1` ต้องมียอด (39 โมเดล, มี `usage.cost`) · 403 ที่เจอ = User-Agent ที่มีคำว่า python ไม่ใช่ IP
- [TailRemote — รีโมทเดสก์ท็อป native ขนาด 0.5MB (ตรวจกับ GitHub API แล้ว)](./entities/tailremote.md) — รีโมทเดสก์ท็อป native 0.5MB (TailRTC C11 + browser viewer ผ่าน Tailscale/LAN): ตรวจ API ยืนยันทุก claim, แก้ digest (v1.2.2 ไม่ใช่ v1.2.1), bus factor 1 + auto-close PR, ใช้กับเราไม่ได้จนกว่า Linux ออก

## projects
- [NovaAgent / PANUPHAN AI — thin Android client for OpenHands](./projects/nova-agent.md) — thin Android/web client for OpenHands agents; Capacitor APK, Cow QR+IP connection channel, 512 MB cgroup blocks `npm ci` here

## sources
- [AI Daily — 10 ธันวาคม 2026](./sources/ai-daily-2026-12-10.md) — สรุปข่าว AI รอบวัน: AI โจมตีระบบว่างงาน 17 รัฐ, neuralese ของ Microsoft, Gemini Agent, Valkai $1.5B, ต้นทุนพลังงานต่อคำถาม
- [CowAgent Production (Railway)](./sources/cowagent-production-00b02af9.md) — public console for CowAgent; exposes health, version, OpenAI-compatible /v1/…, QR+IP connection UI, CORS enabled
