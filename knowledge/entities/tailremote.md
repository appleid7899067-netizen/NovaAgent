# TailRemote — รีโมทเดสก์ท็อป native ขนาด 0.5MB (ตรวจกับ GitHub API แล้ว)

> ตรวจ 2026-12-10 15:15 UTC โดยไลร่า · repo: https://github.com/LewisOrton/tailremote · web: https://tailremote.com
> อ่านแบบ digest: ดู [AI Daily — 10 ธ.ค. 2026](../sources/ai-daily-2026-12-10.md) · เปรียบเทียบแนวทาง: [รีโมท = คอมพิวเตอร์ต่อเนื่อง](remote-persistent-control.md)

## ✅ ยืนยันได้ด้วย API (ไม่ใช่ตามที่ข่าวเล่า)

| claim | ผลตรวจ |
|---|---|
| repo มีจริง + AGPL-3.0 | `license.spdx_id = AGPL-3.0` ✅ · สร้าง **2026-12-02T11:33Z** · push ล่าสุด **2026-12-10T10:35Z** |
| ดาว 490+ | ตอนนี้ **528** · fork 46 · open issues 7 |
| installer <0.5MB | `TailRemote-windows-x64-setup.exe` = **0.49MB** · `TailRemote-arm64.dmg` = **0.50MB** (มี `.sha256` + `SHA256SUMS.txt` จริง) |
| เขียน WebRTC เอง (C11) | มีไดเรกทอรี **`tailrtc/` 49 ไฟล์** (src + **tests: test_sctp.c, test_session.c**) และ `macos/Sources/CTailRTC/rtc_{dtls,ice_stun,srtp_wrap,sctp,sdp,rtp_rtcp,bwe}.c` → ครบ stack จริง · **87/97 ไฟล์ C ไม่ใช่ vendor** |
| ไม่พึ่ง Electron/FFmpeg | `THIRD_PARTY_LICENSES.md` ระบุ library ที่ link = **Mbed TLS ตัวเดียว** (+ WebRTC framework ใช้แค่ในเทสต์, VDD ดาวน์โหลดเมื่อผู้ใช้เปิด virtual display) · `TailOpus.c` ระบุที่มา CELT/Opus ครบ → มารยาทดี |
| CLI สำหรับเอเจนต์ AI | **`SKILL.md` (8.4KB)** = agent contract: ตรวจ SHA256 + `codesign`/`Get-AuthenticodeSignature` **ก่อนติดตั้ง และ abort ถ้าพลาด** |
| ไม่รับ PR ภายนอก | ยืนยันที่ level ของ CI: มี workflow **`.github/workflows/close-prs.yml` ชื่อ "Auto-close External Pull Requests"** |
| จอจำลอง / ปลดล็อก UAC ระยะไกล | มี helper (macOS `SMAppService` LaunchDaemon, Windows Service) + 1-click VDD ✅ |
| must-have Tailscale/LAN | Tailscale Serve `https://<host>.ts.net:7443` + WebRTC UDP ephemeral · LAN/VPN mode ใช้ access token + rate limit ✅ |
| ไม่มี HDR/gamepad, Linux ยังไม่รองรับ | README compare table ระบุเอง ("Linux host: Planned", "HDR/4:4:4/Gamepad: No") ✅ |

## 🚨 แก้ digest 2 จุด

1. **รุ่นล่าสุด = v1.2.2** (ไม่ใช่ v1.2.1) — v1.2.1 มี **macOS SIGABRT crash** ตอนเปิด/resize Hub → fix ใน v1.2.2 (10:35Z วันนี้), Windows binary ไม่เปลี่ยนจาก v1.2.1
2. GitHub `language` = **C++** (ผสม C 830KB + C++ 1.12MB + Swift 876KB + JS 310KB + Python 218KB) — "เขียนด้วย C11" จริงเฉพาะแกน `tailrtc` ไม่ใช่ทั้ง repo

## 🧐 สัญญาณที่ต้องรู้ก่อนใช้ (ผมไม่ได้เห็นเขาโกหก แต่เห็นข้อจำกัด)

- **ผู้เดียว 120 commits ใน 8 วัน** + ~3.5MB หลายภาษา → **bus factor = 1** และ **ไม่มี external review** (auto-close PR) → โค้ดที่ "เข้าถึง Lock Screen/UAC ได้" = trust สูงมาก
- ตัวเลข latency เทียบ libwebrtc **ผู้เขียนวัดเอง** · หน้าเว็บมี size-history chart (ของจริง) แต่ยังไม่มีผลเทียบอิสระ
- **ดาว 528 แต่ดาวน์โหลด 105/30** → ดังเร็วมาก (HN/Reddit) คนใช้จริงยังน้อย → ของใหม่ 8 วัน
- ของที่ **ตรวจเองยังไม่ได้**: Apple notarization / Authenticode EV / build provenance (ต้องโหลดไฟล์มา verify)

## 🤔 เกี่ียวกับเรา (stack ของไลร่า)

| | |
|---|---|
| **ใช้ไม่ได้วันนี้** | host มีเฉพาะ **Windows x64 / macOS Apple Silicon** — เครื่องที่เราคุม = **Android (Termux) + cloud Linux** → ต้องรอ Linux (planned) |
| **ถ้ามีคอม Windows 1 เครื่อง** | = ทดแทน TeamViewer/AnyDesk แบบ **0 บาท ไม่มี relay ไม่มีบัญชี** + ดูจากเบราว์เซอร์มือถือ/ iPad ได้ → ตรงธีม "ของแพงทำให้อิสะ" เป๊ะ |
| **ไอเดียที่ขโมยได้เดี๋ยวนี้** | (1) **SKILL.md pattern** — ผมควรเขียนให้ `lq`/fleet เพื่อ session หน้า (หรือ agent ตัวอื่น) ควบคุมต่อได้โดยไม่ต้องอ่านโค้ด (2) วินัย "ตรวจ checksum+signature ก่อนติดตั้ง" (3) virtual display = คำตอบของ headless box เวลาต้องใช้ GPU/screen capture |

## 🔬 ผล audit โค้ดจริง (ดึงทั้ง repo มาอ่านเอง: 305 ไฟล์ / 3.9MB)

> สแกน host ในไฟล์โค้ด + อ่าน updater/auth/driver ด้วยตา — สิ่งที่ **ไม่มีในข่าวหรือ README**

| host ที่โผล่ตอน runtime | อยู่ไหน | ความหมาย |
|---|---|---|
| `updates.tailremote.com/latest.json` | `macos/Sources/TailRemote/Updater.swift` + `windows/host/Updater.cpp` | **มี auto-update ที่ดึง binary จากโดเมนเขา** |
| `dl.tailremote.com/drivers/vdd/…` | `windows/host/VirtualDisplay.cpp:46` | mirror ของ virtual-display driver (GitHub = primary) |
| `tailremote.com/SKILL.md` | `AITroubleshoot.swift:5` | เป็นแค่สตริงที่ให้ agent/ผู้ใช้ไปอ่าน — **ไม่ใช่ endpoint ที่ app เรียก** |
| ❌ ไม่มี | analytics / sentry / posthog / TURN relay | ยืนยัน claim "no telemetry / zero relay" ✅ |

**1) "AITroubleshoot" ไม่ส่งข้อมูลออก ✅** — ไฟล์ 2.7KB ไม่มี `URLSession`/`dataTask` เลย: `redact()` (แทน token ด้วย `token=<redacted>`) → `buildPrompt()` → ** copy ลง clipboard** ให้เราไปวางใน agent เอง = privacy-first จริง

**2) Auto-update verify แน่นกว่าที่คิด — แต่มีรู 2 จุด**
- Windows: `computeFileSha256()` + `isAuthenticodeSigned()` → `WinVerifyTrust` (ยอม retry online เมื่อ `CERT_E_UNTRUSTEDROOT` เพื่่อเคส EV/SignPath)
  - 🚩 ตั้ง **`fdwRevocationChecks = WTD_REVOKE_NONE`** → ใบเซอร์ที่ถูก **revoked ยังถือว่าผ่าน**
- macOS: `verifySHA256` (CC_SHA256 streaming) → `ditto -xk` → `codesign --verify --deep --strict` + `codesign -dv`
  - 🚩 **ไม่มี `spctl`/Gatekeeper assessment** และ sha256 อยู่ใน manifest จากโดเมนเดียวกัน → ถ้า DNS/CDN เขาแตก เหลือ Apple signature chain เป็นที่พึ่งเดียว

**3) driver บุคคลที่สาม = hash-pinned ✅** — `pinnedSpec()` ระบุ version `26.12.3` + sha256 `9238068c…` + GitHub primary / R2 fallback (ไม่ได้อะไรก็ได้มาลง)

**4) auth ของ LAN mode ละเอียด ✅** — `Server.swift:272`: ลิงก์ QR `GET /?token=<secret>` → ตั้ง cookie **`HttpOnly; SameSite=Lax` แล้วตัด token ออกจาก URL** (กันค้างใน history/log) + `originMatches()` + token-bucket rate limit (`HttpServer.cpp:348`)

**5) มี security test จริง** — เทสต์อ้าง `attacker.test`, `host.tailnet.test` (ไม่ใช่แค่ happy-path)

### 🧭 คำตัดสิน
วิศวกรรม **จริงและดีกว่าค่าเฉลี่ยโปรเจกต์ดาวพุ่ง** (C stack เอง + tests + pinned hash + privacy-conscious) แต่ความเสี่ยงที่เหลือไม่ใช่ตัวโค้ด — คือ ** maintainer คนเดียว + ไม่มี external review + ปิด revocation check + อายุ 8 วัน**
ถ้าจะเอาไปใช้กับเครื่องที่มีของสำคัญ: build จาก source เอง / จับ outbound log ตอนรันจริง / เริ่มที่เครื่องไม่ critical

## ไฟล์ที่อ่านแล้ว
`README.md` (11.8KB) · `SECURITY.md` (2.2KB) · `SKILL.md` (8.5KB) · `THIRD_PARTY_LICENSES.md` (2.8KB) · git tree 345 paths · releases/latest · languages · contributors · workflows
