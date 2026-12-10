import {
  isDemoMode,
  isAdminUser,
  loginUser,
  logoutUser,
  registerUser,
  SITE_THEMES,
  getCachedSiteSettings,
  getSiteSettings,
  saveSiteSettings,
} from "./data-service.js";
import { getLang, setLang, t, applyStaticI18n } from "./i18n.js";

let activeSiteSettings = getCachedSiteSettings();

function injectThemeStyles() {
  if (document.getElementById("sgs-theme-styles")) return;
  const style = document.createElement("style");
  style.id = "sgs-theme-styles";
  style.textContent = `
    /* Cohesive Theme Presets */
    html[data-sgs-theme="earth-forest"] .sgs-hero-bg {
      background-image: linear-gradient(135deg, #064e3b 0%, #065f46 45%, #0f172a 100%) !important;
    }
    html[data-sgs-theme="earth-forest"] .sgs-page-banner {
      background-image: linear-gradient(90deg, #065f46 0%, #0f172a 100%) !important;
    }
    html[data-sgs-theme="earth-forest"] body {
      background-color: #f4faf7 !important;
    }

    html[data-sgs-theme="clean-ocean"] .sgs-hero-bg {
      background-image: linear-gradient(135deg, #0c4a6e 0%, #0369a1 45%, #0f172a 100%) !important;
    }
    html[data-sgs-theme="clean-ocean"] .sgs-page-banner {
      background-image: linear-gradient(90deg, #0369a1 0%, #0f172a 100%) !important;
    }
    html[data-sgs-theme="clean-ocean"] body {
      background-color: #f4f9fc !important;
    }

    html[data-sgs-theme="wosm-royal"] .sgs-hero-bg {
      background-image: linear-gradient(135deg, #3b0764 0%, #4D2A7B 50%, #1e1b4b 100%) !important;
    }
    html[data-sgs-theme="wosm-royal"] .sgs-page-banner {
      background-image: linear-gradient(90deg, #4D2A7B 0%, #1e1b4b 100%) !important;
    }
    html[data-sgs-theme="wosm-royal"] body {
      background-color: #f8f6fc !important;
    }

    /* Subtle Animations (when enabled) */
    @keyframes sgsSpinSlow {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes sgsFloat {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-6px); }
    }
    @keyframes sgsGlowPulse {
      0%, 100% { opacity: 0.25; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(1.06); }
    }
    @keyframes sgsFadeUp {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }

    html[data-sgs-anim="on"] .sgs-sun-spin {
      animation: sgsSpinSlow 24s linear infinite;
    }
    html[data-sgs-anim="on"] .sgs-float {
      animation: sgsFloat 4.5s ease-in-out infinite;
    }
    html[data-sgs-anim="on"] .sgs-glow-pulse {
      animation: sgsGlowPulse 5s ease-in-out infinite;
    }
    @keyframes sgsGradientShift {
      0%, 100% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
    }
    html[data-sgs-anim="on"] .sgs-hero-bg,
    html[data-sgs-anim="on"] .sgs-page-banner {
      background-size: 180% 180%;
      animation: sgsGradientShift 12s ease infinite;
    }
    html[data-sgs-anim="on"] .sgs-reveal-ready {
      opacity: 0;
      transform: translateY(16px);
      transition: opacity 0.55s ease-out, transform 0.55s ease-out;
    }
    html[data-sgs-anim="on"] .sgs-reveal-visible {
      opacity: 1;
      transform: translateY(0);
    }
    html[data-sgs-anim="on"] main article,
    html[data-sgs-anim="on"] main .rounded-2xl:not(.no-hover-lift) {
      transition: transform 0.25s ease, box-shadow 0.25s ease;
    }
    html[data-sgs-anim="on"] main article:hover,
    html[data-sgs-anim="on"] main .rounded-2xl:not(.no-hover-lift):hover {
      transform: translateY(-3px);
    }
    html[data-sgs-anim="on"] a,
    html[data-sgs-anim="on"] button {
      transition: transform 0.18s ease, background-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
    }
    html[data-sgs-anim="on"] a:active,
    html[data-sgs-anim="on"] button:active {
      transform: scale(0.97);
    }
  `;
  document.head.appendChild(style);
}

export function applySiteSettings(settings) {
  activeSiteSettings = { ...activeSiteSettings, ...settings };
  injectThemeStyles();
  document.documentElement.setAttribute("data-sgs-theme", activeSiteSettings.theme || "solar-amber");
  document.documentElement.setAttribute("data-sgs-anim", activeSiteSettings.animations ? "on" : "off");
  renderAnnouncementBar();
}

function renderAnnouncementBar() {
  let bar = document.getElementById("sgs-announcement-bar");
  const show = Boolean(activeSiteSettings.announcementActive && activeSiteSettings.announcement);
  if (!show) {
    if (bar) bar.remove();
    return;
  }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "sgs-announcement-bar";
    bar.className =
      "bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 text-xs sm:text-sm font-semibold py-2 px-4 text-center shadow-sm relative z-50";
    document.body.prepend(bar);
  }
  bar.textContent = `☀️ ${activeSiteSettings.announcement}`;
}

// Apply cached theme immediately and sync from Firestore
injectThemeStyles();
applySiteSettings(activeSiteSettings);
getSiteSettings().then((remote) => {
  applySiteSettings(remote);
});

// Global Scroll Reveal for sections, articles, and cards across all pages
function initScrollReveal() {
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("sgs-reveal-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -20px 0px" }
  );

  const observeTargets = () => {
    if (document.documentElement.getAttribute("data-sgs-anim") !== "on") return;
    document.querySelectorAll("main section, main article, main .rounded-2xl").forEach((el, idx) => {
      if (el.dataset.sgsObserved) return;
      el.dataset.sgsObserved = "1";
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95) {
        el.classList.add("sgs-reveal-visible");
      } else {
        el.style.transitionDelay = `${Math.min((idx % 4) * 60, 180)}ms`;
        el.classList.add("sgs-reveal-ready");
        observer.observe(el);
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observeTargets);
  } else {
    observeTargets();
  }

  const mo = new MutationObserver(() => observeTargets());
  if (document.body) {
    mo.observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener("DOMContentLoaded", () => mo.observe(document.body, { childList: true, subtree: true }));
  }
}
initScrollReveal();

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

  const demoBadge = isAdminUser(currentUser)
    ? isDemoMode()
      ? `<span title="กำลังทำงานในโหมดทดสอบ (LocalStorage) — ใส่ค่าใน js/firebase-config.js เพื่อเชื่อมต่อ Firebase จริง" class="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap">Demo Mode</span>`
      : `<span class="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap">Firebase Connected</span>`
    : "";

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
          <a href="learn.html" class="${linkClass("learn")}">${t("บทเรียน", "Lessons")}</a>
          <a href="manuals.html" class="${linkClass("manuals")}">${t("คู่มือ PDF", "Manuals")}</a>
          <a href="journal.html" class="${linkClass("journal")}">${t("จดหมายข่าว", "Newsletters")}</a>
          <a href="songs.html" class="${linkClass("songs")}">${t("เพลง SGS TH", "SGS TH Songs")}</a>
          <a href="activities.html" class="${linkClass("activities")}">${t("กิจกรรม", "Activities")}</a>
          ${
            currentUser?.profile?.certificateId
              ? `<a href="certificate.html?id=${encodeURIComponent(
                  currentUser.profile.certificateId
                )}" class="${linkClass("certificate")}">${t("ใบประกาศ", "Certificate")}</a>`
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
        <a href="journal.html" class="${linkClass("journal")}">${t("จดหมายข่าว", "News")}</a>
        <a href="songs.html" class="${linkClass("songs")}">${t("เพลง SGS TH", "Songs")}</a>
        <a href="activities.html" class="${linkClass("activities")}">${t("กิจกรรม", "Activities")}</a>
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

  renderAdminThemeFab(currentUser);
}

export function renderFooter() {
  const footerEl = document.getElementById("footer-root");
  if (!footerEl) return;
  footerEl.innerHTML = `
    <footer class="bg-slate-900 text-slate-300 mt-10 border-t border-slate-800">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div class="space-y-2">
          <div class="flex items-center gap-2 text-white font-bold text-base">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-amber-400"></span>
            Scouts Go Solar (SGS)
          </div>
          <p class="text-xs text-slate-400 leading-relaxed">
            ${t(
              "บทเรียนออนไลน์ด้านพลังงานแสงอาทิตย์สำหรับลูกเสือ อ้างอิงคู่มือ <strong>Scouts Go Solar Handbook</strong> (WOSM & Solafrica) ภายใต้โครงการ Earth Tribe",
              "Online solar energy learning platform for Scouts, based on the <strong>Scouts Go Solar Handbook</strong> (WOSM & Solafrica) under Earth Tribe."
            )}
          </p>
        </div>
        <div>
          <h3 class="text-white font-semibold mb-2 text-xs uppercase tracking-wider">${t("เมนูหลัก", "Quick Links")}</h3>
          <ul class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            <li><a href="index.html" class="hover:text-amber-400 transition">${t("หน้าแรก", "Home")}</a></li>
            <li><a href="learn.html" class="hover:text-amber-400 transition">${t("บทเรียน & สอบ", "Lessons & Quiz")}</a></li>
            <li><a href="manuals.html" class="hover:text-amber-400 transition">${t("คู่มือ PDF", "PDF Manuals")}</a></li>
            <li><a href="journal.html" class="hover:text-amber-400 transition">${t("จดหมายข่าว", "Newsletters")}</a></li>
            <li><a href="songs.html" class="hover:text-amber-400 transition">${t("เพลง SGS TH", "SGS TH Songs")}</a></li>
            <li><a href="activities.html" class="hover:text-amber-400 transition">${t("คลังกิจกรรม", "Activities")}</a></li>
            <li class="col-span-2"><a href="verify.html" class="hover:text-amber-400 transition text-amber-300">${t("ตรวจสอบใบประกาศ →", "Verify Certificate →")}</a></li>
          </ul>
        </div>
        <div class="space-y-2.5">
          <div class="flex flex-wrap gap-1.5 text-[11px]">
            <span class="px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">${t("SDG 7: พลังงานสะอาด", "SDG 7: Clean Energy")}</span>
            <span class="px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">${t("SDG 13: โลกร้อน", "SDG 13: Climate")}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex items-center gap-2.5 bg-white/95 px-2.5 py-1 rounded-lg">
              <img src="assets/earth-tribe.png" alt="Earth Tribe" class="h-5 object-contain" />
              <span class="h-3.5 w-px bg-slate-200"></span>
              <img src="assets/scouts-for-sdgs.png" alt="Scouts for SDGs" class="h-3.5 object-contain" />
            </div>
            <a href="https://www.facebook.com/SgSTHAI" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1877F2]/25 hover:bg-[#1877F2]/40 border border-[#1877F2]/40 text-sky-200 text-xs font-semibold transition">
              <svg class="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"/></svg>
              <span>SgSTHAI ↗</span>
            </a>
          </div>
        </div>
      </div>
      <div class="border-t border-slate-800 py-3 px-4 text-center text-[11px] text-slate-400">
        <span>Scouts Go Solar • ${t("พัฒนาโดย:", "Developed by:")} <strong class="text-amber-400">Acting LT.Phichainarong Suwanmayura RTN.</strong> • ${t("Scouts Go Solar Ambassador Thailand (คนที่ 4 จาก 5 คนในประเทศไทย)", "Scouts Go Solar Ambassador Thailand (#4 of 5 in Thailand)")}</span>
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
  if (/^(https?:\/\/|assets\/|songs\/)/i.test(trimmed)) {
    return trimmed;
  }
  return "";
}

// ---------- Admin Theme & Effects Control ----------
function renderAdminThemeFab(currentUser) {
  const existing = document.getElementById("sgs-admin-theme-fab");
  if (!isAdminUser(currentUser)) {
    if (existing) existing.remove();
    return;
  }
  if (existing) return;

  const fab = document.createElement("button");
  fab.id = "sgs-admin-theme-fab";
  fab.type = "button";
  fab.className =
    "fixed bottom-5 right-5 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900/95 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-xl border border-amber-400/50 backdrop-blur transition";
  fab.innerHTML = `<span>🎨</span><span>${t("ธีม & ลูกเล่น (Admin)", "Theme & Effects")}</span>`;
  fab.addEventListener("click", openThemeModal);
  document.body.appendChild(fab);
}

function initThemeModal() {
  if (document.getElementById("sgs-theme-modal")) return;
  const themeCards = Object.values(SITE_THEMES)
    .map(
      (th) => `
      <label class="cursor-pointer block">
        <input type="radio" name="sgsTheme" value="${th.id}" class="sr-only peer" />
        <div class="p-3 rounded-xl border-2 border-slate-200 peer-checked:border-amber-500 peer-checked:bg-amber-50/50 hover:border-slate-300 transition space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold text-xs sm:text-sm text-slate-900">${escapeHtml(th.name)}</span>
            <div class="flex items-center gap-1">
              ${th.swatches.map((c) => `<span class="w-3.5 h-3.5 rounded-full border border-black/10" style="background:${c}"></span>`).join("")}
            </div>
          </div>
          <p class="text-[11px] text-slate-500 leading-snug">${escapeHtml(th.desc)}</p>
        </div>
      </label>
    `
    )
    .join("");

  const wrapper = document.createElement("div");
  wrapper.id = "sgs-theme-modal";
  wrapper.className =
    "fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto";
  wrapper.innerHTML = `
    <div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 my-8">
      <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
        <h3 class="font-bold text-base sm:text-lg">🎨 ปรับแต่งธีมและลูกเล่นหน้าเว็บ (Admin)</h3>
        <button id="sgs-theme-close" class="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center text-xl">&times;</button>
      </div>
      <form id="sgs-theme-form" class="p-6 space-y-5">
        <div class="space-y-2">
          <div class="text-xs font-bold text-slate-700 uppercase tracking-wider">1. เลือกชุดธีมคุมโทนทั้งเว็บ</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${themeCards}
          </div>
        </div>

        <label class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
          <div>
            <div class="text-sm font-bold text-slate-800">เปิดใช้งานภาพเคลื่อนไหว & ไอคอนขยับ</div>
            <div class="text-xs text-slate-500">หมุนไอคอนดวงอาทิตย์, แสงออร่า และการเลื่อนขึ้นนุ่มนวล</div>
          </div>
          <input type="checkbox" name="animations" class="w-5 h-5 accent-amber-500 rounded" />
        </label>

        <div class="space-y-2 p-3.5 rounded-xl bg-amber-50/60 border border-amber-200">
          <label class="flex items-center justify-between cursor-pointer">
            <span class="text-sm font-bold text-slate-800">แสดงแถบประกาศด้านบนสุดของเว็บ</span>
            <input type="checkbox" name="announcementActive" class="w-5 h-5 accent-amber-500 rounded" />
          </label>
          <input type="text" name="announcement" maxlength="200" placeholder="เช่น ☀️ เปิดรับสมัครค่าย Scouts Go Solar ประจำปี..." class="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-xs sm:text-sm outline-none focus:ring-2 focus:ring-amber-400" />
        </div>

        <div id="sgs-theme-status" class="hidden text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5"></div>

        <div class="flex items-center justify-end gap-2 pt-1">
          <button type="button" id="sgs-theme-cancel" class="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100">ปิด</button>
          <button type="submit" class="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold shadow-sm transition">บันทึกใช้ทั้งเว็บ</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(wrapper);

  const close = () => {
    wrapper.classList.add("hidden");
    wrapper.classList.remove("flex");
  };
  document.getElementById("sgs-theme-close").addEventListener("click", close);
  document.getElementById("sgs-theme-cancel").addEventListener("click", close);

  const form = document.getElementById("sgs-theme-form");
  form.addEventListener("change", () => {
    const fd = new FormData(form);
    applySiteSettings({
      theme: fd.get("sgsTheme") || "solar-amber",
      animations: form.elements.animations.checked,
      announcementActive: form.elements.announcementActive.checked,
      announcement: fd.get("announcement") || "",
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const statusEl = document.getElementById("sgs-theme-status");
    const fd = new FormData(form);
    try {
      const saved = await saveSiteSettings({
        theme: fd.get("sgsTheme") || "solar-amber",
        animations: form.elements.animations.checked,
        announcementActive: form.elements.announcementActive.checked,
        announcement: fd.get("announcement") || "",
      });
      applySiteSettings(saved);
      statusEl.textContent = "บันทึกการตั้งค่าธีมลงระบบเรียบร้อยแล้ว!";
      statusEl.className = "text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5";
      statusEl.classList.remove("hidden");
    } catch (err) {
      statusEl.textContent = "บันทึกไม่สำเร็จ (กรุณาตรวจสอบว่าอัปเดต firestore.rules แล้ว): " + err.message;
      statusEl.className = "text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5";
      statusEl.classList.remove("hidden");
    }
  });
}

export function openThemeModal() {
  initThemeModal();
  const modal = document.getElementById("sgs-theme-modal");
  const form = document.getElementById("sgs-theme-form");
  const radio = form.querySelector(`input[name="sgsTheme"][value="${activeSiteSettings.theme}"]`);
  if (radio) radio.checked = true;
  form.elements.animations.checked = Boolean(activeSiteSettings.animations);
  form.elements.announcementActive.checked = Boolean(activeSiteSettings.announcementActive);
  form.elements.announcement.value = activeSiteSettings.announcement || "";
  document.getElementById("sgs-theme-status").classList.add("hidden");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}
