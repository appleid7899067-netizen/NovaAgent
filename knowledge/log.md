# Knowledge Log

บันทึกการแก้ไขฐานความรู้ (ใหม่สุดอยู่ล่าง)

## 2026-12-10
- 🆕 `sources/ai-daily-2026-12-10.md` — รายงานข่าว AI รายวัน
- 🆕 `concepts/gmail-app-password-imap-smtp.md` — ข้อสังเกตเรื่อง auth แบบ Basic ที่ถูก Google ตัด
- 🆕 `concepts/scriptrun-openai-compatible-api.md` — ถอด docs ScriptRun.ai + probe endpoint จริง
  (จุดสำคัญ: โมเดลอยู่ `/v1/` ไม่ใช่ `/api/v1/`, auth เป็น Bearer, ไม่มี `/v1/models`)
- ✏️ `index.md` — เพิ่มรายการ concepts 3 หน้า
- ✏️ `concepts/model-gateway-access.md` — เติมหัวข้อ Pollinations (keyless) + Vercel AI Gateway
- 🆕 `concepts/vercel-ai-gateway.md` — ทดสอบ AI Gateway ผ่าน MCP ด้วย `vcp_` token: เห็น 535 โมเดล แต่ generate ได้ `403` (บังคับผูกบัตร แม้โมเดลฟรี)
- 🆘 ทาง keyless ที่ใช้งานได้จริงตอนนี้: Pollinations `text.pollinations.ai` — 1 req/45s ต่อ IP
- 🆕 `entities/arena-ai.md` — Arena AI/LMArena: ฟรีเครดิตฝั่งแชท vs API ต้องจ่ายเงิน + เจอว่า `api.arena.ai` โดน Cloudflare challenge จากเครื่องเรา แต่ผ่านจาก Vercel Sandbox (ได้ 401 จริง)
- 🆕 `concepts/aipass-playground.md` — ทดสอบติดตั้ง AIPass จริงใน Vercel Sandbox: pip install ได้, ติด `ensurepip` → แก้ด้วย uv python3.13, install ครบ 5 steps (881MB/18 agents), doctor 33 pass, bus ส่ง mail ข้าม agent สำเร็จ, ยังไม่มี provider CLI
- ✨ เพิ่ม `Hands.keep_vm()/reconnect()` ใน `state/hands.py` — sandbox จำ id ไว้ cross-call ใช้ทำงานยาวเกิน 300 วิได้
- 🆕 เจอทาง **โมเดลฟรีไม่มี key**: OpenCode CLI sign-out → `big-pickle` (บันทึกลง `concepts/model-gateway-access.md`) + ปลุก agent devpulse ของ AIPass บนโมเดลฟรีได้สำเร็จ
- 🏛️ `concepts/aipass-playground.md` — เติมบท "ทำให้ถาวร": named sandbox + snapshot (expiration 0), สูตรผ่าน MCP/REST, limit Hobby 45 นาที, พิสูจน์ stop→resume แล้ว state ครบ → client `state/fleet.py`
- 🚀 **ใหม่** `concepts/self-hosted-mcp-on-vercel.md` — deploy MCP server ตัวเองบน Vercel Functions: GET https://lyra-mcp-beryl.vercel.app/api/lyra READY, 11 tools ทดสอบครบ (health/sandbox/snapshots/ask free+arena/run/result/fleet chat/sleep), ผลจริง: ask free 5.1s, fleet chat devpulse บน big-pickle สำเร็จ, 6 หลุมพราง + สูตร redeploy = `state/redeploy.py`
- ✏️ `entities/arena-ai.md` — **ยืนยันด้วย key จริงแล้ว**: 39 โมเดล, /v1/chat/completions + /v1/messages ใช้ได้, `usage.cost` แจ้ง USD/request, ราคาต่อตัว, ไม่มี API เช็คยอด · CF 403 ตอนหลังหายไป (ยิงตรงได้) → client `state/arena.py`
- ✏️ `entities/arena-ai.md` — เพิ่มบท **Cloudflare = User-Agent filter**: urllib UA → 403 / curl UA → 200 (ทดสอบเทียบบน cloud remote พร้อมกัน) → เจอ 403 ให้เปลี่ยน UA ก่อนสงสัย IP
- 🆕 `concepts/remote-persistent-control.md` — แพทเทิร์นทำให้รีโมทควบคุมต่อเนื่อง (queue+agentd) จากงานจริงบน cloud Ubuntu + config ที่แก้บน Desktop Commander
- 🆕 `concepts/zero-key-local-llm.md` — ทำ "โมเดลที่ขอแค่เน็ต" ให้เป็นจริง: llama.cpp b12977 (23.7MB) + Qwen2.5-1.5B Q4 (1.1GB โหลด 6 วิ) บน cloud remote → llama-server OpenAI-compatible ตอบไทยได้, 13.5 tok/s, RAM 1.9GB, server ppid=1 อยู่ข้าม session
- 🆕 `entities/tailremote.md` — ตรวจ TailRemote กับ GitHub API: ยืนยัน installer 0.49MB / tailrtc+tests / AGPL / workflow auto-close PR, แก้ digest (v1.2.2, language=C++, ดาว 528, downloads 105) + สรุปว่ายังใช้กับ stack เราไม่ได้ (ไม่มี Windows/macOS)
- 🔬 `entities/tailremote.md` + **audit โค้ดจริง** (305 ไฟล์/3.9MB): no telemetry ✅, auto-update = updates.tailremote.com + sha256 + WinVerifyTrust/codesign 🚩WTD_REVOKE_NONE + ไม่มี spctl, driver hash-pinned, token→HttpOnly cookie.
- 🆕 `analysis/unknowns-map.md` — เปลี่ยน "เรายังไม่รู้" เป็นโจทย์ที่วัดได้ 4 กลุ่ม + วิธีทดสอบ 0 บาท

## 2026-12-20

- Created `projects/nova-agent.md` (PANUPHAN AI repo shape, build commands, Cow QR/IP channel,
  two defects caught by tests, 512 MB cgroup limits verification here) and
  `concepts/thin-client-apk-size.md`; added both to `index.md`.
- Fix: dropped a dangling cross-link to `entities/panuphan-ai.md`, which was never created
  (index still shows entities empty). Rule reminder: link only to pages that exist.
- Pushed the Cow QR/IP channel to `PANUPHAN-AI@main` (`2b7fae2`, `34e7120`) after fetching +
  rebasing over the platform's own memory/knowledge commits; updated `projects/nova-agent.md`
  with the final hashes. Lesson recorded in `MEMORY.md`: `main` moves while I work, so
  fetch + rebase is mandatory before any push.
