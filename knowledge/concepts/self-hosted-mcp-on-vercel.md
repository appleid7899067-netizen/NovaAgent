# Self-hosted MCP server บน Vercel (lyra-mcp)

> สร้าง 2026-12-10 · สถานะ: **production, สาธารณะ (ต้อง Bearer token)**
> Endpoint: `https://lyra-mcp-beryl.vercel.app/api/lyra` · transport: **Streamable HTTP** (MCP 2025-06-18)

MCP ไม่จำเป็นต้องเป็น process ในเครื่อง — เป็น HTTP server ก็ได้ → deploy ขึ้น Vercel Functions
= ได้ MCP **ถาวร 24 ชม. บนแผนฟรี** (serverless = จ่ายต่อ invocation, idle = 0) ต่างจาก sandbox
ที่ต้องเสียเวลา compute ตอนเปิดค้าง (อ่านเพิ่ม [Vercel AI Gateway](vercel-ai-gateway.md),
[AIPass Playground](aipass-playground.md), [Model Gateway access](model-gateway-access.md))

## วิธีต่อ (client ทั่วไป)

```json
{
  "mcpServers": {
    "lyra": {
      "url": "https://lyra-mcp-beryl.vercel.app/api/lyra",
      "headers": { "Authorization": "Bearer <LYRA_MCP_TOKEN>" }
    }
  }
}
```
หรือยิง JSON-RPC เอง (POST เดียวต่อ method, ไม่ต้อง session id):
```python
requests.post(URL, headers={"Authorization": f"Bearer {TOKEN}"}, json={
  "jsonrpc":"2.0","id":1,"method":"tools/call",
  "params":{"name":"lyra_ask","arguments":{"prompt":"1+1?","backend":"free"}}})
```
method ที่รองรับ: `initialize` · `ping` · `tools/list` · `tools/call` · (`notifications/*` = 202)

## 11 tools

| group | tool | หมายเหตุ |
|---|---|---|
| สถานะ | `lyra_health`, `lyra_sandbox`, `lyra_snapshots` | snapshots ใช้ตรวจ storage ค้าง |
| LLM ฟรี | `lyra_ask` (backend=`free`) | Pollinations → retry 1 → **fallback OpenCode `big-pickle` ใน sandbox** |
| LLM ฟรี (list) | `lyra_free_models` | OpenRouter `:free` 14 ตัว |
| LLM มี Key | `lyra_models`, `lyra_ask` (backend=`arena`) | Arena 39 โมเดล · **มีค่าใช้จ่ายจึ้ด ๆ** |
| เครื่องถาวร | `lyra_wake`, `lyra_run`, `lyra_result`, `lyra_sleep` | resume/run(async)/logs/stop |
| Fleet | `lyra_fleet` | action=chat/run/doctor/mail ใน AIPass |

## ข้อจำกัดของ serverless (สำคัญ)

- `maxDuration = 60` วิ → **งานยาวต้อง async**: `lyra_run` คืน job → `lyra_result{wait:true}`
- Sandbox **cold-boot ~15 วิ** (resume จาก snapshot) — `lyra_run`/`lyra_fleet` resume ให้เอง
- Vercel API **ไม่คืน `exitCode`** ของ command → ตรวจจับ "จบ" ด้วย **log หยุดนิ่ง** (ดู `lyra_result`)
- Pollinations 503 ได้เป็นช่วง ๆ (limit ทั่วโลก ไม่ใช่บัญชีเรา) → retry/fleet fallback จัดการให้

## สูตร deploy (ทำซ้ำได้)

```python
# 1) project ใหม่ (ต้องไม่มี rootDirectory/./, ห้ามส่ง scheduling)
POST /v10/projects?teamId=           {"name":"lyra-mcp","framework":None,
                                      "buildCommand":"exit 0","installCommand":"true"}   # ← ภายหลังต้อง null!
# 2) env (key = "key" ไม่ใช่ "name"; type = system|encrypted|plain|sensitive — ไม่มี "secret")
POST /v10/projects/{pid}/env?teamId= {"key":"LYRA_MCP_TOKEN","value":"…","type":"sensitive",
                                      "target":["production","preview"]}
# 3) ปิด Deployment Protection (ค่า default = all_except_custom_domains → บlox ทุก *.vercel.app)
PATCH /v9/projects/{pid}  {"ssoProtection":None,"passwordProtection":None}
# 4) deploy ไฟล์ (ห้ามส่ง "quiet"; ถ้า body ไม่รับ builds → ใส่วcel.json แต่ "builds"+"functions" ขัดกัน)
POST /v13/deployments?teamId= {"project":pid,"name":"lyra-mcp","target":"production",
                               "regions":["iad1"],"files":[{"file":"api/lyra.js","data":"…"}]}
# 5) ตรวจ: GET /v12/deployments/{id} → readyState READY + alias[]; alias ตัวที่ไม่มี -bossnu = ชื่อถาวร
```
รันคำสั่งทั้งหมด + ทดสอบ handshake อัตโนมัติ: `python state/redeploy.py`

### หลุมพรางที่ตกจริง (ลำดับเหตุ)

1. `buildCommand:"exit 0"` → build = static เปล่า → **functions null** → `/api/lyra` 404 (ต้อง null)
2. ใส่ `builds` ใน vercel.json → project settings ถูกเพิกเฉย + ยังไม่ route
3. `builds` + `functions` พร้อมกัน → ERROR "cannot be used in conjunction"
4. SSO protection → ได้ HTML หน้า login (200) ไม่ใช่ 401 → **สังเกต `<!DOCTYPE html>` = ไม่ใช่ function เรา**
5. `projectId` ต้องเป็นของโปรเจกต์**เจ้าของ sandbox** (env `SANDBOX_PROJECT`) ไม่ใช่ของ MCP เอง
6. unique deployment URL ต่างจาก alias → เก็บ alias ที่ไม่มี `-bossnu` เป็น URL ถาวร

## ไฟล์ในworkspace

- `state/mcp-server/api/lyra.js` — source (Node CommonJS, 0 dependencies)
- `state/deploy_mcp.py`, `state/redeploy.py` — deploy/แพตช์ ซ้ำ
- `state/mcp_credentials.json` (600) — token + project id + URL
- `state/mcp.config.example.json` — template ไปวางใน mcp.json ของ app
