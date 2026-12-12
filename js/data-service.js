import { firebaseConfig, isFirebaseConfigured, ADMIN_EMAILS } from "./firebase-config.js";

const DEMO_USERS_KEY = "sgs_demo_users";
const DEMO_SESSION_KEY = "sgs_demo_session";
const DEMO_CERTS_KEY = "sgs_demo_certs";
const DEMO_JOURNALS_KEY = "sgs_demo_journals_v6";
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
  titleTh,
  fullNameTh,
  fullNameEn,
  fullName,
  scoutUnit,
  scoutUnitEn,
  province,
  provinceEn,
  scoutLevel,
  phone,
  lineId,
}) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanTitleTh = (titleTh || "").trim();
  const cleanNameTh = (fullNameTh || fullName || "").trim();
  const cleanNameEn = (fullNameEn || "").trim();
  const combinedFullName = [cleanTitleTh, cleanNameTh].filter(Boolean).join(" ").trim();
  const profileData = {
    email: cleanEmail,
    titleTh: cleanTitleTh,
    fullNameTh: cleanNameTh,
    fullNameEn: cleanNameEn,
    fullName: combinedFullName,
    scoutUnit: (scoutUnit || "").trim() || "ไม่ระบุกองลูกเสือ",
    scoutUnitEn: (scoutUnitEn || "").trim(),
    province: (province || "").trim() || "ประเทศไทย",
    provinceEn: (provinceEn || "").trim(),
    scoutLevel: scoutLevel || "ลูกเสือ/เนตรนารี",
    phone: (phone || "").trim(),
    lineId: (lineId || "").trim(),
    completedModules: [],
    quizPassed: false,
    quizScore: 0,
    quizTotal: 100,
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

export async function resetUserPassword(email) {
  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("กรุณากรอกอีเมลให้ถูกต้อง");
  }
  if (await ensureFirebase()) {
    const { sendPasswordResetEmail } = fbModules;
    await sendPasswordResetEmail(fbAuth, cleanEmail);
    return;
  }
  const users = getDemoUsers();
  const found = Object.values(users).find((u) => u.email === cleanEmail);
  if (!found) {
    throw new Error("ไม่พบบัญชีอีเมลนี้ในระบบ (Demo Mode)");
  }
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

export async function updateUserProfile(uid, { titleTh, fullNameTh, fullNameEn, fullName, scoutLevel, scoutUnit, scoutUnitEn, province, provinceEn, phone, lineId }) {
  const cleanTitleTh = (titleTh || "").trim();
  const cleanNameTh = (fullNameTh || fullName || "").trim();
  const cleanNameEn = (fullNameEn || "").trim();
  const combinedFullName = [cleanTitleTh, cleanNameTh].filter(Boolean).join(" ").trim();
  const patch = {
    titleTh: cleanTitleTh,
    fullNameTh: cleanNameTh,
    fullNameEn: cleanNameEn,
    fullName: combinedFullName,
    scoutLevel: (scoutLevel || "").trim(),
    scoutUnit: (scoutUnit || "").trim(),
    scoutUnitEn: (scoutUnitEn || "").trim(),
    province: (province || "").trim(),
    provinceEn: (provinceEn || "").trim(),
    phone: (phone || "").trim(),
    lineId: (lineId || "").trim(),
    updatedAt: new Date().toISOString(),
  };

  if (await ensureFirebase()) {
    const { doc, updateDoc, getDoc, collection, query, where, getDocs } = fbModules;
    const ref = doc(fbDb, "users", uid);
    await updateDoc(ref, patch);
    const snap = await getDoc(ref);
    const updatedData = snap.data();
    // Sync updated name/unit/province onto user's activity posts (Admin: all own posts; User: pending posts)
    try {
      const pq = query(collection(fbDb, "activity_posts"), where("uid", "==", uid));
      const pSnap = await getDocs(pq);
      const isAdm = isAdminUser({ uid, email: fbAuth?.currentUser?.email, profile: updatedData });
      const postPatch = {
        authorName: patch.fullName,
        authorNameEn: patch.fullNameEn,
        scoutUnit: patch.scoutUnit,
        scoutUnitEn: patch.scoutUnitEn,
        province: patch.province,
        provinceEn: patch.provinceEn,
      };
      await Promise.all(
        pSnap.docs
          .filter((d) => isAdm || d.data().status === "pending")
          .map((d) => updateDoc(d.ref, postPatch).catch(() => {}))
      );
    } catch {}
    return updatedData;
  }

  const users = getDemoUsers();
  const user = users[uid];
  if (!user) throw new Error("ไม่พบข้อมูลผู้ใช้");
  users[uid] = { ...user, ...patch };
  saveDemoUsers(users);
  notifyDemoListeners({ uid: user.uid, email: user.email, profile: users[uid] });
  return users[uid];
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

export async function getUserActivityStatus(uid) {
  if (!uid) return { approved: 0, pending: 0 };
  if (await ensureFirebase()) {
    try {
      const { collection, getDocs, query, where } = fbModules;
      const q = query(collection(fbDb, "activity_posts"), where("uid", "==", uid));
      const snap = await getDocs(q);
      let approved = 0;
      let pending = 0;
      snap.docs.forEach((d) => {
        const st = d.data().status || "approved";
        if (st === "approved") approved++;
        else if (st === "pending") pending++;
      });
      return { approved, pending };
    } catch (err) {
      console.warn("getUserActivityStatus fallback:", err);
      return { approved: 0, pending: 0 };
    }
  }
  const posts = getDemoActivities().filter((a) => a.uid === uid);
  return {
    approved: posts.filter((a) => (a.status || "approved") === "approved").length,
    pending: posts.filter((a) => a.status === "pending").length,
  };
}

async function issueCertificateRecord(uid, profile, score, total) {
  const certId = generateCertId();
  const nowIso = new Date().toISOString();
  const certRecord = {
    certificateId: certId,
    uid,
    email: (profile.email || "").trim().toLowerCase(),
    titleTh: profile.titleTh || "",
    fullNameTh: profile.fullNameTh || profile.fullName,
    fullNameEn: profile.fullNameEn || "",
    fullName: profile.fullName,
    scoutUnit: profile.scoutUnit,
    scoutUnitEn: profile.scoutUnitEn || "",
    province: profile.province,
    provinceEn: profile.provinceEn || "",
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
  return certId;
}

export async function claimCertificate(uid) {
  const profile = await getUserProfile(uid);
  if (!profile) throw new Error("ไม่พบข้อมูลผู้ใช้");
  if (profile.certificateId) return { ok: true, certificateId: profile.certificateId, profile };

  const completedCount = (profile.completedModules || []).length;
  const quizPassed = Boolean(profile.quizPassed);
  const { approved } = await getUserActivityStatus(uid);

  if (completedCount < 4 || !quizPassed || approved < 2) {
    return {
      ok: false,
      completedCount,
      quizPassed,
      approvedActivities: approved,
    };
  }

  const certId = await issueCertificateRecord(uid, profile, profile.quizScore || 80, profile.quizTotal || 100);

  if (await ensureFirebase()) {
    const { doc, updateDoc, getDoc } = fbModules;
    const ref = doc(fbDb, "users", uid);
    await updateDoc(ref, { certificateId: certId });
    const snap = await getDoc(ref);
    return { ok: true, certificateId: certId, profile: snap.data() };
  }

  const users = getDemoUsers();
  users[uid] = { ...profile, certificateId: certId };
  saveDemoUsers(users);
  notifyDemoListeners({ uid, email: profile.email, profile: users[uid] });
  return { ok: true, certificateId: certId, profile: users[uid] };
}

export async function submitQuizResult(uid, { score, total, passed }) {
  const profile = await getUserProfile(uid);
  if (!profile) throw new Error("ไม่พบข้อมูลผู้ใช้");

  let certId = profile.certificateId || null;
  const nowIso = new Date().toISOString();
  const bestScore = Math.max(profile.quizScore || 0, score);
  const isNowPassed = Boolean(profile.quizPassed || passed);
  const completedCount = (profile.completedModules || []).length;
  const { approved, pending } = await getUserActivityStatus(uid);

  if (isNowPassed && completedCount >= 4 && approved >= 2 && !certId) {
    certId = await issueCertificateRecord(uid, profile, bestScore, total);
  }

  if (await ensureFirebase()) {
    const { doc, updateDoc, getDoc } = fbModules;
    const ref = doc(fbDb, "users", uid);
    await updateDoc(ref, {
      quizScore: bestScore,
      quizTotal: total,
      quizPassed: isNowPassed,
      certificateId: certId,
      lastQuizAt: nowIso,
    });
    const snap = await getDoc(ref);
    return {
      profile: snap.data(),
      certificateId: certId,
      completedCount,
      approvedActivities: approved,
      pendingActivities: pending,
    };
  }

  const users = getDemoUsers();
  users[uid] = {
    ...profile,
    quizScore: bestScore,
    quizTotal: total,
    quizPassed: isNowPassed,
    certificateId: certId,
    lastQuizAt: nowIso,
  };
  saveDemoUsers(users);
  notifyDemoListeners({ uid, email: profile.email, profile: users[uid] });
  return {
    profile: users[uid],
    certificateId: certId,
    completedCount,
    approvedActivities: approved,
    pendingActivities: pending,
  };
}

function getCertIdCandidates(rawInput) {
  let clean = (rawInput || "").trim();
  if (!clean) return [];
  if (clean.includes("id=")) {
    try {
      const u = new URL(clean, "https://sgs.sgcthailand.com");
      clean = u.searchParams.get("id") || clean;
    } catch {}
  }
  clean = clean.replace(/\s+/g, "").toUpperCase();
  if (/^SGS\d{4}[A-Z0-9]{6}$/.test(clean)) {
    return [`SGS-${clean.slice(3, 7)}-${clean.slice(7)}`];
  }
  if (/^[A-Z0-9]{6}$/.test(clean)) {
    const yr = new Date().getFullYear();
    return [`SGS-${yr}-${clean}`, `SGS-${yr - 1}-${clean}`];
  }
  return [clean];
}

export async function getCertificateById(certIdOrEmail) {
  const raw = (certIdOrEmail || "").trim();
  if (!raw) return null;

  // Allow lookup by exact Email address
  if (raw.includes("@") && !raw.includes("://")) {
    const cleanEmail = raw.toLowerCase();
    if (await ensureFirebase()) {
      const { collection, query, where, getDocs, doc, getDoc, updateDoc } = fbModules;
      const q = query(collection(fbDb, "certificates"), where("email", "==", cleanEmail));
      const snap = await getDocs(q);
      if (!snap.empty) return snap.docs[0].data();
      if (fbAuth?.currentUser?.email?.toLowerCase() === cleanEmail) {
        const uSnap = await getDoc(doc(fbDb, "users", fbAuth.currentUser.uid));
        const cid = uSnap.exists() ? uSnap.data().certificateId : null;
        if (cid) {
          const cRef = doc(fbDb, "certificates", cid);
          const cSnap = await getDoc(cRef);
          if (cSnap.exists()) {
            const cData = cSnap.data();
            if (!cData.email) {
              updateDoc(cRef, { email: cleanEmail }).catch(() => {});
            }
            return { ...cData, email: cleanEmail };
          }
        }
      }
      return null;
    }
    const certs = Object.values(getDemoCerts());
    const found = certs.find((c) => (c.email || "").toLowerCase() === cleanEmail);
    if (found) return found;
    const users = Object.values(getDemoUsers());
    const u = users.find((x) => (x.email || "").toLowerCase() === cleanEmail && x.certificateId);
    return u ? getDemoCerts()[u.certificateId] || null : null;
  }

  const candidates = getCertIdCandidates(raw);
  if (!candidates.length) return null;

  if (await ensureFirebase()) {
    const { doc, getDoc, updateDoc } = fbModules;
    for (const candidate of candidates) {
      const ref = doc(fbDb, "certificates", candidate);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        if (!data.email && fbAuth?.currentUser?.uid === data.uid && fbAuth.currentUser.email) {
          updateDoc(ref, { email: fbAuth.currentUser.email.toLowerCase() }).catch(() => {});
        }
        return data;
      }
    }
    return null;
  }

  const certs = getDemoCerts();
  for (const candidate of candidates) {
    if (certs[candidate]) return certs[candidate];
  }
  return null;
}

// ---------- Newsletters (WOSM / Solafrica Official Newsletters) ----------
const DEFAULT_JOURNALS = [
  {
    id: "sgs-newsletter-2025-sep-dec",
    issueLabel: "ฉบับ ก.ย. – ธ.ค. 2025",
    issueLabelEn: "Sep – Dec 2025",
    month: "2025-12",
    title: "Scouts Go Solar Newsletter — September to December 2025",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนกันยายน – ธันวาคม 2025 สรุปกิจกรรมพลังงานแสงอาทิตย์และโครงการสิ่งแวดล้อมของลูกเสือทั่วโลกช่วงปลายปี 2025",
    summaryEn:
      "Scouts Go Solar Newsletter (Sep–Dec 2025) highlighting global Scout solar energy activities and sustainability projects in late 2025.",
    content:
      "รวมเรื่องราวการขับเคลื่อนพลังงานสะอาด โครงการค่ายลูกเสือพลังงานแสงอาทิตย์ และการดำเนินงานภายใต้กรอบ Earth Tribe จากองค์การลูกเสือแห่งชาติทั่วโลก",
    contentEn:
      "Stories of youth-led clean energy action, solar Scout camps, and Earth Tribe initiatives from National Scout Organizations worldwide.",
    referenceUrl: "assets/newsletters/2025_SgS Newsletter September-December.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2025-12-15T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2025-jan-aug",
    issueLabel: "ฉบับ ม.ค. – ส.ค. 2025",
    issueLabelEn: "Jan – Aug 2025",
    month: "2025-08",
    title: "Scouts Go Solar Newsletter — January to August 2025",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนมกราคม – สิงหาคม 2025 รวบรวมเรื่องราวความประทับใจ กิจกรรม Solar Lunch, SODIS และโครงการเยาวชนด้านพลังงานสะอาด",
    summaryEn:
      "Scouts Go Solar Newsletter (Jan–Aug 2025) featuring inspiring stories, Solar Lunch, SODIS, and youth clean energy projects.",
    content:
      "ฉบับรวบรวมผลงานเด่นของลูกเสือและผู้กำกับในช่วงครึ่งปีแรกของปี 2025 รวมถึงแนวทางการเชื่อมโยงกิจกรรมเข้ากับเป้าหมายการพัฒนาที่ยั่งยืน SDG 7 และ SDG 13",
    contentEn:
      "Highlights from Scouts and leaders during Jan–Aug 2025, connecting hands-on solar activities to SDG 7 (Clean Energy) and SDG 13 (Climate Action).",
    referenceUrl: "assets/newsletters/2025_SgS Newsletter January-August.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2025-08-31T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2024-sep-dec",
    issueLabel: "ฉบับ ก.ย. – ธ.ค. 2024",
    issueLabelEn: "Sep – Dec 2024",
    month: "2024-12",
    title: "Scouts Go Solar Newsletter — September to December 2024",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงปลายปี 2024 (กันยายน – ธันวาคม 2024) รายงานกิจกรรมค่ายพลังงานแสงอาทิตย์และการขยายผลทูตเยาวชนทั่วโลก",
    summaryEn:
      "Scouts Go Solar Newsletter (Sep–Dec 2024) reporting solar camp activities and Solar Ambassador outreach worldwide.",
    content:
      "ติดตามความคืบหน้าโครงการ Scouts Go Solar ในภูมิภาคต่าง ๆ ช่วงปลายปี 2024 พร้อมตัวอย่างกิจกรรมภาคสนามและเวิร์กช็อปพลังงานสะอาด",
    contentEn:
      "Regional updates from late 2024 featuring field workshops, solar cooking demonstrations, and clean energy education.",
    referenceUrl: "assets/newsletters/2024_SgS Newsletter September-December.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2024-12-15T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2024-jan-aug",
    issueLabel: "ฉบับ ม.ค. – ส.ค. 2024",
    issueLabelEn: "Jan – Aug 2024",
    month: "2024-08",
    title: "Scouts Go Solar Newsletter — January to August 2024",
    summary:
      "จดหมายข่าว Scouts Go Solar ปี 2024 (มกราคม – สิงหาคม 2024) สรุปกิจกรรมทูตเยาวชนและค่ายพลังงานแสงอาทิตย์ในองค์การลูกเสือทั่วโลก",
    summaryEn:
      "2024 edition (Jan–Aug 2024) summarizing Solar Ambassador trainings and solar Scout camps worldwide.",
    content:
      "รายงานผลการจัดอบรม Scouts Go Solar Ambassadors และกิจกรรมส่งเสริมพลังงานสะอาดในค่ายลูกเสือระดับชาติและนานาชาติตลอดช่วงปี 2024",
    contentEn:
      "Reports from Scouts Go Solar Ambassador trainings and clean energy activities at national and international Scout camps throughout 2024.",
    referenceUrl: "assets/newsletters/2024_SgS Newsletter January-August.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2024-08-31T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2023-jan-dec",
    issueLabel: "ฉบับ ม.ค. – ธ.ค. 2023",
    issueLabelEn: "Jan – Dec 2023",
    month: "2023-12",
    title: "Scouts Go Solar Newsletter — January to December 2023",
    summary:
      "จดหมายข่าวสรุปภาพรวมตลอดปี 2023 (มกราคม – ธันวาคม 2023) รวมผลงานกิจกรรม Scouts Go Solar ในระดับนานาชาติ",
    summaryEn:
      "Full-year 2023 edition (Jan–Dec 2023) compiling international Scouts Go Solar milestones and stories.",
    content:
      "สรุปความสำเร็จตลอดปี 2023 ของเครือข่าย Scouts Go Solar ทั้งการจัดอบรม การเผยแพร่คู่มือ และกิจกรรมลูกเสือรักษ์พลังงาน",
    contentEn:
      "Annual recap of Scouts Go Solar trainings, handbook outreach, and youth climate action throughout 2023.",
    referenceUrl: "assets/newsletters/2023_SgS Newsletter January-December.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2023-12-15T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2023-jan-aug",
    issueLabel: "ฉบับ ม.ค. – ส.ค. 2023",
    issueLabelEn: "Jan – Aug 2023",
    month: "2023-08",
    title: "Scouts Go Solar Newsletter — January to August 2023",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนมกราคม – สิงหาคม 2023 นำเสนอเรื่องราวการเรียนรู้พลังงานแสงอาทิตย์ในกองลูกเสือ",
    summaryEn:
      "Scouts Go Solar Newsletter (Jan–Aug 2023) showcasing solar learning activities in Scout troops.",
    content:
      "รวบรวมข่าวสารและกิจกรรมทดลองพลังงานแสงอาทิตย์จากองค์การลูกเสือในหลายประเทศช่วงครึ่งปีแรกของปี 2023",
    contentEn:
      "News and hands-on solar experiments from Scout organizations across multiple countries in the first eight months of 2023.",
    referenceUrl: "assets/newsletters/2023_SGS Newsletter January-August.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2023-08-31T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2022-jan-dec",
    issueLabel: "ฉบับ ม.ค. – ธ.ค. 2022",
    issueLabelEn: "Jan – Dec 2022",
    month: "2022-12",
    title: "Scouts Go Solar Newsletter — January to December 2022",
    summary:
      "จดหมายข่าวสรุปตลอดปี 2022 (มกราคม – ธันวาคม 2022) ของโครงการ Scouts Go Solar",
    summaryEn:
      "Full-year 2022 Scouts Go Solar Newsletter (Jan–Dec 2022).",
    content:
      "บันทึกกิจกรรมพลังงานแสงอาทิตย์ การอบรมผู้นำ และความก้าวหน้าของโครงการ Scouts Go Solar ตลอดปี 2022",
    contentEn:
      "Highlights of solar workshops, leader trainings, and Scouts Go Solar progress throughout 2022.",
    referenceUrl: "assets/newsletters/2022_SgS Newsletter January-December.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2022-12-15T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2022-jan-aug",
    issueLabel: "ฉบับ ม.ค. – ส.ค. 2022",
    issueLabelEn: "Jan – Aug 2022",
    month: "2022-08",
    title: "Scouts Go Solar Newsletter — January to August 2022",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนมกราคม – สิงหาคม 2022",
    summaryEn:
      "Scouts Go Solar Newsletter (Jan–Aug 2022).",
    content:
      "รายงานกิจกรรมลูกเสือและโครงการพลังงานสะอาดในชุมชนจากทั่วโลกช่วงมกราคม – สิงหาคม 2022",
    contentEn:
      "Community solar projects and Scout activities worldwide from January to August 2022.",
    referenceUrl: "assets/newsletters/2022_SgS Newsletter January-August.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2022-08-31T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2021-jan-dec",
    issueLabel: "ฉบับ ม.ค. – ธ.ค. 2021",
    issueLabelEn: "Jan – Dec 2021",
    month: "2021-12",
    title: "Scouts Go Solar Newsletter — January to December 2021",
    summary:
      "จดหมายข่าวสรุปตลอดปี 2021 (มกราคม – ธันวาคม 2021) ของโครงการ Scouts Go Solar",
    summaryEn:
      "Full-year 2021 Scouts Go Solar Newsletter (Jan–Dec 2021).",
    content:
      "รวมเรื่องราวการปรับตัวและจัดกิจกรรมพลังงานแสงอาทิตย์สำหรับลูกเสือทั้งรูปแบบออนไลน์และภาคสนามตลอดปี 2021",
    contentEn:
      "Stories of online and in-person solar education activities for Scouts throughout 2021.",
    referenceUrl: "assets/newsletters/2021_SgS Newsletter January-December.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2021-12-15T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2021-jan-aug",
    issueLabel: "ฉบับ ม.ค. – ส.ค. 2021",
    issueLabelEn: "Jan – Aug 2021",
    month: "2021-08",
    title: "Scouts Go Solar Newsletter — January to August 2021",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนมกราคม – สิงหาคม 2021",
    summaryEn:
      "Scouts Go Solar Newsletter (Jan–Aug 2021).",
    content:
      "สรุปความเคลื่อนไหวและกิจกรรมด้านพลังงานสะอาดของเยาวชนลูกเสือในช่วงครึ่งปีแรกของปี 2021",
    contentEn:
      "Updates and youth clean energy activities from January to August 2021.",
    referenceUrl: "assets/newsletters/2021_SgS Newsletter January-August.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2021-08-31T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2020-jan-dec",
    issueLabel: "ฉบับ ม.ค. – ธ.ค. 2020",
    issueLabelEn: "Jan – Dec 2020",
    month: "2020-12",
    title: "Scouts Go Solar Newsletter — January to December 2020",
    summary:
      "จดหมายข่าวสรุปตลอดปี 2020 (มกราคม – ธันวาคม 2020) ของโครงการ Scouts Go Solar",
    summaryEn:
      "Full-year 2020 Scouts Go Solar Newsletter (Jan–Dec 2020).",
    content:
      "บันทึกกิจกรรมและการเรียนรู้ออนไลน์เรื่องพลังงานแสงอาทิตย์ของลูกเสือทั่วโลกในปี 2020",
    contentEn:
      "Global Scout solar learning initiatives and activities throughout 2020.",
    referenceUrl: "assets/newsletters/2020_SgS Newsletter January-December.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2020-12-15T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2019-jan-dec",
    issueLabel: "ฉบับ ม.ค. – ธ.ค. 2019",
    issueLabelEn: "Jan – Dec 2019",
    month: "2019-12",
    title: "Scouts Go Solar Newsletter — January to December 2019",
    summary:
      "จดหมายข่าวสรุปตลอดปี 2019 (มกราคม – ธันวาคม 2019) ของโครงการ Scouts Go Solar",
    summaryEn:
      "Full-year 2019 Scouts Go Solar Newsletter (Jan–Dec 2019).",
    content:
      "รวมภาพบรรยากาศและรายงานกิจกรรมพลังงานแสงอาทิตย์ในค่ายลูกเสือและงานชุมนุมระดับนานาชาติปี 2019",
    contentEn:
      "Highlights from solar Scout camps and international Jamboree activities in 2019.",
    referenceUrl: "assets/newsletters/2019_SgS Newsletter January-December.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2019-12-15T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2019-jan-aug",
    issueLabel: "ฉบับ ม.ค. – ส.ค. 2019",
    issueLabelEn: "Jan – Aug 2019",
    month: "2019-08",
    title: "Scouts Go Solar Newsletter — January to August 2019",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนมกราคม – สิงหาคม 2019",
    summaryEn:
      "Scouts Go Solar Newsletter (Jan–Aug 2019).",
    content:
      "ข่าวสารความร่วมมือและกิจกรรมเวิร์กช็อปพลังงานแสงอาทิตย์สำหรับลูกเสือช่วงมกราคม – สิงหาคม 2019",
    contentEn:
      "Collaboration news and solar workshops for Scouts from January to August 2019.",
    referenceUrl: "assets/newsletters/2019_SgS Newsletter January-August.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2019-08-31T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2018-aug-dec",
    issueLabel: "ฉบับ ส.ค. – ธ.ค. 2018",
    issueLabelEn: "Aug – Dec 2018",
    month: "2018-12",
    title: "Scouts Go Solar Newsletter — August to December 2018",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนสิงหาคม – ธันวาคม 2018",
    summaryEn:
      "Scouts Go Solar Newsletter (Aug–Dec 2018).",
    content:
      "สรุปกิจกรรมและเรื่องราวของผู้นำเยาวชนด้านพลังงานแสงอาทิตย์ในช่วงครึ่งปีหลังของปี 2018",
    contentEn:
      "Updates and youth solar leadership stories from August to December 2018.",
    referenceUrl: "assets/newsletters/2018_SgS Newsletter August-December.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2018-12-15T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2018-jan-jul",
    issueLabel: "ฉบับ ม.ค. – ก.ค. 2018",
    issueLabelEn: "Jan – Jul 2018",
    month: "2018-07",
    title: "Scouts Go Solar Newsletter — January to July 2018",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนมกราคม – กรกฎาคม 2018",
    summaryEn:
      "Scouts Go Solar Newsletter (Jan–Jul 2018).",
    content:
      "รวบรวมข่าวสารการฝึกอบรมและกิจกรรม Scouts Go Solar ในช่วงต้นปี 2018",
    contentEn:
      "Training reports and Scouts Go Solar activities during January–July 2018.",
    referenceUrl: "assets/newsletters/2018_SgS Newsletter January-July.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2018-07-31T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2017-aug-dec",
    issueLabel: "ฉบับ ส.ค. – ธ.ค. 2017",
    issueLabelEn: "Aug – Dec 2017",
    month: "2017-12",
    title: "Scouts Go Solar Newsletter — August to December 2017",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนสิงหาคม – ธันวาคม 2017",
    summaryEn:
      "Scouts Go Solar Newsletter (Aug–Dec 2017).",
    content:
      "รายงานความก้าวหน้าและกิจกรรมพลังงานแสงอาทิตย์ของกองลูกเสือทั่วโลกในช่วงปลายปี 2017",
    contentEn:
      "Progress reports and global Scout solar activities in late 2017.",
    referenceUrl: "assets/newsletters/2017_SgS Newsletter August-December.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2017-12-15T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2017-jan-jul",
    issueLabel: "ฉบับ ม.ค. – ก.ค. 2017",
    issueLabelEn: "Jan – Jul 2017",
    month: "2017-07",
    title: "Scouts Go Solar Newsletter — January to July 2017",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนมกราคม – กรกฎาคม 2017",
    summaryEn:
      "Scouts Go Solar Newsletter (Jan–Jul 2017).",
    content:
      "สรุปกิจกรรมและตัวอย่างการประยุกต์ใช้พลังงานแสงอาทิตย์ในค่ายลูกเสือช่วงต้นปี 2017",
    contentEn:
      "Summary of activities and solar applications in Scout camps in early 2017.",
    referenceUrl: "assets/newsletters/2017_SgS Newsletter January-July.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2017-07-31T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2016-oct-dec",
    issueLabel: "ฉบับ ต.ค. – ธ.ค. 2016",
    issueLabelEn: "Oct – Dec 2016",
    month: "2016-12",
    title: "Scouts Go Solar Newsletter — October to December 2016",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนตุลาคม – ธันวาคม 2016",
    summaryEn:
      "Scouts Go Solar Newsletter (Oct–Dec 2016).",
    content:
      "จดหมายข่าวยุคบุกเบิกของโครงการ Scouts Go Solar ช่วงปลายปี 2016",
    contentEn:
      "Early-edition Scouts Go Solar Newsletter from October to December 2016.",
    referenceUrl: "assets/newsletters/2016_SgS Newsletter October-December.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2016-12-15T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2016-jul-sep",
    issueLabel: "ฉบับ ก.ค. – ก.ย. 2016",
    issueLabelEn: "Jul – Sep 2016",
    month: "2016-09",
    title: "Scouts Go Solar Newsletter — July to September 2016",
    summary:
      "จดหมายข่าว Scouts Go Solar ช่วงเดือนกรกฎาคม – กันยายน 2016",
    summaryEn:
      "Scouts Go Solar Newsletter (Jul–Sep 2016).",
    content:
      "เรื่องราวและกิจกรรมลูกเสือพลังงานแสงอาทิตย์ในช่วงกรกฎาคม – กันยายน 2016",
    contentEn:
      "Stories and solar Scout activities from July to September 2016.",
    referenceUrl: "assets/newsletters/2016_SgS Newsletter July-September.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2016-09-30T09:00:00.000Z",
    isBuiltIn: true,
  },
  {
    id: "sgs-newsletter-2016-jan-jun",
    issueLabel: "ฉบับ ม.ค. – มิ.ย. 2016",
    issueLabelEn: "Jan – Jun 2016",
    month: "2016-06",
    title: "Scouts Go Solar Newsletter — January to June 2016",
    summary:
      "จดหมายข่าว Scouts Go Solar ฉบับแรกสุด (มกราคม – มิถุนายน 2016) จุดเริ่มต้นของการขับเคลื่อนพลังงานแสงอาทิตย์ในวงการลูกเสือ",
    summaryEn:
      "The inaugural Scouts Go Solar Newsletter (Jan–Jun 2016), marking the beginning of the solar Scouting movement.",
    content:
      "บันทึกจุดเริ่มต้นของโครงการ Scouts Go Solar และกิจกรรมนำร่องร่วมกับ Solafrica และองค์การลูกเสือโลก",
    contentEn:
      "Chronicling the launch of Scouts Go Solar and pilot activities with Solafrica and WOSM.",
    referenceUrl: "assets/newsletters/2016_SgS Newsletter January-June.pdf",
    authorName: "WOSM • Solafrica",
    createdAt: "2016-06-30T09:00:00.000Z",
    isBuiltIn: true,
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

function sortJournalsDesc(list) {
  return [...list].sort((a, b) => {
    const mCmp = (b.month || "").localeCompare(a.month || "");
    if (mCmp !== 0) return mCmp;
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
}

function mergeWithBuiltInJournals(remoteList) {
  const byId = new Map();
  for (const item of DEFAULT_JOURNALS) byId.set(item.id, item);
  for (const item of remoteList) byId.set(item.id, item);
  return sortJournalsDesc(Array.from(byId.values()));
}

export async function getJournals() {
  if (await ensureFirebase()) {
    try {
      const { collection, getDocs, query, orderBy } = fbModules;
      const q = query(collection(fbDb, "journals"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data(), isBuiltIn: false }));
      return mergeWithBuiltInJournals(list);
    } catch (err) {
      console.warn("Firestore journals fallback:", err);
      return sortJournalsDesc(DEFAULT_JOURNALS);
    }
  }
  return sortJournalsDesc(getDemoJournals());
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
    return { id: docRef.id, ...record, isBuiltIn: false };
  }

  const list = getDemoJournals();
  const item = { id: "journal_" + Date.now(), ...record, isBuiltIn: false };
  list.unshift(item);
  localStorage.setItem(DEMO_JOURNALS_KEY, JSON.stringify(list));
  return item;
}

export async function deleteJournal(journalId) {
  if (await ensureFirebase()) {
    const { doc, deleteDoc } = fbModules;
    await deleteDoc(doc(fbDb, "journals", journalId));
    return;
  }

  const list = getDemoJournals().filter((j) => j.id !== journalId);
  localStorage.setItem(DEMO_JOURNALS_KEY, JSON.stringify(list));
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

function splitImagesForFirestore(cleanImages, maxChunkBytes = 550000) {
  if (!cleanImages.length) return { inlineImages: [], overflowChunks: [] };
  const totalBytes = cleanImages.reduce((sum, s) => sum + (s ? s.length : 0), 0);
  if (totalBytes <= maxChunkBytes) {
    return { inlineImages: cleanImages, overflowChunks: [] };
  }
  const inlineImages = [cleanImages[0]];
  const overflowChunks = [];
  let bucket = [];
  let bucketBytes = 0;
  for (let i = 1; i < cleanImages.length; i++) {
    const img = cleanImages[i];
    const len = img ? img.length : 0;
    if (bucket.length > 0 && bucketBytes + len > maxChunkBytes) {
      overflowChunks.push(bucket);
      bucket = [];
      bucketBytes = 0;
    }
    bucket.push(img);
    bucketBytes += len;
  }
  if (bucket.length > 0) overflowChunks.push(bucket);
  return { inlineImages, overflowChunks };
}

async function writePhotoChunks(postId, overflowChunks) {
  if (!overflowChunks.length) return;
  const { doc, setDoc } = fbModules;
  await Promise.all(
    overflowChunks.map((imgs, idx) =>
      setDoc(doc(fbDb, "activity_posts", postId, "photo_chunks", `chunk_${idx}`), {
        order: idx,
        images: imgs,
      })
    )
  );
}

async function clearPhotoChunks(postId) {
  const { collection, getDocs, deleteDoc } = fbModules;
  const snap = await getDocs(collection(fbDb, "activity_posts", postId, "photo_chunks"));
  if (!snap.empty) {
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  }
}

export async function getActivityPosts() {
  if (await ensureFirebase()) {
    try {
      const { collection, getDocs, query, orderBy } = fbModules;
      const q = query(collection(fbDb, "activity_posts"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (!list.length) return [...DEFAULT_ACTIVITIES];

      await Promise.all(
        list.map(async (post) => {
          if (post.chunkCount > 0) {
            try {
              const cSnap = await getDocs(collection(fbDb, "activity_posts", post.id, "photo_chunks"));
              const chunks = cSnap.docs
                .map((cd) => cd.data())
                .sort((a, b) => (a.order || 0) - (b.order || 0));
              const baseImgs = Array.isArray(post.images) ? post.images : post.imageUrl ? [post.imageUrl] : [];
              post.images = [...baseImgs, ...chunks.flatMap((c) => c.images || [])];
            } catch (err) {
              console.warn("Load photo chunks fallback:", err);
            }
          }
        })
      );
      return list;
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
  authorNameEn,
  scoutUnit,
  scoutUnitEn,
  province,
  provinceEn,
  moduleId,
  moduleLabel,
  moduleLabelEn,
  title,
  titleEn,
  description,
  descriptionEn,
  activityDate,
  imageUrl,
  images,
  isAdmin = false,
}) {
  const cleanImages = Array.isArray(images) && images.length ? images.slice(0, 30) : imageUrl ? [imageUrl] : [];
  const { inlineImages, overflowChunks } = splitImagesForFirestore(cleanImages);
  const record = {
    uid,
    authorName: authorName || "ลูกเสือ",
    authorNameEn: (authorNameEn || "").trim(),
    scoutUnit: scoutUnit || "ไม่ระบุกองลูกเสือ",
    scoutUnitEn: (scoutUnitEn || "").trim(),
    province: province || "ประเทศไทย",
    provinceEn: (provinceEn || "").trim(),
    moduleId,
    moduleLabel,
    moduleLabelEn: (moduleLabelEn || "").trim(),
    title: title.trim(),
    titleEn: (titleEn || "").trim(),
    description: description.trim(),
    descriptionEn: (descriptionEn || "").trim(),
    activityDate: activityDate || new Date().toISOString().slice(0, 10),
    imageUrl: cleanImages[0] || "",
    images: inlineImages,
    chunkCount: overflowChunks.length,
    isAmbassador: Boolean(isAdmin),
    status: isAdmin ? "approved" : "pending",
    createdAt: new Date().toISOString(),
  };

  if (await ensureFirebase()) {
    const { collection, addDoc } = fbModules;
    const docRef = await addDoc(collection(fbDb, "activity_posts"), record);
    await writePhotoChunks(docRef.id, overflowChunks);
    return { id: docRef.id, ...record, images: cleanImages };
  }

  const list = getDemoActivities();
  const item = { id: "act_" + Date.now(), ...record, images: cleanImages };
  list.unshift(item);
  localStorage.setItem(DEMO_ACTIVITIES_KEY, JSON.stringify(list));
  return item;
}

export async function updateActivityPost(
  postId,
  {
    moduleId,
    moduleLabel,
    moduleLabelEn,
    title,
    titleEn,
    description,
    descriptionEn,
    activityDate,
    images,
    imageUrl,
    isAmbassador,
    authorName,
    authorNameEn,
    scoutUnit,
    scoutUnitEn,
    province,
    provinceEn,
  }
) {
  const cleanImages = Array.isArray(images) && images.length ? images.slice(0, 30) : imageUrl ? [imageUrl] : [];
  const { inlineImages, overflowChunks } = splitImagesForFirestore(cleanImages);
  const patch = {
    moduleId,
    moduleLabel,
    moduleLabelEn: (moduleLabelEn || "").trim(),
    title: title.trim(),
    titleEn: (titleEn || "").trim(),
    description: description.trim(),
    descriptionEn: (descriptionEn || "").trim(),
    activityDate: activityDate || new Date().toISOString().slice(0, 10),
    imageUrl: cleanImages[0] || "",
    images: inlineImages,
    chunkCount: overflowChunks.length,
    updatedAt: new Date().toISOString(),
  };
  if (typeof authorName === "string" && authorName.trim()) patch.authorName = authorName.trim();
  if (typeof authorNameEn === "string") patch.authorNameEn = authorNameEn.trim();
  if (typeof scoutUnit === "string" && scoutUnit.trim()) patch.scoutUnit = scoutUnit.trim();
  if (typeof scoutUnitEn === "string") patch.scoutUnitEn = scoutUnitEn.trim();
  if (typeof province === "string" && province.trim()) patch.province = province.trim();
  if (typeof provinceEn === "string") patch.provinceEn = provinceEn.trim();
  if (typeof isAmbassador === "boolean") {
    patch.isAmbassador = isAmbassador;
  }

  if (await ensureFirebase()) {
    const { doc, updateDoc } = fbModules;
    await clearPhotoChunks(postId);
    await updateDoc(doc(fbDb, "activity_posts", postId), patch);
    await writePhotoChunks(postId, overflowChunks);
    return;
  }

  const list = getDemoActivities();
  const idx = list.findIndex((a) => a.id === postId);
  if (idx !== -1) {
    list[idx] = { ...list[idx], ...patch, images: cleanImages };
    localStorage.setItem(DEMO_ACTIVITIES_KEY, JSON.stringify(list));
  }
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
    await clearPhotoChunks(postId);
    await deleteDoc(doc(fbDb, "activity_posts", postId));
    return;
  }
  const list = getDemoActivities().filter((a) => a.id !== postId);
  localStorage.setItem(DEMO_ACTIVITIES_KEY, JSON.stringify(list));
}

// ---------- Site Appearance & Theme Settings ----------
const SITE_SETTINGS_KEY = "sgs_site_settings_v1";

export const SITE_THEMES = {
  "solar-amber": {
    id: "solar-amber",
    name: "Solar Amber (ค่าเริ่มต้น)",
    nameEn: "Solar Amber (Default)",
    desc: "โทนพลังงานแสงอาทิตย์ อบอุ่น คู่สีม่วง WOSM",
    swatches: ["#0f172a", "#f59e0b", "#4D2A7B"],
  },
  "earth-forest": {
    id: "earth-forest",
    name: "Earth Tribe Forest",
    nameEn: "Earth Tribe Forest",
    desc: "โทนเขียวธรรมชาติและทอง เหมาะกับค่ายสิ่งแวดล้อม",
    swatches: ["#064e3b", "#10b981", "#f59e0b"],
  },
  "clean-ocean": {
    id: "clean-ocean",
    name: "Clean Sky & Ocean",
    nameEn: "Clean Sky & Ocean",
    desc: "โทนฟ้าน้ำทะเลสดใส สื่อถึงพลังงานสะอาดและอนาคต",
    swatches: ["#0c4a6e", "#0ea5e9", "#f59e0b"],
  },
  "wosm-royal": {
    id: "wosm-royal",
    name: "WOSM Royal Purple",
    nameEn: "WOSM Royal Purple",
    desc: "โทนม่วงลูกเสือโลกและทอง ดูเป็นทางการและทรงพลัง",
    swatches: ["#3b0764", "#7e22ce", "#fbbf24"],
  },
};

export const DEFAULT_SITE_SETTINGS = {
  theme: "solar-amber",
  animations: true,
  announcement: "",
  announcementActive: false,
};

export function getCachedSiteSettings() {
  try {
    const raw = localStorage.getItem(SITE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SITE_SETTINGS };
    return { ...DEFAULT_SITE_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}

export async function getSiteSettings() {
  const cached = getCachedSiteSettings();
  if (await ensureFirebase()) {
    try {
      const { doc, getDoc } = fbModules;
      const snap = await getDoc(doc(fbDb, "site_settings", "appearance"));
      if (snap.exists()) {
        const merged = { ...DEFAULT_SITE_SETTINGS, ...snap.data() };
        localStorage.setItem(SITE_SETTINGS_KEY, JSON.stringify(merged));
        return merged;
      }
    } catch (err) {
      console.warn("Firestore site_settings fallback:", err);
    }
  }
  return cached;
}

export async function saveSiteSettings(settings) {
  const clean = {
    theme: SITE_THEMES[settings.theme] ? settings.theme : "solar-amber",
    animations: Boolean(settings.animations),
    announcement: String(settings.announcement || "").trim().slice(0, 200),
    announcementActive: Boolean(settings.announcementActive),
    updatedAt: new Date().toISOString(),
  };

  localStorage.setItem(SITE_SETTINGS_KEY, JSON.stringify(clean));

  if (await ensureFirebase()) {
    const { doc, setDoc } = fbModules;
    await setDoc(doc(fbDb, "site_settings", "appearance"), clean, { merge: true });
  }
  return clean;
}

// ---------- Custom Songs (Admin-managed via site_settings/songs) ----------
const CUSTOM_SONGS_KEY = "sgs_custom_songs_v1";

export async function getCustomSongs() {
  if (await ensureFirebase()) {
    try {
      const { doc, getDoc } = fbModules;
      const snap = await getDoc(doc(fbDb, "site_settings", "songs"));
      if (snap.exists() && Array.isArray(snap.data().items)) {
        localStorage.setItem(CUSTOM_SONGS_KEY, JSON.stringify(snap.data().items));
        return snap.data().items;
      }
      return [];
    } catch (err) {
      console.warn("Firestore custom songs fallback:", err);
    }
  }
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_SONGS_KEY) || "[]");
  } catch {
    return [];
  }
}

export async function addCustomSong({ label, url, lang, lyrics, credit }) {
  const current = await getCustomSongs();
  const item = {
    id: "custom-song-" + Date.now(),
    label: label.trim(),
    labelEn: label.trim(),
    url: url.trim(),
    lang: (lang || "th").trim().toLowerCase(),
    lyrics: (lyrics || "").trim(),
    credit: (credit || "").trim(),
    isCustom: true,
    createdAt: new Date().toISOString(),
  };
  const updated = [...current, item];
  localStorage.setItem(CUSTOM_SONGS_KEY, JSON.stringify(updated));

  if (await ensureFirebase()) {
    const { doc, setDoc } = fbModules;
    await setDoc(doc(fbDb, "site_settings", "songs"), { items: updated, updatedAt: new Date().toISOString() }, { merge: true });
  }
  return updated;
}

export async function deleteCustomSong(songId) {
  const current = await getCustomSongs();
  const updated = current.filter((s) => s.id !== songId);
  localStorage.setItem(CUSTOM_SONGS_KEY, JSON.stringify(updated));

  if (await ensureFirebase()) {
    const { doc, setDoc } = fbModules;
    await setDoc(doc(fbDb, "site_settings", "songs"), { items: updated, updatedAt: new Date().toISOString() }, { merge: true });
  }
  return updated;
}

// ---------- Course Satisfaction Evaluations ----------
const DEMO_EVALS_KEY = "sgs_demo_evaluations";

function getDemoEvals() {
  try {
    return JSON.parse(localStorage.getItem(DEMO_EVALS_KEY) || "[]");
  } catch {
    return [];
  }
}

export async function submitEvaluation(uid, { ratings, average, comment, fullName, scoutUnit, province }) {
  const record = {
    uid,
    fullName: (fullName || "").trim(),
    scoutUnit: (scoutUnit || "").trim(),
    province: (province || "").trim(),
    ratings,
    average: Number(average),
    comment: (comment || "").trim(),
    submittedAt: new Date().toISOString(),
  };

  if (await ensureFirebase()) {
    const { doc, setDoc, updateDoc, getDoc } = fbModules;
    await setDoc(doc(fbDb, "evaluations", uid), record);
    const userRef = doc(fbDb, "users", uid);
    await updateDoc(userRef, { evaluationCompleted: true });
    const snap = await getDoc(userRef);
    return { profile: snap.data(), evaluation: record };
  }

  const evals = getDemoEvals().filter((e) => e.uid !== uid);
  evals.unshift(record);
  localStorage.setItem(DEMO_EVALS_KEY, JSON.stringify(evals));

  const users = getDemoUsers();
  if (users[uid]) {
    users[uid].evaluationCompleted = true;
    saveDemoUsers(users);
    notifyDemoListeners({ uid, email: users[uid].email, profile: users[uid] });
    return { profile: users[uid], evaluation: record };
  }
  return { profile: null, evaluation: record };
}

export async function getEvaluations() {
  if (await ensureFirebase()) {
    try {
      const { collection, getDocs, query, orderBy } = fbModules;
      const q = query(collection(fbDb, "evaluations"), orderBy("submittedAt", "desc"));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (err) {
      console.warn("Firestore evaluations fallback:", err);
      return [];
    }
  }
  return getDemoEvals();
}

export async function getAllUsersForAdmin() {
  if (await ensureFirebase()) {
    const { collection, getDocs } = fbModules;
    const snap = await getDocs(collection(fbDb, "users"));
    return snap.docs
      .map((d) => ({ uid: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }
  return Object.values(getDemoUsers()).sort((a, b) =>
    (b.createdAt || "").localeCompare(a.createdAt || "")
  );
}

export async function trackAndGetVisitorCount() {
  const SESSION_FLAG = "sgs_visit_counted";
  const SESSION_VAL = "sgs_visit_count_val";
  let alreadyCounted = false;
  try {
    alreadyCounted = sessionStorage.getItem(SESSION_FLAG) === "1";
  } catch {}

  if (await ensureFirebase()) {
    try {
      const { doc, getDoc, setDoc, updateDoc, increment } = fbModules;
      const ref = doc(fbDb, "site_stats", "visitors");
      const now = new Date().toISOString();
      if (!alreadyCounted) {
        try {
          await updateDoc(ref, { count: increment(1), updatedAt: now });
        } catch (err) {
          if (err?.code === "not-found" || String(err?.message || "").includes("No document")) {
            await setDoc(ref, { count: 1, updatedAt: now });
          } else {
            console.warn("Visitor increment failed (check firestore.rules):", err);
          }
        }
        try {
          sessionStorage.setItem(SESSION_FLAG, "1");
        } catch {}
      }
      const snap = await getDoc(ref);
      const count = snap.exists() ? Number(snap.data().count || 1) : 1;
      try {
        sessionStorage.setItem(SESSION_VAL, String(count));
      } catch {}
      return count;
    } catch (err) {
      console.warn("Visitor read failed:", err);
      try {
        const cached = Number(sessionStorage.getItem(SESSION_VAL) || 0);
        if (cached > 0) return cached;
      } catch {}
      return null;
    }
  }

  // Demo Mode
  const KEY = "sgs_demo_visitors";
  let count = Number(localStorage.getItem(KEY) || 0);
  if (!alreadyCounted) {
    count += 1;
    localStorage.setItem(KEY, String(count));
    try {
      sessionStorage.setItem(SESSION_FLAG, "1");
    } catch {}
  }
  return Math.max(1, count);
}

export async function setVisitorCountForAdmin(newCount) {
  const num = Math.max(0, Math.floor(Number(newCount) || 0));
  const now = new Date().toISOString();
  if (await ensureFirebase()) {
    const { doc, setDoc } = fbModules;
    await setDoc(doc(fbDb, "site_stats", "visitors"), { count: num, updatedAt: now });
    try {
      sessionStorage.setItem("sgs_visit_count_val", String(num));
    } catch {}
    return num;
  }
  localStorage.setItem("sgs_demo_visitors", String(num));
  return num;
}
