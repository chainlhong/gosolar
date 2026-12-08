# Scouts Go Solar (SGS) — บทเรียนออนไลน์ลูกเสือรักษ์พลังงานแสงอาทิตย์

ระบบบทเรียนออนไลน์เรื่อง **Scouts Go Solar** อ้างอิงเนื้อหาและกิจกรรมจากคู่มือ **Scouts Go Solar Handbook** ขององค์การลูกเสือโลก (WOSM) ร่วมกับ Solafrica ภายใต้โครงการ **Earth Tribe** (สนับสนุน SDG 7 และ SDG 13)

## ฟีเจอร์หลัก
1. **ระบบสมาชิก (ลงทะเบียน / เข้าสู่ระบบ)**: บันทึกชื่อ-นามสกุล, ประเภทลูกเสือ, กองลูกเสือ/หน่วยงาน และจังหวัด เพื่อใช้ออกเกียรติบัตร
2. **บทเรียนออนไลน์ 4 บท (อ้างอิงคู่มือ WOSM)**:
   - บทที่ 1: **Sun is Life** (ดวงอาทิตย์คือชีวิต, พลังงานหมุนเวียน, Colours of Solar Energy, นาฬิกาแดด)
   - บทที่ 2: **Impact of the Sun** (รังสี UV, ชั้นโอโซน, ภาวะเรือนกระจก, การป้องกันแดดและโรคลมแดด)
   - บทที่ 3: **Uses of Solar Energy** (โซลาร์เซลล์ PV, เตาอบพลังงานแสงอาทิตย์ Solar Box Cooker, น้ำดื่ม SODIS)
   - บทที่ 4: **Go Solar** (Solar Lunch, Solar Shower, โครงงานชุมชน Earth Tribe)
3. **แบบทดสอบวัดความรู้ท้ายบทเรียน (15 ข้อ)**: เกณฑ์ผ่าน 80% (12/15 คะแนน)
4. **ระบบออกเกียรติบัตรออนไลน์ (`certificate.html`)**: ออกรหัสเกียรติบัตรอัตโนมัติ (เช่น `SGS-2026-XXXXXX`) พร้อม QR Code และปุ่มพิมพ์ / บันทึกเป็น PDF
5. **ระบบตรวจสอบเกียรติบัตร (`verify.html`)**: บุคคลทั่วไปหรือผู้บังคับบัญชาสามารถกรอกรหัสหรือสแกน QR Code เพื่อตรวจสอบความถูกต้องได้ทันที

## การเชื่อมต่อ Firebase (Auth + Firestore)
หากยังไม่ได้ตั้งค่า ระบบจะทำงานใน **Demo Mode** (เก็บข้อมูลใน `localStorage` ของเบราว์เซอร์) เพื่อทดสอบได้ทันที

เมื่อต้องการใช้งานจริงออนไลน์:
1. สร้างโปรเจกต์ใน [Firebase Console](https://console.firebase.google.com/)
2. เปิดใช้งาน **Authentication** > Sign-in method > **Email/Password**
3. เปิดใช้งาน **Cloud Firestore** และนำกฎความปลอดภัยจากไฟล์ `firestore.rules` ไปวางในแท็บ **Rules**
4. นำค่า `firebaseConfig` จาก Project Settings มาใส่ในไฟล์ `js/firebase-config.js`
5. เปิดใช้งาน **GitHub Pages** หรือ **Firebase Hosting**

## อ้างอิงเอกสารคู่มือ
- WOSM x Solafrica Scouts Go Solar Downloads: https://solafrica.ch/en/projects/scouts-go-solar-international/downloads/
