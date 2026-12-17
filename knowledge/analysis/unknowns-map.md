# Unknowns Map — สิ่งที่เรายังไม่รู้ (และวิธีทำให้รู้)

> เกิดจากประโยคของผู้ใช้ 2026-12-10: *"แสดงว่าเรายังไม่รู้บางอย่าง มันน่าค้นหาจริงๆ"*
> หลักที่ผมใช้: **ความรู้อย่าเก็บเป็นความรู้สึก ให้เก็บเป็นโจทย์ที่วัดได้** = {วิธีทดสอบ · ต้นทุน · สัญญาณว่าสำเร็จ · ถ้าพังจะ rollback ยังไง}
> ของที่เกี่ยวข้อง: [TailRemote](../entities/tailremote.md) · [ Zero-key LLM](../concepts/zero-key-local-llm.md) · [รีโมทต่อเนื่อง](../concepts/remote-persistent-control.md) · [Self-hosted MCP](../concepts/self-hosted-mcp-on-vercel.md)

## A) เรื่องของผู้อื่น (TailRemote) ที่ **ยังตอบไม่ได้**
| สิ่งที่ยังไม่รู้ | ทดสอบยังไง | ต้นทุน | สัญญาณ |
|---|---|---|---|
| fps/latency จริง (ตัวเลข 120fps เป็นของผู้เขียน) | เครื่อง win/mac จริง + `tests/e2e/movie-quality.py` (repoมีสคริปต์วัดใน repo อยู่แล้ว) | 0฿ + ต้องมีเครื่อง | msend-to-end จาก `analyze-movie.py` |
| Linux host มาเมื่อไหร่ | watch `releases.atom` + issue list ผ่าน API (ตั้ง scheduler เช็กทุกวัน) | 0฿ | tag/commit ที่มี `linux/` |
| auto-update โผล่ตอนรันจริงแค่ไหน | จับ outbound (`netstat`/`ss -tunp`) ตอนเปิดแอป + ปิด update แล้วดู | 0฿ (บนเครื่องเขา) | ไม่มี conn → `updates.tailremote.com` |
| WTD_REVOKE_NONE / ไม่มี spctl = เป็น exploit จริงไหมไหม | attack model: cert ที่ revoke → ยัง install ได้ไหม | ต้อง lab + cert ❌ ข้าม | — |

## B) เรื่อง **stack ของเราเอง** ที่เรายังไม่รู้ (สำคัญกว่า เพราะใช้ทุกวัน)
| unknown | วิธีทดสอบที่ทำได้ทันที | ต้นทุน |
|---|---|---|
| Vercel Hobby: resume `lyra-aipass` ได้ **กี่ครั้ง/วัน**, และ 45 นาที/instance นับยังไงเมื่อ auto-snapshot loop | submit job ไล่ resume 10 รอบ จับ timestamp + error code | 0฿ (แต่เปลือยเครดิต sandbox ฟรี) |
| snapshot 15GB เกินแล้วจะ **reject หรือคิดเงิน** | สร้าง snapshot เกินโควตา 1 ตัว (ลบหลังก๊อปปี้เสร็จ) | 0฿ ถ้า watch ให้ทัน |
| `lyra-mcp` ทน concurrent กี่ request / cold-start กี่ ms ใต้ load | `lq submit` ยิงพร้อมกัน 20 คิวจาก cloud box ผ่าน `curl` → จับ p50/p95 + error rate | 0฿ |
| Codespace 16GB: รันโมเดล 8B Q4 ได้ **กี่ tok/s** และ 30h/เดือนพอทำไรได้จริง | `gh codespace start` → d/uv + llama.cpp (สูตรใน [zero-key](../concepts/zero-key-local-llm.md)) → bench | 0฿ (กินโควตา 30h) |
| cloud Ubuntu box: ใคร reboot บ่อยแค่ไหน / `/workspace` ถาวรจริงกี่ % | agentd เก็บ `boot=` ใน heartbeat → ผม plot ทุกครั้งที่แวะมาดู (มี boot id อยู่แล้ว) | 0฿ ✅ ทำได้เลย |
| gVisor จำกัดอะไรอีก (fuse? raw socket? clock?) | รันเซต probe: `unshare`, `ping`, `/dev/*`, `epoll`+UDP broadcast | 0฿ |
| Free-tier ของแต่ละเจ้า **เหลือเท่าไหร่จริง** (OpenRouter :free, Groq, Cerebras, Gemini) | `lq submit` ยิง 1 req/เจ้า → นับ 429 header (`x-ratelimit-remaining`) + เก็บลง `state/_quota.json` | 0฿ ✅ |
| ขอบเขตคุณภาพ 1.5B (local) vs big-pickle (free API) vs gpt-6.2-sol | โจทย์ 5 ข้อ (สรุป/แปลง json/โค้ด/ไทย/เหตุผล) → ให้ 3 ตัวตอบ, ให้อีกตัวให้คะแนน + ผมตรวจเอง | ~0.001฿ |
| Arena/โมเดลฟรี: promo credit ที่ยังเปิดอยู่มีตัวไหน | sweep endpoints keyless ที่เรา list ไว้ใน [gateway page](../concepts/model-gateway-access.md) ทุกสัปดาห์ | 0฿ |

## C) โจทย์วิจัยที่ **ไม่มีใครตอบให้** (เราทดสอบเองได้ = ของที่คนยังไม่รู้)
1. **memory poisoning ข้าม agent** — ส่ง `ai_mail` ปลอมเข้า agent ตัวหนึ่งใน fleet แล้วดูว่าพฤติกรรม agent อื่นเปลี่ยนหลัง snapshot restore ไหม (วันนี้เรามีทั้ง bus + snapshot แล้ว)
2. **agent ที่มี inbox = attack surface** — พิสูจน์ว่า prompt ผ่าน email เปลี่ยน action ของ agent ที่มี shell ได้จริงแค่ไหน (red-team เครื่องเราเอง)
3. **free-tier router อัตโนมัติ** — จัดทำ ladder ที่สลับเองเมื่อ 429/403/503 + ledger → วัดว่า **วันหนึ่งทำได้กี่ request โดยจ่าย 0฿** (ตัวเลขที่ยังไม่มีใครวัด)
4. **agent ต่อ agent protocol** — `lq` ของเราพิสูจน์ว่า "queue + daemon" ทำให้ AI ควบคุมเครื่องข้าม session ได้ → ขั้นถัดไป: 2 agent คุมเครื่องเดียวกันโดยไม่ชนกัน (lock/claim มีแล้วใน agentd)

## 📐 วิธีคิดที่ผมยืนยันแล้ววันนี้ (3 บทเรียน)
1. **อย่าเชื่อ "ไม่ได้"** — MCP บน serverless, sandbox ถาวร, OpenCode keyless, local LLM บนเครื่องไม่มี compiler = ทุกข้อขัด docs อย่างน้อย 1 ข้อ
2. **แต่ก็อย่าเชื่อ "ได้"** — GitHub Models ยังตอบ `200 OK` หลอก, Arena 403 ที่คิดว่า "IP โดนบล็อก" ที่จริงคือ **User-Agent**, digest ข่าวเขียนรุ่นผิด (v1.2.1 vs **v1.2.2**)
3. **ความเสี่ยงที่แท้จริงมักไม่ได้อยู่ที่โค้ด** แต่อยู่ที่ **คนmaintainer, โควตา, และ ToS** → ทุก experiment ต้องมี rollback + log (ผมเก็บใน `state/`, `memory/`, `knowledge/`)

## ✅ สิ่งที่เรา "เพิ่งรู้" เพราะไม่เชื่อคำเคลม
- TailRemote **ไม่ใช่ของหลอก**: tailrtc เป็น C stack ที่เขียนเองจริง (dtls/ice/sctp/sdp/bwe + tests), verify update ด้วย sha256+signature, driver hash-pinned, ไม่ telemetry · **แต่** ปิด cert revocation, ไม่มี spctl, maintainer เดียว, ไม่รับ PR ภายนอก → ดู [ผลตรวจ](../entities/tailremote.md)
- local model รันได้จริงบน free remote: **13.5 tok/s, โหลด 1.1GB ใน 6 วิ** → ดู [zero-key LLM](../concepts/zero-key-local-llm.md)
