/**
 * Firebase Configuration for Scouts Go Solar (SGS)
 *
 * วิธีตั้งค่า Firebase:
 * 1. สร้างโปรเจกต์ใน Firebase Console (https://console.firebase.google.com/)
 * 2. เปิดใช้งาน Authentication -> Sign-in method -> Email/Password
 * 3. เปิดใช้งาน Cloud Firestore และนำกฎจากไฟล์ firestore.rules ไปวางใน Rules
 * 4. คัดลอกค่า firebaseConfig จาก Project Settings มาแทนที่ค่าด้านล่างนี้
 *
 * หมายเหตุ: หากยังไม่ได้ใส่ค่าจริง (ยังเป็น "YOUR_API_KEY")
 * ระบบจะทำงานในโหมดทดสอบ (Local Demo Mode) โดยเก็บข้อมูลในเบราว์เซอร์ชั่วคราว
 */

export const firebaseConfig = {
  apiKey: "AIzaSyDwuGRgvmZAlokb3lGVkD2BwuTLt0scgI4",
  authDomain: "sgsleaning.firebaseapp.com",
  projectId: "sgsleaning",
  storageBucket: "sgsleaning.firebasestorage.app",
  messagingSenderId: "297198526618",
  appId: "1:297198526618:web:f24f29000fbb92dfe3bf23",
  measurementId: "G-T4WJX0PLRF"
};

/**
 * รายชื่ออีเมลผู้ดูแลระบบ (Admin) ที่มีสิทธิ์อัปโหลดภาพกิจกรรมและเพิ่มวารสารรายเดือน
 * (สามารถเพิ่มอีเมลของคุณเองลงในรายการนี้ได้)
 */
export const ADMIN_EMAILS = [
  "chainlhong@gmail.com",
];

export function isFirebaseConfigured() {
  return (
    firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== "YOUR_API_KEY" &&
    !firebaseConfig.projectId.includes("YOUR_PROJECT_ID")
  );
}
