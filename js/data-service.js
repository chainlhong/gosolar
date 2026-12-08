import { firebaseConfig, isFirebaseConfigured, ADMIN_EMAILS } from "./firebase-config.js";

const DEMO_USERS_KEY = "sgs_demo_users";
const DEMO_SESSION_KEY = "sgs_demo_session";
const DEMO_CERTS_KEY = "sgs_demo_certs";
const DEMO_JOURNALS_KEY = "sgs_demo_journals_v5";
const DEMO_ACTIVITIES_KEY = "sgs_demo_activities_v2";

let fbApp = null;
let fbAuth = null;
let fbDb = null;
let fbModules = null;

async function ensureFirebase() {
  if (!isFirebaseConfigured()) return false;
  if (fbApp) return true;

  const [appMod, authMod, fsMod] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js"),
  ]);

  fbModules = { ...appMod, ...authMod, ...fsMod };
  fbApp = appMod.initializeApp(firebaseConfig);
  fbAuth = authMod.getAuth(fbApp);
  fbDb = fsMod.getFirestore(fbApp);
  return true;
}

export function isDemoMode() {
  return !isFirebaseConfigured();
}

export function isAdminUser(user) {
  if (!user) return false;
  const email = (user.email || "").trim().toLowerCase();
  return user.profile?.role === "admin" || ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(email);
}

function generateCertId() {
  const year = new Date().getFullYear();
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `SGS-${year}-${code}`;
}

// ---------- LocalStorage Demo Helpers ----------
function getDemoUsers() {
  try {
    return JSON.parse(localStorage.getItem(DEMO_USERS_KEY) || "{}");
  } catch {
    return {};
  }
}
function saveDemoUsers(users) {
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
}
function getDemoCerts() {
  try {
    return JSON.parse(localStorage.getItem(DEMO_CERTS_KEY) || "{}");
  } catch {
    return {};
  }
}
function saveDemoCerts(certs) {
  localStorage.setItem(DEMO_CERTS_KEY, JSON.stringify(certs));
}
function getDemoSessionUid() {
  return localStorage.getItem(DEMO_SESSION_KEY);
}
function setDemoSessionUid(uid) {
  if (uid) localStorage.setItem(DEMO_SESSION_KEY, uid);
  else localStorage.removeItem(DEMO_SESSION_KEY);
}

const demoListeners = new Set();
function notifyDemoListeners(userObj) {
  demoListeners.forEach((cb) => cb(userObj));
}

// ---------- Public API ----------

export async function registerUser({
  email,
  password,
  fullName,
  scoutUnit,
  province,
  scoutLevel,
}) {
  const cleanEmail = email.trim().toLowerCase();
  const profileData = {
    email: cleanEmail,
    fullName: fullName.trim(),
    scoutUnit: (scoutUnit || "").trim() || "ไม่ระบุกองลูกเสือ",
    province: (province || "").trim() || "ประเทศไทย",
    scoutLevel: scoutLevel || "ลูกเสือ/เนตรนารี",
    completedModules: [],
    quizPassed: false,
    quizScore: 0,
    quizTotal: 15,
    certificateId: null,
    createdAt: new Date().toISOString(),
  };

  if (await ensureFirebase()) {
    const {
      createUserWithEmailAndPassword,
      updateProfile,
      doc,
      setDoc,
    } = fbModules;
    const cred = await createUserWithEmailAndPassword(fbAuth, cleanEmail, password);
    await updateProfile(cred.user, { displayName: profileData.fullName });
    await setDoc(doc(fbDb, "users", cred.user.uid), {
      uid: cred.user.uid,
      ...profileData,
    });
    return { uid: cred.user.uid, email: cleanEmail, profile: profileData };
  }

  // Demo Mode
  const users = getDemoUsers();
  const existing = Object.values(users).find((u) => u.email === cleanEmail);
  if (existing) {
    throw new Error("อีเมลนี้ถูกลงทะเบียนไว้แล้ว (Demo Mode)");
  }
  const uid = "demo_" + Date.now();
  users[uid] = { uid, password, ...profileData };
  saveDemoUsers(users);
  setDemoSessionUid(uid);
  const userObj = { uid, email: cleanEmail, profile: users[uid] };
  notifyDemoListeners(userObj);
  return userObj;
}

export async function loginUser({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();

  if (await ensureFirebase()) {
    const { signInWithEmailAndPassword, doc, getDoc } = fbModules;
    const cred = await signInWithEmailAndPassword(fbAuth, cleanEmail, password);
    const snap = await getDoc(doc(fbDb, "users", cred.user.uid));
    const profile = snap.exists() ? snap.data() : null;
    return { uid: cred.user.uid, email: cred.user.email, profile };
  }

  // Demo Mode
  const users = getDemoUsers();
  const found = Object.values(users).find((u) => u.email === cleanEmail);
  if (!found || found.password !== password) {
    throw new Error("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
  }
  setDemoSessionUid(found.uid);
  const userObj = { uid: found.uid, email: found.email, profile: found };
  notifyDemoListeners(userObj);
  return userObj;
}

export async function logoutUser() {
  if (await ensureFirebase()) {
    const { signOut } = fbModules;
    await signOut(fbAuth);
    return;
  }
  setDemoSessionUid(null);
  notifyDemoListeners(null);
}

export function onAuthChanged(callback) {
  let unsub = () => {};
  let cancelled = false;

  ensureFirebase().then((isFb) => {
    if (cancelled) return;
    if (isFb) {
      const { onAuthStateChanged, doc, getDoc } = fbModules;
      unsub = onAuthStateChanged(fbAuth, async (user) => {
        if (!user) {
          callback(null);
          return;
        }
        const snap = await getDoc(doc(fbDb, "users", user.uid));
        const profile = snap.exists()
          ? snap.data()
          : {
              uid: user.uid,
              email: user.email,
              fullName: user.displayName || user.email,
              scoutUnit: "ไม่ระบุกองลูกเสือ",
              province: "ประเทศไทย",
              scoutLevel: "ลูกเสือ/เนตรนารี",
              completedModules: [],
              quizPassed: false,
              quizScore: 0,
              quizTotal: 15,
              certificateId: null,
            };
        callback({ uid: user.uid, email: user.email, profile });
      });
    } else {
      demoListeners.add(callback);
      const uid = getDemoSessionUid();
      if (uid) {
        const users = getDemoUsers();
        const found = users[uid];
        if (found) {
          callback({ uid: found.uid, email: found.email, profile: found });
        } else {
          setDemoSessionUid(null);
          callback(null);
        }
      } else {
        callback(null);
      }
      unsub = () => demoListeners.delete(callback);
    }
  });

  return () => {
    cancelled = true;
    unsub();
  };
}

export async function getUserProfile(uid) {
  if (await ensureFirebase()) {
    const { doc, getDoc } = fbModules;
    const snap = await getDoc(doc(fbDb, "users", uid));
    return snap.exists() ? snap.data() : null;
  }
  const users = getDemoUsers();
  return users[uid] || null;
}

export async function markModuleCompleted(uid, moduleId) {
  if (await ensureFirebase()) {
    const { doc, getDoc, updateDoc, arrayUnion } = fbModules;
    const ref = doc(fbDb, "users", uid);
    await updateDoc(ref, {
      completedModules: arrayUnion(moduleId),
    });
    const snap = await getDoc(ref);
    return snap.data();
  }

  const users = getDemoUsers();
  const user = users[uid];
  if (!user) throw new Error("ไม่พบข้อมูลผู้ใช้");
  if (!user.completedModules.includes(moduleId)) {
    user.completedModules.push(moduleId);
  }
  users[uid] = user;
  saveDemoUsers(users);
  notifyDemoListeners({ uid: user.uid, email: user.email, profile: user });
  return user;
}

export async function submitQuizResult(uid, { score, total, passed }) {
  const profile = await getUserProfile(uid);
  if (!profile) throw new Error("ไม่พบข้อมูลผู้ใช้");

  let certId = profile.certificateId;
  const nowIso = new Date().toISOString();

  if (passed && !certId) {
    certId = generateCertId();
    const certRecord = {
      certificateId: certId,
      uid,
      fullName: profile.fullName,
      scoutUnit: profile.scoutUnit,
      province: profile.province,
      scoutLevel: profile.scoutLevel,
      courseTitle: "Scouts Go Solar (Earth Tribe - WOSM)",
      score,
      total,
      issuedAt: nowIso,
      status: "valid",
    };

    if (await ensureFirebase()) {
      const { doc, setDoc } = fbModules;
      await setDoc(doc(fbDb, "certificates", certId), certRecord);
    } else {
      const certs = getDemoCerts();
      certs[certId] = certRecord;
      saveDemoCerts(certs);
    }
  }

  const bestScore = Math.max(profile.quizScore || 0, score);
  const isNowPassed = Boolean(profile.quizPassed || passed);

  if (await ensureFirebase()) {
    const { doc, updateDoc, getDoc } = fbModules;
    const ref = doc(fbDb, "users", uid);
    await updateDoc(ref, {
      quizScore: bestScore,
      quizTotal: total,
      quizPassed: isNowPassed,
      certificateId: certId || null,
      lastQuizAt: nowIso,
    });
    const snap = await getDoc(ref);
    return { profile: snap.data(), certificateId: certId };
  }

  const users = getDemoUsers();
  users[uid] = {
    ...profile,
    quizScore: bestScore,
    quizTotal: total,
    quizPassed: isNowPassed,
    certificateId: certId || null,
    lastQuizAt: nowIso,
  };
  saveDemoUsers(users);
  notifyDemoListeners({ uid, email: profile.email, profile: users[uid] });
  return { profile: users[uid], certificateId: certId };
}

export async function getCertificateById(certId) {
  const cleanId = (certId || "").trim().toUpperCase();
  if (!cleanId) return null;

  if (await ensureFirebase()) {
    const { doc, getDoc } = fbModules;
    const snap = await getDoc(doc(fbDb, "certificates", cleanId));
    return snap.exists() ? snap.data() : null;
  }

  const certs = getDemoCerts();
  return certs[cleanId] || null;
}

// ---------- Monthly Journals (WOSM / Solafrica Newsletters) ----------
const DEFAULT_JOURNALS = [
  {
    id: "wosm-newsletter-2026-1st",
    issueLabel: "ฉบับ First Edition 2026",
    issueLabelEn: "First Edition 2026",
    month: "2026-11",
    title: "Scouts Go Solar Newsletter — First Edition 2026 (WOSM Official)",
    summary:
      "วารสารอย่างเป็นทางการขององค์การลูกเสือโลก (WOSM) รวบรวมความสำเร็จของทูตเยาวชน Scouts Go Solar Ambassadors โครงการพลังงานสะอาดในประเทศต่าง ๆ และแนวทาง Earth Tribe ล่าสุด",
    summaryEn:
      "Official WOSM newsletter highlighting achievements of Scouts Go Solar Ambassadors, national clean energy projects, and the latest Earth Tribe updates.",
    content:
      "วารสารฉบับ First Edition 2026 จาก WOSM Learning Zone นำเสนอเรื่องราวการขับเคลื่อนพลังงานแสงอาทิตย์โดยลูกเสือทั่วโลก กิจกรรมอบรมผู้นำเยาวชน และความร่วมมือกับ Solafrica ในการขยายผลโครงการ Earth Tribe",
    contentEn:
      "The First Edition 2026 newsletter from WOSM Learning Zone showcases youth-led solar energy initiatives worldwide, leader trainings, and Solafrica's collaboration under the Earth Tribe.",
    referenceUrl: "assets/newsletters/Scouts-Go-Solar-Newsletter-2026-First-Edition.pdf",
    authorName: "WOSM Learning Zone",
    createdAt: "2026-11-01T09:00:00.000Z",
  },
  {
    id: "wosm-newsletter-aug25-jan26",
    issueLabel: "ฉบับ ส.ค. 2025 – ม.ค. 2026",
    issueLabelEn: "Aug 2025 – Jan 2026",
    month: "2026-01",
    title: "Scouts Go Solar Newsletter — August 2025 to January 2026",
    summary:
      "สรุปกิจกรรมและโครงการ Scouts Go Solar ทั่วโลกในช่วงปลายปี 2025 ถึงต้นปี 2026 พร้อมตัวอย่างค่ายลูกเสือพลังงานแสงอาทิตย์และกิจกรรมชุมชน",
    summaryEn:
      "Global roundup of Scouts Go Solar projects from late 2025 to early 2026, featuring solar Scout camps and community action stories.",
    content:
      "ติดตามรายงานความก้าวหน้าขององค์การลูกเสือแห่งชาติ (NSOs) ในภูมิภาคต่าง ๆ ที่นำคู่มือ Scouts Go Solar ไปจัดค่าย Solar Workshop, การทำ Solar Cooker และโครงงานรักษ์โลก",
    contentEn:
      "Progress reports from National Scout Organizations (NSOs) across regions organizing Solar Workshops, Solar Cooker sessions, and climate action projects.",
    referenceUrl: "assets/newsletters/Scouts-Go-Solar-Newsletter-Aug2025-Jan2026.pdf",
    authorName: "WOSM Learning Zone",
    createdAt: "2026-03-01T09:00:00.000Z",
  },
  {
    id: "wosm-newsletter-jan-aug25",
    issueLabel: "ฉบับ ม.ค. – ส.ค. 2025",
    issueLabelEn: "Jan – Aug 2025",
    month: "2025-08",
    title: "Scouts Go Solar Newsletter — January to August 2025",
    summary:
      "วารสาร Scouts Go Solar ช่วงเดือนมกราคม – สิงหาคม 2025 รวบรวมเรื่องราวความประทับใจ กิจกรรม Solar Lunch, SODIS และโครงการเยาวชนด้านพลังงานสะอาด",
    summaryEn:
      "Scouts Go Solar Newsletter for Jan–Aug 2025 featuring inspiring stories, Solar Lunch, SODIS, and youth clean energy projects.",
    content:
      "ฉบับรวบรวมผลงานเด่นของลูกเสือและผู้กำกับในช่วงครึ่งปีแรกของปี 2025 รวมถึงแนวทางการเชื่อมโยงกิจกรรมเข้ากับเป้าหมายการพัฒนาที่ยั่งยืน SDG 7 และ SDG 13",
    contentEn:
      "Highlights from Scouts and leaders during the first half of 2025, connecting hands-on solar activities to SDG 7 (Clean Energy) and SDG 13 (Climate Action).",
    referenceUrl: "assets/newsletters/Scouts-Go-Solar-Newsletter-Jan-Aug2025.pdf",
    authorName: "WOSM Learning Zone",
    createdAt: "2025-09-01T09:00:00.000Z",
  },
  {
    id: "wosm-newsletter-jan-aug24",
    issueLabel: "ฉบับ ม.ค. – ส.ค. 2024",
    issueLabelEn: "Jan – Aug 2024",
    month: "2024-08",
    title: "Scouts Go Solar Newsletter — January to August 2024",
    summary:
      "วารสาร Scouts Go Solar ย้อนหลังปี 2024 (มกราคม – สิงหาคม 2024) สรุปกิจกรรมทูตเยาวชนและค่ายพลังงานแสงอาทิตย์ในองค์การลูกเสือทั่วโลก",
    summaryEn:
      "2024 archive edition (Jan–Aug 2024) summarizing Solar Ambassador trainings and solar Scout camps worldwide.",
    content:
      "รายงานผลการจัดอบรม Scouts Go Solar Ambassadors และกิจกรรมส่งเสริมพลังงานสะอาดในค่ายลูกเสือระดับชาติและนานาชาติตลอดช่วงปี 2024",
    contentEn:
      "Reports from Scouts Go Solar Ambassador trainings and clean energy activities at national and international Scout camps throughout 2024.",
    referenceUrl: "assets/newsletters/Scouts-Go-Solar-Newsletter-Jan-Aug2024.pdf",
    authorName: "WOSM Learning Zone",
    createdAt: "2024-09-01T09:00:00.000Z",
  },
  {
    id: "sgs-report-thailand-may2024",
    issueLabel: "รายงานพิเศษ (พ.ค. 2024 • ประเทศไทย)",
    issueLabelEn: "Special Report (May 2024 • Thailand)",
    month: "2024-05",
    title: "Report: Scouts Go Solar Regional Training in Thailand (May 2024)",
    summary:
      "รายงานผลการฝึกอบรมระดับภูมิภาคเอเชีย-แปซิฟิก ณ ค่ายลูกเสือวชิราวุธ จ.ชลบุรี ประเทศไทย (1–5 พฤษภาคม 2024) ร่วมกับ Solafrica, WOSM และคณะลูกเสือแห่งชาติ",
    summaryEn:
      "Official report on the Asia-Pacific Regional Training at Vajiravudh Scout Camp, Chon Buri, Thailand (1–5 May 2024), organized by Solafrica, WOSM, and National Scout Organisation of Thailand.",
    content:
      "รวมสรุปบทเรียนการอบรมออนไลน์และภาคสนาม ณ ค่ายลูกเสือวชิราวุธ จ.ชลบุรี โดยมีผู้เข้าร่วม 23 คนจาก 11 ประเทศ พร้อมทีมวิทยากรจาก Solafrica, WOSM และ Solar Ambassadors (รวมถึง อ.ชาญศักดิ์ สงวนเกียรติสุข จากประเทศไทย) ครอบคลุมการสร้างเตาอบ Copenhagen Cooker, Solar Suitcase, Solar Record Player, Solar Beep, Solar Mario และ Solar Roadshow",
    contentEn:
      "Comprehensive summary of the online and on-site training in Chon Buri with 23 participants from 11 countries, covering Copenhagen Cooker, Solar Suitcase, Solar Record Player, Solar Beep, Solar Mario, and Solar Roadshow.",
    referenceUrl: "assets/newsletters/Report-Scouts-Go-Solar-Regional-Training-Thailand-May2024.pdf",
    authorName: "Solafrica x WOSM",
    createdAt: "2024-05-30T09:00:00.000Z",
  },
];

function getDemoJournals() {
  try {
    const raw = localStorage.getItem(DEMO_JOURNALS_KEY);
    if (!raw) {
      localStorage.setItem(DEMO_JOURNALS_KEY, JSON.stringify(DEFAULT_JOURNALS));
      return [...DEFAULT_JOURNALS];
    }
    return JSON.parse(raw);
  } catch {
    return [...DEFAULT_JOURNALS];
  }
}

export async function getJournals() {
  if (await ensureFirebase()) {
    try {
      const { collection, getDocs, query, orderBy } = fbModules;
      const q = query(collection(fbDb, "journals"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      return list.length ? list : [...DEFAULT_JOURNALS];
    } catch (err) {
      console.warn("Firestore journals fallback:", err);
      return [...DEFAULT_JOURNALS];
    }
  }
  return getDemoJournals().sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function createJournal({ uid, authorName, issueLabel, month, title, summary, content, referenceUrl }) {
  const record = {
    uid,
    authorName: authorName || "ผู้กำกับลูกเสือ",
    issueLabel: issueLabel.trim(),
    month: month || new Date().toISOString().slice(0, 7),
    title: title.trim(),
    summary: summary.trim(),
    content: content.trim(),
    referenceUrl: (referenceUrl || "").trim(),
    createdAt: new Date().toISOString(),
  };

  if (await ensureFirebase()) {
    const { collection, addDoc } = fbModules;
    const docRef = await addDoc(collection(fbDb, "journals"), record);
    return { id: docRef.id, ...record };
  }

  const list = getDemoJournals();
  const item = { id: "journal_" + Date.now(), ...record };
  list.unshift(item);
  localStorage.setItem(DEMO_JOURNALS_KEY, JSON.stringify(list));
  return item;
}

// ---------- Scout Activity Posts (User Uploads) ----------
const DEFAULT_ACTIVITIES = [
  {
    id: "act-sample-1",
    uid: "system",
    authorName: "กองลูกเสือตัวอย่าง (WOSM)",
    authorNameEn: "Sample Scout Troop (WOSM)",
    scoutUnit: "กองลูกเสือสามัญ โรงเรียนสาธิตพลังงานสะอาด",
    scoutUnitEn: "Clean Energy Demonstration Scout Troop",
    province: "กรุงเทพมหานคร",
    provinceEn: "Bangkok, Thailand",
    moduleId: "module-3",
    moduleLabel: "บทที่ 3: Uses of Solar Energy",
    moduleLabelEn: "Module 3: Uses of Solar Energy",
    title: "ทดลองสร้างเตาอบพลังงานแสงอาทิตย์และอบไข่กลางแจ้ง",
    titleEn: "Building a Solar Box Cooker & Outdoor Solar Cooking",
    description:
      "ลูกเสือหมู่เสือดำร่วมกันประดิษฐ์ Solar Box Cooker จากกล่องกระดาษแข็งและแผ่นฟอยล์ สามารถทำความร้อนจนต้มไข่และอุ่นอาหารกลางวันได้สำเร็จโดยไม่ใช้แก๊สหรือฟืน",
    descriptionEn:
      "Scouts built a Solar Box Cooker from cardboard and aluminum foil, successfully cooking eggs and warming lunch outdoors without gas or firewood.",
    activityDate: "2026-12-03",
    imageUrl: "assets/sgs-badge.png",
    status: "approved",
    createdAt: "2026-12-03T14:00:00.000Z",
  },
];

function getDemoActivities() {
  try {
    const raw = localStorage.getItem(DEMO_ACTIVITIES_KEY);
    if (!raw) {
      localStorage.setItem(DEMO_ACTIVITIES_KEY, JSON.stringify(DEFAULT_ACTIVITIES));
      return [...DEFAULT_ACTIVITIES];
    }
    return JSON.parse(raw);
  } catch {
    return [...DEFAULT_ACTIVITIES];
  }
}

export async function getActivityPosts() {
  if (await ensureFirebase()) {
    try {
      const { collection, getDocs, query, orderBy } = fbModules;
      const q = query(collection(fbDb, "activity_posts"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      return list.length ? list : [...DEFAULT_ACTIVITIES];
    } catch (err) {
      console.warn("Firestore activities fallback:", err);
      return [...DEFAULT_ACTIVITIES];
    }
  }
  return getDemoActivities().sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function createActivityPost({
  uid,
  authorName,
  scoutUnit,
  province,
  moduleId,
  moduleLabel,
  title,
  description,
  activityDate,
  imageUrl,
  isAdmin = false,
}) {
  const record = {
    uid,
    authorName: authorName || "ลูกเสือ",
    scoutUnit: scoutUnit || "ไม่ระบุกองลูกเสือ",
    province: province || "ประเทศไทย",
    moduleId,
    moduleLabel,
    title: title.trim(),
    description: description.trim(),
    activityDate: activityDate || new Date().toISOString().slice(0, 10),
    imageUrl: imageUrl || "",
    status: isAdmin ? "approved" : "pending",
    createdAt: new Date().toISOString(),
  };

  if (await ensureFirebase()) {
    const { collection, addDoc } = fbModules;
    const docRef = await addDoc(collection(fbDb, "activity_posts"), record);
    return { id: docRef.id, ...record };
  }

  const list = getDemoActivities();
  const item = { id: "act_" + Date.now(), ...record };
  list.unshift(item);
  localStorage.setItem(DEMO_ACTIVITIES_KEY, JSON.stringify(list));
  return item;
}

export async function approveActivityPost(postId) {
  if (await ensureFirebase()) {
    const { doc, updateDoc } = fbModules;
    await updateDoc(doc(fbDb, "activity_posts", postId), { status: "approved" });
    return;
  }
  const list = getDemoActivities();
  const idx = list.findIndex((a) => a.id === postId);
  if (idx !== -1) {
    list[idx].status = "approved";
    localStorage.setItem(DEMO_ACTIVITIES_KEY, JSON.stringify(list));
  }
}

export async function deleteActivityPost(postId) {
  if (await ensureFirebase()) {
    const { doc, deleteDoc } = fbModules;
    await deleteDoc(doc(fbDb, "activity_posts", postId));
    return;
  }
  const list = getDemoActivities().filter((a) => a.id !== postId);
  localStorage.setItem(DEMO_ACTIVITIES_KEY, JSON.stringify(list));
}
