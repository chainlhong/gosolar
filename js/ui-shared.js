import { isDemoMode, loginUser, logoutUser, registerUser } from "./data-service.js";
import { getLang, setLang, t, applyStaticI18n } from "./i18n.js";

export function formatThaiDate(isoString) {
  if (!isoString) return "-";
  const d = new Date(isoString);
  const locale = getLang() === "en" ? "en-GB" : "th-TH";
  return d.toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function renderNavbar(activePage, currentUser) {
  const navEl = document.getElementById("navbar-root");
  if (!navEl) return;

  const linkClass = (page) =>
    page === activePage
      ? "px-2.5 py-1.5 rounded-lg text-sm font-semibold bg-amber-500/15 text-amber-700 whitespace-nowrap"
      : "px-2.5 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-amber-700 hover:bg-amber-50 transition whitespace-nowrap";

  const demoBadge = isDemoMode()
    ? `<span title="กำลังทำงานในโหมดทดสอบ (LocalStorage) — ใส่ค่าใน js/firebase-config.js เพื่อเชื่อมต่อ Firebase จริง" class="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap">Demo Mode</span>`
    : `<span class="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap">Firebase Connected</span>`;

  const lang = getLang();
  const langToggleBtn = `
    <div class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
      <button type="button" data-set-lang="th" class="px-2 py-1 rounded-md transition ${
        lang === "th" ? "bg-white text-amber-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
      }">TH</button>
      <button type="button" data-set-lang="en" class="px-2 py-1 rounded-md transition ${
        lang === "en" ? "bg-white text-amber-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
      }">EN</button>
    </div>
  `;

  const userArea = currentUser
    ? `
      <div class="flex items-center gap-2 sm:gap-3">
        ${langToggleBtn}
        ${
          currentUser.profile?.certificateId
            ? `<a href="certificate.html?id=${encodeURIComponent(
                currentUser.profile.certificateId
              )}" class="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm">
                <span>${t("ดูใบประกาศ", "Certificate")}</span>
              </a>`
            : ""
        }
        <div class="text-right hidden sm:block">
          <div class="text-xs font-semibold text-slate-800 leading-tight">${escapeHtml(
            currentUser.profile?.fullName || currentUser.email
          )}</div>
          <div class="text-[11px] text-slate-500">${escapeHtml(
            currentUser.profile?.scoutUnit || t("ลูกเสือ", "Scout")
          )}</div>
        </div>
        <button id="nav-logout-btn" class="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 transition whitespace-nowrap">
          ${t("ออกจากระบบ", "Logout")}
        </button>
      </div>
    `
    : `
      <div class="flex items-center gap-2 shrink-0">
        ${langToggleBtn}
        <button data-open-auth="login" class="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition whitespace-nowrap">
          ${t("เข้าสู่ระบบ", "Login")}
        </button>
        <button data-open-auth="register" class="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-amber-500 text-white hover:bg-amber-600 transition shadow-sm whitespace-nowrap">
          ${t("ลงทะเบียน", "Register")}
        </button>
      </div>
    `;

  navEl.innerHTML = `
    <header class="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 shrink-0">
          <a href="index.html" class="flex items-center gap-2 group">
            <img src="assets/sgs-badge.png" alt="Scouts Go Solar" class="w-9 h-9 object-contain group-hover:scale-105 transition shrink-0" />
            <div class="whitespace-nowrap">
              <div class="text-sm sm:text-base font-bold text-slate-900 leading-none">Scouts Go Solar</div>
              <div class="text-[11px] text-slate-500 leading-tight">Earth Tribe • WOSM</div>
            </div>
          </a>
          ${demoBadge}
        </div>

        <nav class="hidden md:flex items-center gap-1">
          <a href="index.html" class="${linkClass("home")}">${t("หน้าแรก", "Home")}</a>
          <a href="learn.html" class="${linkClass("learn")}">${t("บทเรียนออนไลน์", "Lessons")}</a>
          <a href="manuals.html" class="${linkClass("manuals")}">${t("คู่มือ PDF", "Manuals")}</a>
          <a href="journal.html" class="${linkClass("journal")}">${t("วารสาร", "Newsletters")}</a>
          <a href="activities.html" class="${linkClass("activities")}">${t("คลังกิจกรรม", "Activities")}</a>
          <a href="verify.html" class="${linkClass("verify")}">${t("ตรวจสอบใบประกาศ", "Verify")}</a>
          ${
            currentUser?.profile?.certificateId
              ? `<a href="certificate.html?id=${encodeURIComponent(
                  currentUser.profile.certificateId
                )}" class="${linkClass("certificate")}">${t("ใบประกาศของฉัน", "My Certificate")}</a>`
              : ""
          }
        </nav>

        ${userArea}
      </div>
      <!-- Mobile Nav -->
      <div class="md:hidden border-t border-slate-100 px-3 py-2 flex items-center justify-around bg-slate-50/70 text-[11px]">
        <a href="index.html" class="${linkClass("home")}">${t("หน้าแรก", "Home")}</a>
        <a href="learn.html" class="${linkClass("learn")}">${t("บทเรียน", "Lessons")}</a>
        <a href="manuals.html" class="${linkClass("manuals")}">${t("คู่มือ", "Manuals")}</a>
        <a href="journal.html" class="${linkClass("journal")}">${t("วารสาร", "News")}</a>
        <a href="activities.html" class="${linkClass("activities")}">${t("กิจกรรม", "Activities")}</a>
        <a href="verify.html" class="${linkClass("verify")}">${t("ตรวจสอบ", "Verify")}</a>
        ${
          currentUser?.profile?.certificateId
            ? `<a href="certificate.html?id=${encodeURIComponent(
                currentUser.profile.certificateId
              )}" class="${linkClass("certificate")}">${t("ใบประกาศ", "Cert")}</a>`
            : ""
        }
      </div>
    </header>
  `;

  navEl.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setLang(btn.getAttribute("data-set-lang"));
      renderNavbar(activePage, currentUser);
      renderFooter();
    });
  });
  applyStaticI18n();

  const logoutBtn = document.getElementById("nav-logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await logoutUser();
    });
  }

  document.querySelectorAll("[data-open-auth]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openAuthModal(btn.getAttribute("data-open-auth"));
    });
  });
}

export function renderFooter() {
  const footerEl = document.getElementById("footer-root");
  if (!footerEl) return;
  footerEl.innerHTML = `
    <footer class="bg-slate-900 text-slate-300 mt-16 border-t border-slate-800">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div class="flex items-center gap-2 text-white font-bold text-lg mb-2">
            <span class="inline-block w-3 h-3 rounded-full bg-amber-400"></span>
            Scouts Go Solar (SGS)
          </div>
          <p class="text-sm text-slate-400 leading-relaxed">
            ${t(
              "บทเรียนออนไลน์ด้านพลังงานแสงอาทิตย์และความยั่งยืนสำหรับลูกเสือและเยาวชน อ้างอิงโครงสร้างเนื้อหาจากคู่มือ <strong>Scouts Go Solar Handbook</strong> ขององค์การลูกเสือโลก (WOSM) และ Solafrica ภายใต้โครงการ Earth Tribe",
              "Online solar energy and sustainability learning platform for Scouts and youth, based on the <strong>Scouts Go Solar Handbook</strong> by WOSM and Solafrica under the Earth Tribe initiative."
            )}
          </p>
        </div>
        <div>
          <h3 class="text-white font-semibold mb-3 text-sm uppercase tracking-wider">${t("เมนูหลัก", "Quick Links")}</h3>
          <ul class="space-y-2 text-sm">
            <li><a href="index.html" class="hover:text-amber-400 transition">${t("หน้าแรกหลักสูตร", "Home")}</a></li>
            <li><a href="learn.html" class="hover:text-amber-400 transition">${t("เข้าสู่บทเรียนและแบบทดสอบ", "Online Lessons & Quiz")}</a></li>
            <li><a href="manuals.html" class="hover:text-amber-400 transition">${t("คลังคู่มือและแบบประดิษฐ์ PDF (Solafrica)", "PDF Manuals & DIY Guides")}</a></li>
            <li><a href="journal.html" class="hover:text-amber-400 transition">${t("วารสาร Scouts Go Solar (WOSM)", "WOSM Newsletters")}</a></li>
            <li><a href="activities.html" class="hover:text-amber-400 transition">${t("คลังกิจกรรมลูกเสือ", "Scout Activities")}</a></li>
            <li><a href="verify.html" class="hover:text-amber-400 transition">${t("ตรวจสอบความถูกต้องของใบประกาศ", "Verify Certificate")}</a></li>
          </ul>
        </div>
        <div>
          <h3 class="text-white font-semibold mb-3 text-sm uppercase tracking-wider">${t("เป้าหมาย SDGs ที่เกี่ยวข้อง", "Related SDGs")}</h3>
          <div class="flex flex-wrap gap-2 text-xs mb-3">
            <span class="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30">${t("SDG 7: พลังงานสะอาด", "SDG 7: Clean Energy")}</span>
            <span class="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">${t("SDG 13: รับมือโลกร้อน", "SDG 13: Climate Action")}</span>
          </div>
          <div class="inline-flex items-center gap-3 bg-white/95 px-3 py-1.5 rounded-xl">
            <img src="assets/earth-tribe.png" alt="Earth Tribe" class="h-6 object-contain" />
            <span class="h-4 w-px bg-slate-200"></span>
            <img src="assets/scouts-for-sdgs.png" alt="Scouts for SDGs" class="h-4 object-contain" />
          </div>
        </div>
      </div>
      <div class="border-t border-slate-800 py-4 px-4 text-center text-xs text-slate-400 space-y-1">
        <div>
          Scouts Go Solar Online Learning Platform • ${t("อ้างอิงคู่มือ WOSM Scouts Go Solar Handbook", "Based on WOSM Scouts Go Solar Handbook")}
        </div>
        <div class="text-slate-300 font-medium">
          ${t("พัฒนาเว็บไซต์โดย:", "Developed by:")} <span class="text-amber-400">Acting LT.Phichainarong Suwanmayura RTN.</span> • Scouts Go Solar Ambassador Thailand
        </div>
      </div>
    </footer>
  `;
}

export function initAuthModal() {
  if (document.getElementById("auth-modal")) return;

  const modalHtml = `
    <div id="auth-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        <div class="px-6 py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center justify-between">
          <div>
            <h2 id="auth-modal-title" class="font-bold text-lg">เข้าสู่ระบบ</h2>
            <p class="text-xs text-amber-100">Scouts Go Solar • ระบบเรียนรู้และออกใบประกาศ</p>
          </div>
          <button id="auth-close-btn" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center transition text-xl leading-none">&times;</button>
        </div>

        <div class="flex border-b border-slate-200 text-sm font-semibold">
          <button id="tab-login" class="flex-1 py-3 text-amber-600 border-b-2 border-amber-500">เข้าสู่ระบบ</button>
          <button id="tab-register" class="flex-1 py-3 text-slate-500 hover:text-slate-800">ลงทะเบียนใหม่</button>
        </div>

        <div class="p-6">
          <div id="auth-error" class="hidden mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs"></div>

          <!-- Login Form -->
          <form id="login-form" class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">อีเมล</label>
              <input type="email" name="email" required placeholder="scout@example.com" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">รหัสผ่าน</label>
              <input type="password" name="password" required minlength="6" placeholder="อย่างน้อย 6 ตัวอักษร" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none" />
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition shadow-sm">
              เข้าสู่ระบบ
            </button>
          </form>

          <!-- Register Form -->
          <form id="register-form" class="space-y-3.5 hidden">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">ชื่อ - นามสกุล (สำหรับพิมพ์ลงใบประกาศ) *</label>
              <input type="text" name="fullName" required placeholder="เช่น ด.ช. รักโลก แสงอาทิตย์" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">ประเภทลูกเสือ</label>
                <select name="scoutLevel" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none bg-white">
                  <option value="ลูกเสือสำรอง">ลูกเสือสำรอง</option>
                  <option value="ลูกเสือสามัญ" selected>ลูกเสือสามัญ</option>
                  <option value="ลูกเสือสามัญรุ่นใหญ่">ลูกเสือสามัญรุ่นใหญ่</option>
                  <option value="ลูกเสือวิสามัญ">ลูกเสือวิสามัญ</option>
                  <option value="ผู้บังคับบัญชาลูกเสือ">ผู้บังคับบัญชาลูกเสือ</option>
                  <option value="บุคคลทั่วไป">บุคคลทั่วไป</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">จังหวัด</label>
                <input type="text" name="province" placeholder="เช่น กรุงเทพมหานคร" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">กองลูกเสือ / โรงเรียน / หน่วยงาน</label>
              <input type="text" name="scoutUnit" placeholder="เช่น กองลูกเสือโรงเรียน..." class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">อีเมล *</label>
              <input type="email" name="email" required placeholder="scout@example.com" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">รหัสผ่าน (อย่างน้อย 6 ตัวอักษร) *</label>
              <input type="password" name="password" required minlength="6" placeholder="••••••" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition shadow-sm">
              ลงทะเบียนและเริ่มเรียน
            </button>
          </form>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML("beforeend", modalHtml);

  const modal = document.getElementById("auth-modal");
  const closeBtn = document.getElementById("auth-close-btn");
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  const errorBox = document.getElementById("auth-error");

  const showError = (msg) => {
    errorBox.textContent = msg;
    errorBox.classList.remove("hidden");
  };
  const clearError = () => {
    errorBox.classList.add("hidden");
  };

  closeBtn.addEventListener("click", closeAuthModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeAuthModal();
  });

  tabLogin.addEventListener("click", () => switchAuthTab("login"));
  tabRegister.addEventListener("click", () => switchAuthTab("register"));

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearError();
    const fd = new FormData(loginForm);
    try {
      await loginUser({
        email: fd.get("email"),
        password: fd.get("password"),
      });
      closeAuthModal();
    } catch (err) {
      showError(err.message || "ไม่สามารถเข้าสู่ระบบได้");
    }
  });

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearError();
    const fd = new FormData(registerForm);
    try {
      await registerUser({
        email: fd.get("email"),
        password: fd.get("password"),
        fullName: fd.get("fullName"),
        scoutLevel: fd.get("scoutLevel"),
        province: fd.get("province"),
        scoutUnit: fd.get("scoutUnit"),
      });
      closeAuthModal();
    } catch (err) {
      showError(err.message || "ไม่สามารถลงทะเบียนได้");
    }
  });
}

function switchAuthTab(mode) {
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  const title = document.getElementById("auth-modal-title");
  const errorBox = document.getElementById("auth-error");
  if (errorBox) errorBox.classList.add("hidden");

  if (mode === "register") {
    tabRegister.className = "flex-1 py-3 text-emerald-600 border-b-2 border-emerald-500";
    tabLogin.className = "flex-1 py-3 text-slate-500 hover:text-slate-800";
    registerForm.classList.remove("hidden");
    loginForm.classList.add("hidden");
    title.textContent = "ลงทะเบียนผู้เรียนใหม่";
  } else {
    tabLogin.className = "flex-1 py-3 text-amber-600 border-b-2 border-amber-500";
    tabRegister.className = "flex-1 py-3 text-slate-500 hover:text-slate-800";
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");
    title.textContent = "เข้าสู่ระบบ";
  }
}

export function openAuthModal(mode = "login") {
  initAuthModal();
  switchAuthTab(mode);
  const modal = document.getElementById("auth-modal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

export function closeAuthModal() {
  const modal = document.getElementById("auth-modal");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function sanitizeUrl(url, allowDataImage = false) {
  if (!url) return "";
  const trimmed = String(url).trim();
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
    return trimmed;
  }
  if (/^(https?:\/\/|assets\/)/i.test(trimmed)) {
    return trimmed;
  }
  return "";
}
