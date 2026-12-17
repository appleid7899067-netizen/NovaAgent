# ทำให้รีโมท/เซิร์ฟเวอร์เป็น "คอมพิวเตอร์ที่ควบคุมต่อเนื่อง"

> รูปแบบ (pattern) ที่ใช้กับ Desktop Commander MCP · ติดตั้งจริงบน cloud Ubuntu 2026-12-10
> code: `state/lyra-remote/{agentd.py,lq}` · doc ฝั่งเครื่อง: `state/REMOTE.md`

## ปัญหา
AI ที่คุมเครื่องผ่าน **request/response tool** (MCP, SSH one-shot, HTTP exec) มีเพดานเวลาต่อ call
(Vercel sandbox ~300 วิ, Desktop Commander remote ~3–30 วิ) → งานยาว (pip install ใหญ่, build, clone,
scrape, train) **จบไม่ลงใน call เดียว** และถ้า session ปิด = งานตาย

## สูตร: queue + detached supervisor (ไม่ต้อง root/systemd/tmux)
```
agentd.py  ← วนเก็บงานจาก jobs/, รันด้วย start_new_session, เขียน logs/+run/, heartbeat
lq         ← CLI: start submit list tail wait kill status clean (ensure() = self-heal)
jobs/x.sh → run → logs/x.log + run/x.status (EXIT:n) ; run/heartbeat = ลมหายใจ
```
จุดสำคัญ 5 ข้อ
1. **`setsid nohup python3 agentd.py &`** → ppid กลายเป็น 1 → **ไม่ตายเมื่อ shell/MCP session ปิด** ✅
2. **detached child** (`start_new_session=True`) → งาน 40 วิ+ รันต่อได้แม้ call จบ (`killpg` ใช้ SIGTERM ทั้งกลุ่ม)
3. **heartbeat + pid guard** → เรียก start ซ้ำไม่เกิด double-instance (กันแย่งงาน → ใช้ `.claim` O_EXCL)
4. **อ่านผลผ่านไฟล์** → ตอน shell call ค้าง/timeout ใช้ `write_file`/`read_file` ตรง ๆ แทน terminal ได้
5. **idle-exit** (LYRA_IDLE) → daemon พักเองเมื่อว่าง = ไม่กินแบต/CPU ถาวร (จำเป็นบนมือถือ)

## ผลทดสอบจริง (cloud Ubuntu, ไม่มี root)
| เคส | ผล |
|---|---|
| งาน 40 วิ | `EXIT:0` + `tick 20 FINISH` |
| session ปิด (`list_sessions` = "No active sessions") | ps → pid **ppid=1** ยังรันต่อ ✅ |
| heartbeat ข้าม 6 tool calls | เดินต่อเนื่อง >280 วิ |
| ไม่มี `tmux/screen/systemd/cron` | ไม่กระทบ — agentd ทำเอง |
| `sudo` ต้องรหัส → `apt` ใช้ไม่ได้ | ใช้ `pip install --user uv` + `uv venv` แทน (venv ปกติพังเพราะ ensurepip) |
| `interact_with_process` กับ `bash -i` | 🚫 **ไม่เสถียร** (read timeout) → เลิกใช้ เปลี่ยนเป็น queue |

## on the phone (Termux)
Doze ทำให้ call ค้าง 2–5 นาที (แม้ device ยัง "online") → on mobile: **รับงานผ่านไฟล์เท่านั้น**, timeout สั้น,
LYRA_IDLE=1800 และต้องตั้ง Termux เป็น unrestricted battery + wakelock ถึงจะไว้วางใจได้

## ขอบเขตที่ควรกัน (Desktop Commander blockedCommands)
ปลด: `sudo mount umount dd net iptables` (เพื่อทำงานจริง)
คงไว้: `mkfs fdisk parted diskpart format shutdown reboot halt poweroff init visudo passwd user* chsh su`
→ เส้นแบ่งคือ "อะไรที่กู้ยาก/ตัดผมออกจากเครื่อง" ไม่ใช่ "อะไรที่น่ากลัวตามชื่อ"

## ดูเพิ่ม
- [AIPass Playground](aipass-playground.md) — เดิมรันใน Vercel sandbox (เพดาน 45 นาที)
- [Self-hosted MCP บน Vercel](self-hosted-mcp-on-vercel.md) — ฝั่ง endpoint 24 ชม.
