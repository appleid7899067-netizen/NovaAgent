<a name="readme-top"></a>

<div align="center">
  <img src="public/favicon.svg" alt="PANUPHAN AI" width="72" height="72">
  <h1 align="center" style="border-bottom: none">PANUPHAN AI</h1>
  <p align="center">
    <strong>พื้นที่ทำงานสำหรับเอเจนต์เขียนโค้ด — เรียบง่าย ลงมือทำจริง</strong>
  </p>
  <p align="center">
    สั่งงานเป็นภาษาไทยหรืออังกฤษ แล้ว PANUPHAN AI จะอ่านโค้ด แก้ไฟล์ รันเทสต์ และรายงานผลให้คุณดู
  </p>
</div>

## PANUPHAN AI คืออะไร

PANUPHAN AI คือหน้าจอควบคุมสำหรับเอเจนต์ AI ที่ทำงานกับโค้ดของคุณ ใช้ได้กับ
OpenHands, Claude Code, Codex, Gemini, OpenCode หรือเอเจนต์ที่รองรับ ACP
โดยรันบนเครื่องคุณ (local), เซิร์ฟเวอร์ระยะไกล, หรือคลาวด์

- **PANU AI** ผู้ช่วยหลักของ PANUPHAN AI อยู่บนหน้าจอแรกของแอปทุกแพลตฟอร์ม
- แชตกับเอเจนต์พร้อมดู diff และไฟล์ที่เปลี่ยนแบบสด ๆ
- ตั้งค่า LLM ได้หลายเจ้า สลับโมเดลได้ในไม่กี่คลิก
- ระบบอัตโนมัติ (automation) ที่รันตามตารางเวลาหรือเหตุการณ์
- ปรับหน้าตาได้: ภาพพื้นหลัง หลายฟอนต์ และภาษาไทยเต็มรูปแบบ

## เริ่มใช้งาน (นักพัฒนา)

```bash
npm install
npm run dev:mock   # รันด้วยข้อมูลจำลอง ไม่ต้องมีแบ็กเอนด์
npm run dev        # ต่อกับเอเจนต์เซิร์ฟเวอร์จริง
```

คำสั่งที่ใช้บ่อย:

| คำสั่ง               | หน้าที่                        |
| ------------------ | --------------------------- |
| `npm run dev`      | โหมดพัฒนา ต่อแบ็กเอนด์จริง       |
| `npm run dev:mock` | โหมดพัฒนา ใช้ mock API        |
| `npm test`         | รันชุดทดสอบทั้งหมด              |
| `npm run lint`     | ตรวจ type, lint และรูปแบบโค้ด |
| `npm run build`    | สร้างไฟล์สำหรับ deploy         |

## รันด้วย Docker

อิมเมจที่พร้อมใช้คืออิมเมจต้นทางของ OpenHands Agent Canvas เวอร์ชันที่ปักไว้:

```bash
docker run --rm -p 3000:3000 ghcr.io/openhands/agent-canvas:1.54.0
```

## แอป Android (APK)

หน้าจอเดียวกันนี้ build เป็นแอป Android ได้ผ่าน Capacitor โดยใช้ Android SDK
(ต้องมี JDK 21 + `platforms;android-37.0` + `build-tools;37.0.0`):

```bash
npm ci
npm run android:apk    # ได้ android/app/build/outputs/apk/debug/app-debug.apk
npm run android:aab    # ได้ไฟล์ .aab สำหรับขึ้น Play Store (ยังไม่ลงนาม)
```

บนมือถือ แอปทำหน้าที่เป็น client: ต่อ OpenHands Cloud หรือ Agent Server ของคุณ
ผ่านเครือข่าย ส่วนฟีเจอร์ที่ต้องรันโปรเซสบนเครื่อง (local stack, terminal,
Docker) ใช้ไม่ได้บน Android รายละเอียดทั้งหมดอยู่ที่
[docs/android.md](docs/android.md)

## ภาษาและหน้าตา

- ภาษา: ไทย อังกฤษ และอีก 15 ภาษา (ตั้งค่า › แอปพลิเคชัน › ภาษา)
- ฟอนต์: ค่าเริ่มต้น, Inter, IBM Plex Sans Thai, Sarabun, JetBrains Mono
- ภาพพื้นหลัง: ธีมสำเร็จรูปหรือรูปของคุณเอง

## เครดิตและสัญญาอนุญาต

PANUPHAN AI พัฒนาต่อจาก **OpenHands Agent Canvas**
(<https://github.com/OpenHands/agent-canvas>) ซึ่งเผยแพร่ภายใต้สัญญาอนุญาต MIT
ลิขสิทธิ์เดิมของ OpenHands contributors ยังคงอยู่ในไฟล์ `LICENSE`
ดูรายละเอียดเพิ่มเติมได้ที่ `NOTICE`

ความช่วยเหลือและเอกสารต้นทาง: <https://docs.openhands.dev/>

<p align="right">(<a href="#readme-top">กลับขึ้นด้านบน</a>)</p>
