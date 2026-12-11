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
  "nav.journal": { th: "จดหมายข่าว", en: "Newsletters" },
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
    th: "เรียนรู้พลังงานแสงอาทิตย์และทักษะลูกเสือเพื่อความยั่งยืน อ้างอิงเนื้อหาและกิจกรรมปฏิบัติจริงจากคู่มือ Scouts Go Solar Handbook ขององค์การลูกเสือโลก (WOSM)\nพร้อมระบบทดสอบและออกเกียรติบัตรออนไลน์ที่ตรวจสอบความถูกต้องได้",
    en: "Learn solar energy and Scout sustainability skills based on the official WOSM Scouts Go Solar Handbook,\ncomplete with online assessment and verifiable digital certificates.",
  },
  "hero.startBtn": { th: "เข้าสู่บทเรียนออนไลน์", en: "Start Online Lessons" },
  "hero.regBtn": { th: "ลงทะเบียนผู้เรียนใหม่", en: "Register New Learner" },
  "hero.fbBtn": { th: "เพจ Facebook SgS Thailand ↗", en: "SgS Thailand Facebook ↗" },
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
  "home.certStepsTitle": { th: "ขั้นตอนและเงื่อนไขการรับเกียรติบัตร", en: "Certificate Steps & Requirements" },
  "home.step1Title": { th: "1. ลงทะเบียน", en: "1. Register" },
  "home.step1Desc": {
    th: "สมัครสมาชิกด้วยคำนำหน้า ชื่อ-นามสกุลจริง (ไทย-อังกฤษ) และชื่อกองลูกเสือ",
    en: "Sign up with your full name (Thai & English) and Scout unit to track your progress.",
  },
  "home.step2Title": { th: "2. เรียนครบ 4 บท และสอบ ≥ 80%", en: "2. 4 Modules & Quiz ≥ 80%" },
  "home.step2Desc": {
    th: "ศึกษาบทเรียนครบทั้ง 4 บท และทำแบบทดสอบ 50 ข้อ (100 คะแนน) ให้ผ่านเกณฑ์ 80 คะแนนขึ้นไป",
    en: "Complete all 4 modules and pass the 50-question exam (80/100 points or higher).",
  },
  "home.step3ActTitle": { th: "3. ส่งกิจกรรม 2 ผลงาน", en: "3. 2 Approved Activities" },
  "home.step3ActDesc": {
    th: "อัปโหลดกิจกรรมพลังงานแสงอาทิตย์ที่มีภาพตนเองร่วมปฏิบัติอย่างน้อย 2 กิจกรรม และผ่านการอนุมัติจาก Admin",
    en: "Upload at least 2 hands-on solar activity posts featuring yourself, approved by an Admin.",
  },
  "home.step3Title": { th: "4. รับเกียรติบัตร", en: "4. Get Certified" },
  "home.step3Desc": {
    th: "ปลดล็อกเกียรติบัตรทันที พร้อมรหัสอ้างอิงและ QR Code สำหรับตรวจสอบความถูกต้อง",
    en: "Unlock your certificate with a unique ID and verifiable QR Code.",
  },
  "home.verifyTitle": { th: "ตรวจสอบเกียรติบัตร", en: "Verify Certificate" },
  "home.verifyDesc": {
    th: "กรอกรหัสเกียรติบัตร, 6 ตัวท้าย หรืออีเมลผู้เรียน",
    en: "Enter a certificate ID, 6-char short code, or learner email.",
  },
  "home.verifyBtn": { th: "ตรวจสอบ", en: "Verify" },

  // Verify Page
  "verify.heading": { th: "ตรวจสอบความถูกต้องของเกียรติบัตร", en: "Certificate Verification" },
  "verify.sub": {
    th: "กรอกรหัสเกียรติบัตร (เช่น SGS-2026-XXXXXX หรือ 6 ตัวท้าย) หรือกรอกอีเมลผู้เรียนเพื่อตรวจสอบ",
    en: "Enter a Certificate ID (full or 6-char code) or the learner's email to verify.",
  },
  "verify.btn": { th: "ตรวจสอบข้อมูล", en: "Verify Now" },

  // Manuals Page
  "manuals.heading": { th: "คลังคู่มือกิจกรรมและสิ่งประดิษฐ์พลังงานแสงอาทิตย์", en: "Solar Activity Manuals & DIY Guides (PDF)" },
  "manuals.sub": {
    th: "ดาวน์โหลดคู่มือผู้กำกับ (Handbook), สมุดกิจกรรม (Workbook), เกมการ์ดความรู้\nและแบบประดิษฐ์อุปกรณ์พลังงานแสงอาทิตย์ DIY จาก Solafrica ครบทั้ง 25 ฉบับ (ภาษาอังกฤษ)",
    en: "Download all 25 official English Solafrica × WOSM resources—Leader Handbooks,\nWorkbooks, Learning Card Games, and DIY Solar Construction Guides.",
  },
  "manuals.toJournal": { th: "ไปหน้าจดหมายข่าว WOSM →", en: "Go to WOSM Newsletters →" },
  "manuals.source": { th: "ต้นฉบับ Solafrica ↗", en: "Solafrica Source ↗" },

  // Journal Page
  "journal.heading": { th: "จดหมายข่าว Scouts Go Solar", en: "Scouts Go Solar Newsletters" },
  "journal.sub": {
    th: "รวมจดหมายข่าวอย่างเป็นทางการขององค์การลูกเสือโลก (WOSM) ตั้งแต่อดีตจนถึงปัจจุบัน สามารถเปิดอ่านฉบับเต็มในเว็บหรือดาวน์โหลดเก็บไว้ได้ทันที",
    en: "Official World Scouting (WOSM) Scouts Go Solar newsletters and reports, ready to read online or download as PDF.",
  },
  "journal.listTitle": { th: "จดหมายข่าวทั้งหมด (เรียงจากฉบับล่าสุด)", en: "All Editions (Newest First)" },
  "journal.listSub": { th: "รวบรวมจาก WOSM Learning Zone (learn.scout.org)", en: "Curated from WOSM Learning Zone (learn.scout.org)" },
  "journal.toManuals": { th: "ไปหน้าคลังคู่มือ PDF →", en: "Go to PDF Manuals →" },

  // Songs Page
  "songs.heading": { th: "เพลง SGS TH", en: "SGS TH Songs" },
  "songs.sub": {
    th: "รวมเพลงประจำโครงการ Scouts Go Solar ประเทศไทย หลายจังหวะและเวอร์ชัน พร้อมเนื้อร้องภาษาไทย–อังกฤษสำหรับใช้ประกอบกิจกรรมค่ายและรอบกองไฟ",
    en: "Official Scouts Go Solar Thailand songs in multiple styles and versions, complete with Thai & English lyrics for Scout camps and campfires.",
  },
  "songs.toLesson": { th: "ไปบทที่ 4 (Go Solar) →", en: "Go to Module 4 →" },

  // Activities Page
  "act.heading": { th: "คลังกิจกรรมลูกเสือ (อัปโหลดผลงาน)", en: "Scout Activity Showcase" },
  "act.sub": {
    th: "แบ่งปันภาพถ่ายและบันทึกผลการลงมือปฏิบัติจริง เช่น เตาอบพลังงานแสงอาทิตย์, SODIS, Solar Lunch และโครงงานชุมชนของกองลูกเสือคุณ",
    en: "Explore hands-on solar energy projects implemented by Scout groups—solar cookers, SODIS, Solar Lunch, and community action.",
  },
  "act.listTitle": { th: "ผลงานกิจกรรมที่อัปโหลดทั้งหมด", en: "Published Activities" },
  "act.listSub": { th: "เลือกกรองตามบทเรียนของคู่มือ WOSM ได้ทันที", en: "Filter by WOSM Handbook module" },

  // Earth Tribe & WOSM Story Section
  "earth.badge": { th: "WOSM Better World Framework", en: "WOSM Better World Framework" },
  "earth.title": { th: "รู้จัก Earth Tribe และเรื่องราว Scouts Go Solar", en: "About Earth Tribe & Scouts Go Solar" },
  "earth.sub": {
    th: "Scouts Go Solar เป็นหนึ่งในเส้นทางหลักของโครงการ Earth Tribe\nจากองค์การลูกเสือโลก (WOSM) เพื่อสร้างเยาวชนผู้นำด้านสิ่งแวดล้อม\nและพลังงานสะอาด",
    en: "Scouts Go Solar is a core challenge under WOSM's Earth Tribe initiative,\nempowering youth to champion clean energy and climate action.",
  },
  "earth.c1Title": { th: "Earth Tribe 3 เส้นทางหลัก", en: "3 Earth Tribe Challenges" },
  "earth.c1Desc": {
    th: "ประกอบด้วย Scouts Go Solar (ร่วมกับ Solafrica), Champions for Nature (ร่วมกับ UNICEF) และ Tide Turners Plastic (ร่วมกับ UNEP) เพื่อบรรลุเป้าหมาย SDGs",
    en: "Includes Scouts Go Solar (with Solafrica), Champions for Nature (with UNICEF), and Tide Turners Plastic (with UNEP) supporting the UN SDGs.",
  },
  "earth.c2Title": { th: "จากสวิตเซอร์แลนด์สู่ประเทศไทย", en: "From KISC to Thailand" },
  "earth.c2Desc": {
    th: "เริ่มต้นที่ศูนย์ลูกเสือโลก Kandersteg (KISC) สวิตเซอร์แลนด์ ก่อนขยายเป็น Regional Training ทั่วโลก รวมถึงค่ายลูกเสือวชิราวุธ จ.ชลบุรี (พ.ค. 2024) ปัจจุบันประเทศไทยมี Scouts Go Solar Ambassador แล้ว 5 คน",
    en: "Started at Kandersteg International Scout Centre (KISC) in Switzerland and expanded into Regional Trainings, including Chon Buri, Thailand (May 2024). Thailand now has 5 Scouts Go Solar Ambassadors.",
  },
  "earth.c3Title": { th: "เส้นทาง Solar Ambassador", en: "Solar Ambassador Path" },
  "earth.c3Desc": {
    th: "เรียนรู้ครบ 4 หมวด → ลงมือทำโครงงานพลังงานแสงอาทิตย์ในชุมชน → บันทึกผลและชั่วโมงจิตอาสาบนแพลตฟอร์ม sdgs.scout.org",
    en: "Complete all 4 modules → Lead a community solar project → Log your impact and service hours on sdgs.scout.org.",
  },
  "earth.sdgLink": { th: "เยี่ยมชมโครงการ Earth Tribe บน scout.org ↗", en: "Explore Earth Tribe on scout.org ↗" },
  "earth.solafricaLink": { th: "เยี่ยมชม Scouts Go Solar บน solafrica.ch ↗", en: "Explore Scouts Go Solar on solafrica.ch ↗" },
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
