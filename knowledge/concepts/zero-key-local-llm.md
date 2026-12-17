# Zero-key LLM — "โมเดลที่ขอแค่อินเทอร์เน็ต" (ทำจริงแล้ว 2026-12-10)

> เป้า: agent ที่ไม่ต้องมี API key / บัญชี / quota ของใคร — มีแค่ (1) เครื่องที่มี RAM (2) เน็ตตอนโหลดน้ำหนัก
> ทำบน cloud remote (Ubuntu 24.04 ไม่มี root ไม่มี cc/gcc) ผ่าน job queue → ดู [รีโมท = คอมพิวเตอร์ต่อเนื่อง](remote-persistent-control.md)

## ผลวัดจริง (ทั้งหมดในวันเดียว)

| สิ่ง | ตัวเลข |
|---|---|
| llama.cpp nightly b12977 prebuilt (ubuntu-x64) | **23.7 MB** · `version: 1.1.1-dev (12977, 1579b0254)` |
| น้ำหนัก Qwen2.5-1.5B-Instruct **Q4_K_M** | **1,117,320,736 B** · โหลดเสร็จใน **6 วิ** (HF CDN) |
| load model | 1.56 s |
| prompt eval | **84 tok/s** · eval **13.2–13.6 tok/s** (cpu, `-t 2`) |
| `llama-server` RAM | RSS **1.9 GB** (`-c 2048`) |
| ready `/health` | **3 วิ** |
| API | OpenAI-compatible `/v1/chat/completions` + `/v1/models` |

ตัวอย่างตอบจริง (ไทย, ไม่มี key): *"โมเดลที่ไม่ต้องขอ API key จากใครมีค่าเนื่องจากมันสามารถทำงานได้โดยไม่ต้องการสิทธิ์หรือการเชื่อมต่อกับอีกฝ่าย…"* → **ถูกทางแต่กลวง** = เพดานของ 1.5B

## สูตร (dash/Ubuntu, ไม่ต้อง root)
```sh
D=~/selfhost; mkdir -p $D; cd $D
TAG=$(curl -s https://github.com/ggml-org/llama.cpp/releases/download/<latest>/nightly-tag.txt | tr -d ' ')
# ⚠️ ชื่อ asset คือ "ubuntu-x64" ไม่ใช่ "linux-x64" → ดูใน release JSON ก่อน
curl -L -o llama.tgz "https://github.com/ggml-org/llama.cpp/releases/download/$TAG/llama-$TAG-bin-ubuntu-x64.tar.gz"
tar xzf llama.tgz; B=$(ls -d llama-*)
curl -L -o model.gguf "https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf"   # ห้ามใช้ -C -
export LD_LIBRARY_PATH=$PWD/$B/lib
$B/llama-server -m model.gguf -t 2 -c 2048 --port 18080 --host 127.0.0.1    # → http://127.0.0.1:18080/v1/chat/completions
```

## กับดัก 5 จุดที่ตกจริง
1. **`curl -C -` บนหลาย mirror** = ต่อไฟล์จาก error page → GGUF magic กลายเป็น `Entr` (ตรวจด้วย `head -c4`) → โหลดใหม่ไม่ resume
2. release `latest` ของ llama.cpp มีแค่ `nightly-tag.txt` → ต้องอ่าน tagแล้วไป `releases/tags/bXXXXX`
3. ไม่มี `linux-x64` — ชื่อจริง **`ubuntu-x64`** (listing ตัดที่ 20 ชื่อ ทำหลอกว่า "ไม่มี")
4. เครื่องไม่มี `cc/gcc/make/cmake` → build ไม่ได้ ต้องพึ่ง prebuilt เท่านั้น
5. flag เปลี่ยน: `-no-cnv`/`--no-conversation` หายจาก `llama-cli` (v1.1.1-dev กลายเป็น server wrapper) → ใช้ **`llama-completion`**
6. `pkill -f "llama-server -m"` ใน job = **ฆ่าตัวเอง** (pattern แม็ตช์ cmdline ของ job) → ใช้ health-check แทน

## บันได "อิสระ" 3 ขั้น (เลือกตามว่าอยากให้ใครจ่าย)

| ขั้น | ต้องมี | ฟรีแค่ไหน | จุดตาย |
|---|---|---|---|
| **A. keyless endpoint** (Pollinations, OpenCode big-pickle) | เน็ตอย่างเดียว | 100% | quota ของเขา, policy เขา, **วันดีคืนดีปิด** (GitHub Models retired 30 ก.ค. 2026), CF 403 |
| **B. free-tier key** (OpenRouter/Groq/Cerebras/Mistral/Gemini) | สมัคร 1 ครั้ง/เจ้า | เกือบ 100% | ลิมิต + บัญชีโดนระงับได้ + ต้อง rotate |
| **C. น้ำหนักในมือ** (llama.cpp + GGUF) | เครื่อง + RAM | **ไม่ต้องขใครเลย** | คุณภาพตามขนาด (1.5B ≈ ทึบ), ความเร็ว CPU, RAM เป็นเพดาน |

**ความจริงที่ต้องพูด:** C ไม่ใช่ "ฟรี" — มันเปลี่ยนจาก 'จ่ายเป็นเงิน' เป็น **จ่ายเป็น token/sec + ความฉลาด** · 13 tok/s = อ่านหนังสือเล่ม 3 ชม. · 4GB RAM = เพดาน ~1.5–3B · มือถือ (RAM เหลือ 392MB) = ใช้งานจริงไม่ได้

## ใช้ทำอะไรได้ดีเดี๋ยวนี้ (ที่คุ้มกับ 13 tok/s)
- **fallback สมอง** ตอน A/B หมด quota หรือโดน CF บล็อก → agent ไม่ "ตาย"
- งาน classifier/สรุปสั้น/แปลง struct → จำนวนมาก ไม่ต้องการความฉลาด
- **ของส่วนตัว** (mail, รหัส, เอกสาร) → ไม่ออกนอกเครื่องเราเลย ← ข้อนี้ A/B ทำไม่ได้
- รันใน AIPass fleet เป็น provider ของ agent เล็ก ๆ

## โครงต่อ (ยังไม่ทำ)
ให้ `lyra-mcp` มี `backend:"local"` = เครื่อง remote ต้อง expose ผ่าน **cloudflared quick tunnel** (ฟรีไม่ต้อง signup) + token → ผมทำให้ได้ แต่ต้องเข้าใจว่า endpoint จะโผล่ไปอินเทอร์เน็ตสาธารณะ (ผมจะใส่ Bearer ให้)
