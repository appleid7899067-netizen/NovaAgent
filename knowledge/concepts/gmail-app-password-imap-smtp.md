# Gmail App Password vs รหัสบัญชี — การวินิจฉัย IMAP/SMTP

_บันทึกจากงาน 2026-12-10: ตั้งอีเมลของ Lyra ให้ใช้ได้จริงผ่าน IMAP/SMTP_

## บทสรุปสั้น

ตั้งแต่มิ.ย. 2022 Google **ปิด Basic Auth** (การใช้รหัสบัญชี) กับ IMAP/SMTP/POP ไปแล้ว
ทุกโปรแกรมที่ไม่ได้ทำ OAuth ต้องใช้ **App Password** เท่านั้น — และต้อง **เปิด 2-Step Verification ก่อน**
ถ้าเปิด 2FA ใหม่ ๆ ยิ่งทำให้รหัสบัญชีใช้กับ IMAP ไม่ได้เลย (ก่อนเปิดอาจเคยหลุดผ่าน)

## รูปแบบรหัส — ตัวชี้ขาดที่ทำให้เสียเวลานาน

| สิ่งที่ได้มา | หน้าตา | ใช้กับ IMAP/SMTP |
|---|---|---|
| **App Password** | 16 ตัว = 4 กลุ่ม × 4 (เช่น `doer jtdy ptyi pklb`) | ✅ ใช้ได้ |
| Backup / Recovery codes | 10 รหัส × 8 ตัว (เช่น ชุด 32 ตัว 8 กลุ่ม) | ❌ ใช้ไม่ได้ |
| รหัสบัญชี | ที่ผู้ใช้ตั้งเอง | ❌ ถูกปฏิเสธเสมอ |

> ตัวอักษรใน App Password เป็น a–z / 0–9 — ระวังอ่านสับสน `l` vs `I` vs `1`, `0` vs `O`, `q` vs `g`
> วิธีปลอดภัยสุดคือ **กดปุ่ม Copy** ใน popup แล้ว paste ตรง ๆ หรือถ่ายภาพหน้าจอให้อ่าน

## วิธีอ่าน log เพื่อแยกว่า "ผิดรูปแบบ" หรือ "ผิดตัวอักษร"

ทดสอบด้วย `imaplib` / `smtplib` แล้วดูลักษณะการตอบของ SMTP หลัง STARTTLS:

```
auth methods: (none)                      ← Google ไม่เสนอวิธี auth เลย → ตัด connection ทิ้ง
                                             = Basic Auth ถูกปิด / รหัสผิดรูปแบบสนิท
```

เทียบกับ:

```
auth features: LOGIN PLAIN XOAUTH2 PLAIN-CLIENTTOKEN OAUTHBEARER XOAUTH
                                          ← Google ยอมให้ส่งรหัสไปตรวจ → รูปแบบถูก
                                             แต่ตัวอักษรในรหัสไม่ตรง
```

IMAP จะบอกตรง ๆ กว่า: `[AUTHENTICATIONFAILED] Invalid credentials` = ถึงขั้นเทียบรหัสแล้ว
(ถ้าถูกบล็อกที่เครือข่าย/ก่อน auth จะไม่ได้ error นี้)

## ลำดับขั้นที่ใช้ได้จริง

1. เปิด 2FA: `myaccount.google.com/signinoptions/two-step-verification`
2. สร้าง App Password: `myaccount.google.com/apppasswords` → ตั้งชื่อ (เช่น "Lyra") → Create
3. คัดลอก 16 ตัวจาก popup (ปุ่ม Copy) — popup แสดงครั้งเดียว ปิดแล้วต้องสร้างใหม่
4. ถ้าหาเมนูไม่เจอ: `myaccount.google.com/security` → "How you sign in to Google" → 2-Step Verification → เลื่อนล่างสุด → App passwords
5. IMAP 993 + SSL / SMTP 587 + STARTTLS ใช้ได้ทันที ไม่ต้องตั้งค่าอะไรเพิ่ม

## ข้อควรระวังตอนเก็บ credential

- เก็บในไฟล์แยก perm `600` (ของเรา: `state/mail.json`) + ใส่ใน `.gitignore`
- **อย่าเขียนรหัสลง `MEMORY.md`** หรือไฟล์ที่ auto-load เข้า context
- ระวังอุบัติเหตุเขียนทับไฟล์โค้ดด้วยไฟล์ credential — ควรตรวจขนาดไฟล์หลังเขียนทุกครั้ง
  (เคสจริง: `mail.py` ถูกเขียนทับด้วยไฟล์ credential 32 bytes จนโค้ดหาย ต้องเขียนกลับ)

## ที่เกี่ยวข้อง

- รายละเอียดบัญชีที่ตั้งสำเร็จ: ดู `MEMORY.md` หัวข้อ "อีเมลของฉัน"