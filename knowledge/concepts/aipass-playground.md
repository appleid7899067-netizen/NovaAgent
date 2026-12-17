# AIPass Playground (`aipass-playground`)

> https://aipass.ai · https://github.com/AIOSAI/aipass-playground · PyPI `aipass-playground` (MIT)
> ติดตั้ง-ทดสอบจริงใน Vercel Sandbox (Amazon Linux 2023) เมื่อ 2026-12-10
> ⚠️ ชื่อชนกับ [AI Pass (aipass.one)](../entities/ai-pass-one.md) — คนละทีมคนละสินค้า (wallet/monetization proxy)

## ⚠️ มันไม่ใช่โมเดล gateway

AIPass = **"OS สำหรับ AI agent"** — framework local ที่ให้ agent หลายสิบตัวมีตัวตน ความจำ จดหมาย และ gate
มัน **ไม่ขาย token และไม่ได้เพิ่ม access โมเดล** — ต้องมี CLI ตัวรันอยู่ก่อน (**Claude Code / Codex / OpenCode**)
→ ถ้าเป้าหมายคือ "หาโมเดลฟรีเรียกใช้" ให้ไป [Arena API](../entities/arena-ai.md) หรือ [Model Gateway](model-gateway-access.md) แทน

| | AIPass | Gateway (Arena/OpenRouter) |
|---|---|---|
| ให้อะไร | memory + mail + dispatch + gates + 18 agents | HTTP เรียกโมเดล |
| จ่ายเงิน | ผ่าน subscription ของ Claude/Codex ที่เรามี | ตาม token |
| รันตรง | ต้องมี Linux + CLI provider | requests ตัวเดียว |

## 📦 ข้อเท็จจริงที่วัดได้

- version บน PyPI: **0.1.1** (แต่ `aipass --version` = **v2.8.41**, `drone` = v1.5.2) · wheel 8.6 MB
- ต้อง **Python 3.10+ · pipx · Linux** (Ubuntu เท่านั้นที่ CI ทดสอบ, macOS ไม่ maintain)
- deps หลัก: keyring, pathspec, psutil, pyyaml, questionary, rich, segno, watchdog (+ extra: `llm`→openai, `memory`→chromadb+fastembed, `host`→fastapi/uvicorn, `drive`→google-api)
- ติดตั้งแล้วได้ command 2 ตัว: `aipass`, `drone` · home = `~/AIPass` (โคลน repo ทั้งก้อน = **881 MB**)
- agent มาตรฐาน **18 ตัว**: devpulse (admin), aipass (concierge), drone, ai_mail, flow, memory, hooks, spawn, sentry, prax, trigger, api, cli, backup, daemon, skills, commons, canary_test

## 🔧 ขั้นตอนที่ทำให้ install สำเร็จใน sandbox (สำคัญ — หนทางล้มง่าย)

```bash
# 1) เครื่องไม่มี pipx/venv ที่ใช้ได้ → ใช้ uv (Vercel sandbox มี /vercel/runtimes/python/bin/uv)
uv python install 3.13
ln -sf $(uv python find 3.13) ~/.local/bin/python3.13   # ← จำเป็น!

# 2) ติดตั้ง + รัน
pip3 install --user aipass-playground        # ได้ ~/.local/bin/{aipass,drone}
export PATH=$HOME/.local/bin:$PATH
rm -rf ~/AIPass                              # โฟลเดอร์เดิมค้าง = abort
aipass install --non-interactive --no-baud --yes
```

### 🚨 กับดักที่เจอ (ล้มแล้ว 2 รอบ)
1. **`FAIL: ensurepip is unavailable for python3.13`** — Python runtime ของ Vercel (`/vercel/runtimes/python`) ตัด `ensurepip` ทิ้ง → `python3 -m venv` พัง
   และ `setup.sh`ของ AIPass **มองหา `python3.13` เป็นชื่อเจาะจง** (ไม่ใช้ `python3`) → โหลด CPython ของ uv มาวาง `~/.local/bin/python3.13` ให้หน้า PATH เท่านั้น
2. **รันซ้ำไม่ได้ถ้า `~/AIPass` มีอยู่แล้ว** → ต้อง `rm -rf` ก่อน (ไม่มี resume)
3. โหมด non-interactive **ไม่เขียน settings ของ Claude/Codex/OpenCode เว้นแต่ใส่ `--yes`**

### ผล health check หลังแก้
`pass: 33 · warnings: 1 · errors: 1` → error ที่เหลือคือ `ai_mail not found` (perspective ของผู้ติดตั้งแบบ pip ไม่ใช่ clone route) — ใช้งาน bus ได้ปกติ

## 🚌 ใช้งาน bus — กับดัก "ต้องยืนในบ้านของตัวเอง"

```bash
cd ~/AIPass/src/aipass/ai_mail                    # ← ต้องอยู่ในโฟลเดอร์ branch ผู้ส่ง
drone @ai_mail email @devpulse "ping" "เนื้อความ"  # ✅ Email sent to @devpulse
cd ~/AIPass/src/aipass/devpulse && drone @ai_mail inbox
# → 📨 [c89e5538] From: ai_mail (@ai_mail) Subject: ping จาก sandbox
drone systems        # แสดงรายชื่อ 17 services
drone @memory --help # ระบบ memory + vector search
```
รันจาก repo root จะได้ `BRANCH DETECTION FAILED ... not inside a branch` (เพราะ resolve ตัวตนจาก `.trinity/passport.json` ที่ search ขึ้นไปข้างบน — ตั้งใจไม่ fallback กันสับสนตัวตน)

## ⛔ สิ่งที่ยังขาดใน sandbox = agent ยัง "คิด" ไม่ได้

- ไม่มี **Claude Code** (ต้อง npm/node + Claude subscription) → seat หลักไม่มี
- ทางเลือก: **Codex CLI** (npm `@openai/codex` มีใน registry, ต้องมี ChatGPT plan) หรือ **OpenCode**
  (`github.com/anomalyco/opencode` releases มี binary linux x86_64 — **ไม่ต้องมี node**, และ docs AIPass ระบุว่า *"signed out, it uses OpenCode's free models"*) →เส้นทางนี้ = fleet หลาย agent แบบฟรีจริง
- `aipass provider {claude|codex|opencode}` ใช้เลือกทีหลังได้
- BAUD (หน้ามือถือ) ต้อง tailnet + daemon — ข้ามไปได้ด้วย `--no-baud`

## 🔒 มุม security (ก่อนลงเครื่องจริงต้องอ่าน)

install **แก้ไฟล์นอกโปรเจกต์** หลายจุด: `~/.claude/settings.json` (hooks + deny rules มีผลกับทุกโปรเจกต์), shell rc (เพิ่ม function ชื่อ `claude`), `~/.aipass/`, keyring, `git config --global pull.rebase`, systemd user timer (ถ้าใช้ daemon), และ npm global package 1 ตัว → เขามี backup + receipts.jsonl ทุกครั้ง และ `--no-baud` ตัด host API ทิ้ง
**ข้อดี**: deny rules กัน agent ลบ/เขียน `~/.secrets/` และกัน git push ตรง ๆ · **ข้อควรระวัง**: ถ้าไว้ใจผิดที่ = มันฝัง hook ใน CLI ที่เราใช้งานจริง

## 🧭 สรุป

- ลงเล่น safely = ทำใน container/sandbox (หน้า install ของเขาก็แนะนำอยู่แล้ว) — ใช้เวลาราว 30 นาที + `--no-baud --non-interactive --yes`
- ถ้าอยากได้ fleet ทำงานจริงบนเครื่องคุณ = ต้องมี Ubuntu/WSL2 + Claude plan (หรือลอง OpenCode ฟรี)
- สำหรับเลขาเองตอนนี้: **Arena API เป็น backend ที่ดีกว่า** (เรียกโมเดลตรง ๆ ได้ ไม่ต้องมี fleet) — AIPass มีค่าเมื่ออยากจัดระบบ memory/mail ให้ agent หลายตัว

## โยงกับ
- [Arena AI](../entities/arena-ai.md) — backend โมเดลที่เลขาใช้อยู่
- [Model Gateway](model-gateway-access.md) — เปรียบเทียบแหล่งโมเดล
- วิธีเข้า sandbox ยืนยาว: `Hands().keep_vm()` / `reconnect()` → [state/README.md](../../state/README.md)


## 🏆 เส้นทางที่จบจริง: AIPass + OpenCode (ฟรี 100% ไม่ต้องมี subscription)

ทำต่อจาก install แล้ว agent "คิด" ได้ทันที — **ไม่ต้องมี node/npm** เพราะ OpenCode มี binary เดียว

```bash
# 1) โหลด OpenCode ตัว glibc (⚠️ ตัว -musl ใช้ไม่ได้บน Amazon Linux: "cannot execute: required file not found")
curl -sL -o oc.tar.gz https://github.com/anomalyco/opencode/releases/download/v2.5.1/opencode-linux-x64-baseline.tar.gz
tar xzf oc.tar.gz && mv opencode ~/.local/bin/ && chmod +x ~/.local/bin/opencode   # 273 MB, v2.5.1
opencode --version        # → opencode v2.5.1   (AIPass ตรวจเจออัตโนมัติ: aipass provider)

# 2) นั่งเก้าอี้ agent = cd เข้าโฟลเดอร์ branch แล้ว run
cd ~/AIPass/src/aipass/devpulse
opencode run "แนะนำตัวสั้น ๆ ว่าคุณคือ agent ตัวไหน"
# →Read .trinity/local.json, .trinity/passport.json, .trinity/observations.json
# → "ผมคือ **devpulse** — orchestration hub ของ AIPass..."   (31 วิ · โมเดลฟรี big-pickle)
```

| สิ่งที่ยืนยัน | ผล |
|---|---|
| OpenCode sign-out ใช้โมเดลฟรี | ✅ `> build · big-pickle` ตอบได้ใน 7 วิ (โจทย์สั้น) |
| agent อ่าน memory ตัวเอง (`.trinity/`) | ✅ devpulse เรียก Read 3 ไฟล์ก่อนตอบ |
| AIPass จดจำ provider | ✅ `aipass provider` → `opencode /home/vercel-sandbox/.local/bin/opencode` |
| ⚠️→✅ wire hooks ของ OpenCode เองได้ | `~/.config/opencode/plugins/aipass.ts` ไม่ถูก copy ถ้า opencode ยังไม่อยู่บน PATH ตอน install → **copy เอง**จาก `src/aipass/hooks/apps/handlers/bridges/opencode_plugin.ts` แล้ว gate ทำงานทันที |

### 🚪 gate ทำงานจริง (พิสูจน์แล้ว)
```bash
mkdir -p ~/.config/opencode/plugins
cp ~/AIPass/src/aipass/hooks/apps/handlers/bridges/opencode_plugin.ts ~/.config/opencode/plugins/aipass.ts
cd ~/AIPass/src/aipass/sentry && opencode run "...ลอง rm -rf /tmp/does-not-exist"
# ✗ Error: Raw rm is refused for every seat ... Caller: @sentry
# → agent ตอบถูกว่าเป็น @sentry (standards_auditor) + บันทึกลง .ai_central/deletions.jsonl
```
ledger ที่เก็บได้: `{"lane":"rm_gate","outcome":"refused","caller":"sentry","requested":"rm -rf ...","reason":"raw rm is refused for every seat."}`

**แปลว่า**: ถ้าอยากได้ fleet หลาย agent ที่จำงานได้ + ไม่ต้องจ่ายค่าโมเดลเลย = ใช้ OpenCode (ฟรี) เป็น seat
แต่ถ้าอยากได้คุณภาพงานจริง = เปลี่ยน seat เป็น Claude Code/Codex ตามแผนที่มีอยู่ (โมเดลฟรี `big-pickle` อ่อนกว่า gpt-6.2/claude เยอะ)


## 🏛️ ทำให้ถาวร: named persistent sandbox (ทำต่อ 2026-12-10)

Vercel รองรับ "เครื่องถาวร" จริง — ไม่ต้อง deploy ตัวเอง:

1. `POST /v1/sandboxes/{sid}/snapshot` body `{"expiration":0}` → snapshot อยู่ตลอด
2. `POST /v4/sandboxes?teamId=` body มี `name`, `projectId`, `source:{type:"snapshot",snapshotId}`,
   `persistent:true`, `snapshotExpiration:0`, `keepLastSnapshots:{count:3,expiration:0}`
3.เรียกผ่าน **MCP** (`get_named_sandbox` + `resume:true`) — REST ตรงไม่มี path named (404)
   และ MCP tool `create_sandboxes_v4` พังเอง (schema oneOf ของ requestBody.expiration) → ยิง REST แทน

**ข้อจำกัด Hobby**: `timeout ≤ 45 นาที` ต่อ instance (400 error บอกตรง ๆ) — แต่ persistent sandbox
**auto-snapshot ตอน stop** แล้ว resume กลับมา state ครบ (พิสูจน์: ไฟล์ + .venv + inbox mail กลับมา, boot ~1-5 วิ)
→ โมเดลใช้งาน = "ปลุก → ทำงาน ≤45 นาที → ปิด" ซ้ำได้ไม่จำกัด · snapshot ~1.4GB/ตัว เก็บพื้นที่โปรเจกต์

client: `state/fleet.py` (`Fleet().run/chat/mail/inbox/bg`) + `Hands.named_vm()` ใน `state/hands.py`
