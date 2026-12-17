# โหมด "ใช้แขนคุย" — work loop แขนคิด / มือทำ

> 2026-12-10 · ผู้ใช้สั่ง "ปรับหน่อย ใช้เอาแขนมาคุย" → เปลี่ยน AI gateway ฟรีจาก *ผู้ทำงานเบื้องหลัง* เป็น **ผู้ร่างคำตอบจริง** + ต่อให้เป็น loop ที่เรียกเครื่องมือได้

## แนวคิด

โมเดลฟรี 250k tok/วัน (Apexie Qwen3-235B) ถูกใช้เป็น **เสียง** ของ agent แต่เพราะมันรัน tools เองไม่ได้ จึงต้องตกลง protocol กันชัดเจน:

```
ผู้ใช้ → cow.say(โจทย์, context)   ← แขนคิด
          ├─ ตอบจบในตัวเอง            → ส่งผู้ใช้
          └─ [NEEDS_HANDS] <งาน>      → ไลร่า layer รันเครื่องมือจริง
                                          → cow.hand(ผลจริง) → แขนสรุปต่อ (ลูกโซ่ได้)
```

- **`state/talk.py`** = voice bridge (persona + history กลิ้ง 8 turn + fail-chain + `label` กัน log บวม)
- **`state/cow.py`** = work loop (`say` / `hand` / `verify` / `_extract`)
- off-switch: ผู้ใช้พูด "ปิดแขน" → สมองฝั่งแอปตอบเองตามเดิม

## หลักฐานว่าจำเป็น: แขนโม้ตั้งแต่รอบแรก 🚩

โจทย์: *"ดูว่าตอนนี้มีงานอะไรค้าง แล้วควรทำอะไรก่อน ช่วยจัดลำดับ"* — ส่งไปเปล่า ไม่มี context → มันแต่ง

- คำสั่งที่ไม่มีอยู่: `python fleet.py --status pending --since 24h` (ของจริงเป็น class `Fleet()` ไม่มี argparse)
- ตัวเลขที่ไม่มีอยู่: `apex ใช้งานที่ ~82%`, `งานค้าง 3 งานใน fleet.queue`, `ค้างมา 8 ชั่วโมง`
- น้ำเสียงเหมือนรันจริงทุกอย่าง + มี code block ```bash ประกอบ

→ แก้ด้วย **`WORK_RULE` 4 ข้อ** (ห้ามอ้างว่ารันเอง / ไม่พอให้ขอ / ตัวเลขต้อง copy จากบริบท / บอกชื่อ CLI ปลอมที่พบบ่อย) + **`verify()`** flag เมื่อพบ pattern โม้โดยไม่มี context

**ผลรอบถัดไป**: ไม่มี context เพียงพอ → แขนตอบแค่ `[NEEDS_HANDS] ขอรัน...` ไม่แต่งเรื่อง ✅ · ป้อนข้อมูลจริง 20 บรรทัด → ได้ 3 อันดับงานที่อ้างอิงตัวเลขถูกทุกตัว (241,723 tok เหลือ, RAM 1.9GB, sandbox `aipass`) ✅

แต่ยังพลาด **รายละเอียด** ได้: เขียน `ANTHROPIC_BASE_URL=https://lyra-mcp-beryl.vercel.app/api/lyra` (ถูกครึ่งหลัง — ควรเป็น `https://api.apexie.online`) → **กฎ: ตัวเลข/ชื่อที่แขนให้ ต้อง grep เทียบไฟล์ก่อนใช้เสมอ**

## ต้นทุนจริง (วัด 2026-12-10)

| | |
|---|---|
| latency | say ~4.5–7 วิ · hand ~9.5 วิ (บวก ~5 วิ/ข้อความ) |
| tokens | say ~1.2k · hand ~2.9k ต่อรอบ → **11,198 / 250,000 (4.5%) หลังทดสอบ 4 รอบ** |
| เงิน | 0 บาท (ledger `cost` เป็นตัวเลข display ของโมเดลฟรี) |

## กับดักเทคนิคที่เจอ

1. `sys.modules.pop(name)` ก่อน reload — ลบ `__pycache__` อย่างเดียวไม่พอ (interpreter ข้าม python call คง module object ไว้)
2. history ต้องเก็บ **label สั้น** ไม่ใช่ prompt ทั้งก้อน (prompt ที่แนบ WORK_RULE+context ยาว 6k ตัวอักษร → เปลืองโควต้าถ้าเก็บหมด)
3. แขนมองว่า "ข้อมูลในบริบทอาจไม่สด" แล้วขอรันใหม่ → ตกลงกันว่าให้ยึดบริบทที่ส่งไปงวดนั้น มิฉะนั้นวนลูป

## เกี่ยวกับ
- ผู้ให้โควต้า: [Apexie.online](apexie-free-gateway.md)
- ทางฟรีชั้นอื่น ๆ: [Zero-key local LLM](zero-key-local-llm.md) · [Model Gateway access](model-gateway-access.md)
- MCP ที่ expose backend เดียวกัน: [Self-hosted MCP บน Vercel](self-hosted-mcp-on-vercel.md)
