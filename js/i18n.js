const LANG_KEY = "sgs_lang";
const langListeners = new Set();

export function getLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === "en" ? "en" : "th";
  } catch {
    return "th";
  }
}

export function setLang(lang) {
  const next = lang === "en" ? "en" : "th";
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {}
  document.documentElement.lang = next;
  applyStaticI18n();
  langListeners.forEach((cb) => cb(next));
}

export function onLangChange(cb) {
  langListeners.add(cb);
  return () => langListeners.delete(cb);
}

export function t(th, en) {
  return getLang() === "en" ? en : th;
}

export const UI_DICT = {
  // Common / Navbar / Footer
  "nav.home": { th: "หน้าแรก", en: "Home" },
  "nav.learn": { th: "บทเรียนออนไลน์", en: "Online Lessons" },
  "nav.manuals": { th: "คู่มือ PDF", en: "PDF Manuals" },
  "nav.journal": { th: "วารสาร", en: "Newsletters" },
  "nav.activities": { th: "คลังกิจกรรม", en: "Activities" },
  "nav.verify": { th: "ตรวจสอบใบประกาศ", en: "Verify Certificate" },
  "nav.myCert": { th: "ใบประกาศของฉัน", en: "My Certificate" },
  "nav.login": { th: "เข้าสู่ระบบ", en: "Login" },
  "nav.register": { th: "ลงทะเบียน", en: "Register" },
  "nav.logout": { th: "ออกจากระบบ", en: "Logout" },

  // Index Hero & Sections
  "hero.badge": {
    th: "WOSM Earth Tribe Initiative • SDG 7 & SDG 13",
    en: "WOSM Earth Tribe Initiative • SDG 7 & SDG 13",
  },
  "hero.title1": { th: "บทเรียนออนไลน์", en: "Online Learning" },
  "hero.desc": {
    th: "เรียนรู้พลังงานแสงอาทิตย์และทักษะลูกเสือเพื่อความยั่งยืน อ้างอิงเนื้อหาและกิจกรรมปฏิบัติจริงจากคู่มือ Scouts Go Solar Handbook ขององค์การลูกเสือโลก (WOSM) พร้อมระบบทดสอบและออกเกียรติบัตรออนไลน์ที่ตรวจสอบความถูกต้องได้",
    en: "Learn solar energy and Scout sustainability skills based on the official WOSM Scouts Go Solar Handbook, complete with online assessment and verifiable digital certificates.",
  },
  "hero.startBtn": { th: "เข้าสู่บทเรียนออนไลน์", en: "Start Online Lessons" },
  "hero.regBtn": { th: "ลงทะเบียนผู้เรียนใหม่", en: "Register New Learner" },
  "hero.cardTitle": { th: "โครงสร้างหลักสูตร WOSM", en: "WOSM Curriculum Structure" },
  "hero.cardBadge": { th: "4 บทเรียน + สอบวัดผล", en: "4 Modules + Final Quiz" },
  "hero.m1Desc": { th: "ดวงอาทิตย์ พลังงานหมุนเวียน และนาฬิกาแดด", en: "The Sun, renewable energy & sundials" },
  "hero.m2Desc": { th: "รังสี UV ชั้นโอโซน ภาวะเรือนกระจก และการป้องกันแดด", en: "UV rays, ozone layer, greenhouse effect & sun safety" },
  "hero.m3Desc": { th: "โซลาร์เซลล์ เตาอบพลังงานแสงอาทิตย์ และน้ำดื่ม SODIS", en: "Photovoltaics, solar cookers & SODIS water disinfection" },
  "hero.m4Desc": { th: "Solar Lunch, Solar Shower และโครงงานชุมชน Earth Tribe", en: "Solar Lunch, Solar Shower & Earth Tribe community action" },
  "home.modulesHeading": { th: "เนื้อหาบทเรียนอ้างอิงคู่มือ WOSM", en: "WOSM Handbook Curriculum" },
  "home.modulesSub": {
    th: "ออกแบบตามกรอบการเรียนรู้ของ Scouts Go Solar Handbook เพื่อเสริมสร้างทักษะพลังงานสะอาดและการลงมือปฏิบัติจริง",
    en: "Designed around the Scouts Go Solar Handbook to build clean energy awareness and hands-on skills.",
  },
  "home.certStepsTitle": { th: "ขั้นตอนการรับเกียรติบัตรออนไลน์", en: "How to Earn Your Certificate" },
  "home.step1Title": { th: "1. ลงทะเบียน", en: "1. Register" },
  "home.step1Desc": {
    th: "สมัครสมาชิกด้วยชื่อ-นามสกุลจริงและชื่อกองลูกเสือ เพื่อใช้บันทึกผลการเรียน",
    en: "Sign up with your full name and Scout unit to track your learning progress.",
  },
  "home.step2Title": { th: "2. เรียนและสอบ", en: "2. Learn & Quiz" },
  "home.step2Desc": {
    th: "ศึกษาบทเรียนครบทั้ง 4 บท และทำแบบทดสอบท้ายบทเรียนให้ผ่านเกณฑ์ 80%",
    en: "Complete all 4 modules and pass the final assessment with at least 80%.",
  },
  "home.step3Title": { th: "3. รับใบประกาศ", en: "3. Get Certified" },
  "home.step3Desc": {
    th: "ระบบออกเกียรติบัตรพร้อมรหัสอ้างอิงและ QR Code สำหรับตรวจสอบได้ทันที",
    en: "Receive an instant certificate with a unique ID and verifiable QR Code.",
  },
  "home.verifyTitle": { th: "ตรวจสอบเกียรติบัตร", en: "Verify Certificate" },
  "home.verifyDesc": {
    th: "กรอกรหัสเกียรติบัตร (เช่น SGS-2026-XXXXXX) เพื่อตรวจสอบความถูกต้อง",
    en: "Enter a certificate ID (e.g. SGS-2026-XXXXXX) to verify authenticity.",
  },
  "home.verifyBtn": { th: "ตรวจสอบ", en: "Verify" },

  // Verify Page
  "verify.heading": { th: "ตรวจสอบความถูกต้องของเกียรติบัตร", en: "Certificate Verification" },
  "verify.sub": {
    th: "กรอกรหัสเกียรติบัตร Scouts Go Solar (เช่น SGS-2026-XXXXXX) เพื่อตรวจสอบข้อมูลผู้ได้รับใบประกาศ",
    en: "Enter a Scouts Go Solar Certificate ID (e.g. SGS-2026-XXXXXX) to verify recipient details.",
  },
  "verify.btn": { th: "ตรวจสอบข้อมูล", en: "Verify Now" },

  // Manuals Page
  "manuals.heading": { th: "คลังคู่มือและแบบประดิษฐ์ PDF", en: "Official PDF Manuals & DIY Guides" },
  "manuals.sub": {
    th: "รวมเอกสารคู่มือหลัก (Handbook & Workbook), เกมการ์ดความรู้ และวิธีประดิษฐ์อุปกรณ์พลังงานแสงอาทิตย์ DIY จาก Solafrica ครบทั้ง 25 ไฟล์ภาษาอังกฤษ",
    en: "All 25 official English Solafrica x WOSM handbooks, workbooks, card games, and DIY solar construction manuals.",
  },
  "manuals.toJournal": { th: "ไปหน้าวารสาร WOSM →", en: "Go to WOSM Newsletters →" },
  "manuals.source": { th: "ต้นฉบับ Solafrica ↗", en: "Solafrica Source ↗" },

  // Journal Page
  "journal.heading": { th: "วารสาร Scouts Go Solar", en: "Scouts Go Solar Newsletters" },
  "journal.sub": {
    th: "รวมวารสารอย่างเป็นทางการขององค์การลูกเสือโลก (WOSM) ตั้งแต่อดีตจนถึงปัจจุบัน สามารถเปิดอ่านฉบับเต็มในเว็บหรือดาวน์โหลดเก็บไว้ได้ทันที",
    en: "Official World Scouting (WOSM) Scouts Go Solar newsletters and reports, ready to read online or download as PDF.",
  },
  "journal.listTitle": { th: "วารสารทั้งหมด (เรียงจากฉบับล่าสุด)", en: "All Editions (Newest First)" },
  "journal.listSub": { th: "รวบรวมจาก WOSM Learning Zone (learn.scout.org)", en: "Curated from WOSM Learning Zone (learn.scout.org)" },
  "journal.toManuals": { th: "ไปหน้าคลังคู่มือ PDF →", en: "Go to PDF Manuals →" },

  // Activities Page
  "act.heading": { th: "คลังกิจกรรมลูกเสือ (อัปโหลดผลงาน)", en: "Scout Activity Showcase" },
  "act.sub": {
    th: "แบ่งปันภาพถ่ายและบันทึกผลการลงมือปฏิบัติจริง เช่น เตาอบพลังงานแสงอาทิตย์, SODIS, Solar Lunch และโครงงานชุมชนของกองลูกเสือคุณ",
    en: "Explore hands-on solar energy projects implemented by Scout groups—solar cookers, SODIS, Solar Lunch, and community action.",
  },
  "act.listTitle": { th: "ผลงานกิจกรรมที่อัปโหลดทั้งหมด", en: "Published Activities" },
  "act.listSub": { th: "เลือกกรองตามบทเรียนของคู่มือ WOSM ได้ทันที", en: "Filter by WOSM Handbook module" },
};

export const MODULE_EN = {
  "module-1": {
    badge: "Module 1",
    title: "Sun is Life",
    duration: "15 mins",
    sdg: "SDG 7: Affordable and Clean Energy",
    summary:
      "Understand the Sun as Earth's primary energy source, the difference between renewable and non-renewable energy, and hands-on WOSM experiments.",
  },
  "module-2": {
    badge: "Module 2",
    title: "Impact of the Sun",
    duration: "15 mins",
    sdg: "SDG 13: Climate Action",
    summary:
      "Learn the benefits and risks of UV radiation, the ozone layer, the greenhouse effect, sunburn prevention, and sunstroke first aid.",
  },
  "module-3": {
    badge: "Module 3",
    title: "Uses of Solar Energy",
    duration: "20 mins",
    sdg: "SDG 7: Clean Energy Innovation",
    summary:
      "Explore Photovoltaic (PV) and Solar Thermal technologies, building a Copenhagen Solar Cooker, Desert Cooler, Solar Food Dryer, and SODIS water purification.",
  },
  "module-4": {
    badge: "Module 4",
    title: "Go Solar",
    duration: "15 mins",
    sdg: "SDG 7 & SDG 13: Earth Tribe Challenge",
    summary:
      "Put solar energy into practice with Solar Lunch, Solar Shower, Solar Campfire, and a Community Action Plan for the Scouts Go Solar Challenge Badge.",
  },
};

export function applyStaticI18n(root = document) {
  const lang = getLang();
  document.documentElement.lang = lang;
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const entry = UI_DICT[key];
    if (entry && entry[lang]) {
      el.textContent = entry[lang];
    }
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    const entry = UI_DICT[key];
    if (entry && entry[lang]) {
      el.setAttribute("placeholder", entry[lang]);
    }
  });
}
