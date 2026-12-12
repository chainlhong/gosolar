import {
  isDemoMode,
  isAdminUser,
  loginUser,
  logoutUser,
  resetUserPassword,
  registerUser,
  updateUserProfile,
  trackAndGetVisitorCount,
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
    html, body {
      overflow-x: hidden;
      max-width: 100%;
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
      "no-print bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 text-xs sm:text-sm font-semibold py-2 px-4 text-center shadow-sm relative z-50";
    document.body.prepend(bar);
  }
  bar.textContent = `☀️ ${activeSiteSettings.announcement}`;
}

// Apply cached theme immediately and sync from Firestore
injectThemeStyles();
applySiteSettings(activeSiteSettings);
if (!document.querySelector('link[rel="icon"]')) {
  const fav = document.createElement("link");
  fav.rel = "icon";
  fav.type = "image/png";
  fav.href = "assets/sgs-badge.png";
  document.head.appendChild(fav);
  const apple = document.createElement("link");
  apple.rel = "apple-touch-icon";
  apple.href = "assets/sgs-badge.png";
  document.head.appendChild(apple);
}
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

function getAvatarInitials(profile, email) {
  let raw = (profile?.fullNameEn || profile?.fullNameTh || profile?.fullName || email || "SG").trim();
  // Strip common Thai/English titles, ranks, and prefixes so initials come from actual first & last name
  raw = raw
    .replace(/^(?:acting\s+lt\.?|acting\s+sub-?lt\.?|acting|sub-?lt\.?|lt\.?|capt\.?|col\.?|gen\.?|mr\.?|mrs\.?|ms\.?|miss|dr\.?|prof\.?)\s+/gi, "")
    .replace(/^(?:ว่าที่ร้อยตรี|ว่าที่เรือเอก|ว่าที่เรือโท|ว่าที่เรือตรี|ร้อยเอก|ร้อยโท|ร้อยตรี|เรือเอก|เรือโท|เรือตรี|เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.|นางสาว|น\.ส\.|นาย|นาง|ดร\.)\s*/g, "")
    .trim();
  const words = raw.split(/\s+/).filter((w) => !/^(?:rtn\.?|jr\.?|sr\.?)$/i.test(w));
  const pickChar = (w) => {
    const clean = w.replace(/^[\u0E40-\u0E44]/, "");
    return (clean.charAt(0) || w.charAt(0) || "").toUpperCase();
  };
  if (words.length >= 2) {
    return `${pickChar(words[0])}${pickChar(words[words.length - 1])}`;
  }
  return (words[0] || raw).slice(0, 2).toUpperCase();
}

export function renderNavbar(activePage, currentUser) {
  const navEl = document.getElementById("navbar-root");
  if (!navEl) return;
  const existingGt = document.getElementById("google_translate_element");
  if (existingGt && existingGt.parentElement) {
    existingGt.parentElement.removeChild(existingGt);
  }

  const linkClass = (page) =>
    page === activePage
      ? "px-2.5 py-1.5 rounded-lg text-sm font-semibold bg-amber-500/15 text-amber-700 whitespace-nowrap"
      : "px-2.5 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-amber-700 hover:bg-amber-50 transition whitespace-nowrap";

  const demoBadge = isAdminUser(currentUser)
    ? `${
        isDemoMode()
          ? `<span title="กำลังทำงานในโหมดทดสอบ (LocalStorage) — ใส่ค่าใน js/firebase-config.js เพื่อเชื่อมต่อ Firebase จริง" class="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap">Demo Mode</span>`
          : `<span class="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap">Firebase Connected</span>`
      }<a href="admin.html" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#4D2A7B] hover:bg-purple-900 text-white transition whitespace-nowrap shadow-sm">📊 ${t("ผู้เรียน", "Admin")}</a>`
    : "";

  const lang = getLang();
  const langToggleBtn = `
    <div id="sgs-lang-wrap" class="notranslate relative inline-flex items-center gap-1">
      <div class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
        <button type="button" data-set-lang="th" class="px-2 py-1 rounded-md transition ${
          lang === "th" ? "bg-white text-amber-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
        }">TH</button>
        <button type="button" data-set-lang="en" class="px-2 py-1 rounded-md transition ${
          lang === "en" ? "bg-white text-amber-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
        }">EN</button>
      </div>
      <button type="button" id="sgs-gt-toggle" title="Auto Translate (100+ languages)" aria-label="Auto Translate (100+ languages)" class="px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-100 hover:bg-slate-200 text-xs leading-none transition">
        🌐
      </button>
      <div id="sgs-gt-popover" class="hidden absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-50 space-y-1.5">
        <div class="text-[11px] font-bold text-slate-700">🌐 Translate (100+ languages)</div>
        <div id="sgs-gt-slot"></div>
      </div>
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
        <button type="button" id="nav-profile-edit-btn" title="${escapeHtml(
          `${currentUser.profile?.fullName || currentUser.email} • ${currentUser.profile?.scoutUnit || ""} (${t("คลิกเพื่อแก้ไขโปรไฟล์", "Click to edit profile")})`
        )}" class="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br from-[#4D2A7B] to-purple-700 text-white text-xs font-bold ring-2 ring-amber-400/80 hover:ring-amber-500 hover:scale-105 transition shadow-sm shrink-0">
          <span>${escapeHtml(getAvatarInitials(currentUser.profile, currentUser.email))}</span>
          <span class="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-amber-400 text-slate-900 text-[8px] flex items-center justify-center border border-white shadow-xs" aria-hidden="true">✎</span>
        </button>
        <button id="nav-logout-btn" class="px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 transition whitespace-nowrap">
          ${t("ออกจากระบบ", "Logout")}
        </button>
      </div>
    `
    : `
      <div class="flex items-center gap-1 sm:gap-2 shrink-0">
        ${langToggleBtn}
        <button data-open-auth="login" class="px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition whitespace-nowrap">
          ${t("เข้าสู่ระบบ", "Login")}
        </button>
        <button data-open-auth="register" class="px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-sm font-semibold bg-amber-500 text-white hover:bg-amber-600 transition shadow-sm whitespace-nowrap">
          ${t("ลงทะเบียน", "Register")}
        </button>
      </div>
    `;

  navEl.innerHTML = `
    <header class="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
      <div class="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <a href="index.html" class="flex items-center gap-1.5 sm:gap-2 group min-w-0">
            <img src="assets/sgs-badge.png" alt="Scouts Go Solar" class="w-8 h-8 sm:w-9 sm:h-9 object-contain group-hover:scale-105 transition shrink-0" />
            <div class="min-w-0">
              <div class="text-xs sm:text-base font-bold text-slate-900 leading-none truncate">Scouts Go Solar</div>
              <div class="text-[10px] sm:text-[11px] text-slate-500 leading-tight truncate">Earth Tribe • WOSM × Solafrica</div>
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
      <div class="md:hidden border-t border-slate-100 px-2 py-1.5 flex flex-wrap items-center justify-center gap-1 bg-slate-50/80 text-xs">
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
      const targetLang = btn.getAttribute("data-set-lang");
      setLang(targetLang);
      const hadGtCookie = /(?:^|;\s*)googtrans=/.test(document.cookie);
      const gtActive =
        hadGtCookie ||
        document.documentElement.classList.contains("translated-ltr") ||
        document.documentElement.classList.contains("translated-rtl");
      // Clear googtrans cookie on all possible domain levels (e.g. .sgs.sgcthailand.com and .sgcthailand.com)
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      const hostParts = window.location.hostname.split(".").filter(Boolean);
      for (let i = 0; i < hostParts.length - 1; i++) {
        const d = hostParts.slice(i).join(".");
        document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${d};`;
        document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${d};`;
      }
      if (gtActive) {
        window.location.reload();
        return;
      }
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

  const profileEditBtn = document.getElementById("nav-profile-edit-btn");
  if (profileEditBtn && currentUser) {
    profileEditBtn.addEventListener("click", () => {
      openProfileModal(activePage, currentUser);
    });
  }

  document.querySelectorAll("[data-open-auth]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openAuthModal(btn.getAttribute("data-open-auth"));
    });
  });

  ensureGoogleTranslateWidget(existingGt);

  const gtToggleBtn = document.getElementById("sgs-gt-toggle");
  const gtPopover = document.getElementById("sgs-gt-popover");
  if (gtToggleBtn && gtPopover) {
    gtToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      gtPopover.classList.toggle("hidden");
    });
    if (!window.__sgsGtOutsideBound) {
      window.__sgsGtOutsideBound = true;
      document.addEventListener("click", (ev) => {
        const pop = document.getElementById("sgs-gt-popover");
        const wrap = document.getElementById("sgs-lang-wrap");
        if (pop && wrap && !wrap.contains(ev.target)) {
          pop.classList.add("hidden");
        }
      });
    }
  }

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
            <span class="px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">${t("SDG 13: รับมือโลกร้อน", "SDG 13: Climate Action")}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex flex-wrap items-center gap-2.5 bg-white/95 px-2.5 py-1 rounded-lg">
              <img src="assets/scouts-for-sdgs.png" alt="Scouts for SDGs" class="h-3.5 object-contain" />
              <span class="h-3.5 w-px bg-slate-200"></span>
              <img src="assets/earth-tribe.png" alt="Earth Tribe" class="h-5 object-contain" />
              <span class="h-3.5 w-px bg-slate-200"></span>
              <img src="assets/solafrica-logo.svg" alt="Solafrica" class="h-3.5 object-contain" />
            </div>
            <a href="https://www.facebook.com/SgSTHAI" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1877F2]/25 hover:bg-[#1877F2]/40 border border-[#1877F2]/40 text-sky-200 text-xs font-semibold transition">
              <svg class="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"/></svg>
              <span>SgSTHAI ↗</span>
            </a>
          </div>
        </div>
      </div>
      <div class="border-t border-slate-800 py-3 px-4 text-center text-[11px] text-slate-400 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-4">
        <span>Scouts Go Solar • ${t("พัฒนาโดย:", "Developed by:")} <strong class="text-amber-400">Acting LT.Phichainarong Suwanmayura RTN.</strong> • ${t("Scouts Go Solar Ambassador Thailand (คนที่ 4 จาก 5 คนในประเทศไทย)", "Scouts Go Solar Ambassador Thailand (#4 of 5 in Thailand)")}</span>
        <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
          👁️ ${t("ผู้เข้าชม:", "Visitors:")} <strong id="sgs-visitor-count" class="text-amber-300">...</strong>
        </span>
      </div>
    </footer>
  `;
  trackAndGetVisitorCount()
    .then((cnt) => {
      const el = document.getElementById("sgs-visitor-count");
      if (el) el.textContent = cnt != null ? Number(cnt).toLocaleString() : "-";
    })
    .catch(() => {});
}

function ensureGoogleTranslateWidget(preservedGt = null) {
  if (!document.getElementById("sgs-gt-styles")) {
    const style = document.createElement("style");
    style.id = "sgs-gt-styles";
    style.textContent = `
      .goog-te-banner-frame.skiptranslate,
      .VIpgJd-ZVi9od-ORHb-OEVmcd { display: none !important; }
      body { top: 0px !important; }
      #google_translate_element .goog-te-gadget { font-size: 0 !important; color: transparent !important; }
      #google_translate_element .goog-te-gadget .goog-te-combo {
        width: 100% !important;
        font-size: 12px !important;
        color: #1e293b !important;
        background: #f8fafc !important;
        border: 1px solid #cbd5e1 !important;
        border-radius: 8px !important;
        padding: 6px 8px !important;
        margin: 0 !important;
        outline: none !important;
      }
      #google_translate_element .goog-logo-link,
      #google_translate_element .goog-te-gadget span { display: none !important; }
    `;
    document.head.appendChild(style);
  }

  let gtContainer = preservedGt || document.getElementById("google_translate_element");
  if (!gtContainer) {
    gtContainer = document.createElement("div");
    gtContainer.id = "google_translate_element";
    gtContainer.className = "notranslate inline-block";
  }
  const slot = document.getElementById("sgs-gt-slot");
  if (slot && gtContainer.parentElement !== slot) {
    slot.appendChild(gtContainer);
  }

  const normalizeComboLabel = () => {
    const combo = gtContainer.querySelector(".goog-te-combo");
    if (combo && combo.options?.[0] && !combo.options[0].value) {
      combo.options[0].text = "Select Language...";
    }
  };

  const initFn = () => {
    if (!gtContainer.children.length && window.google?.translate?.TranslateElement) {
      new window.google.translate.TranslateElement(
        { pageLanguage: "th", autoDisplay: false },
        "google_translate_element"
      );
      setTimeout(normalizeComboLabel, 300);
      setTimeout(normalizeComboLabel, 1000);
    } else {
      normalizeComboLabel();
    }
  };
  window.sgsGoogleTranslateInit = initFn;
  if (window.google?.translate?.TranslateElement) {
    initFn();
  } else if (!document.getElementById("sgs-gt-script")) {
    const script = document.createElement("script");
    script.id = "sgs-gt-script";
    script.src = "https://translate.google.com/translate_a/element.js?cb=sgsGoogleTranslateInit&hl=en";
    script.async = true;
    document.body.appendChild(script);
  }
}

const THAI_NAME_PREFIXES = ["เด็กชาย", "เด็กหญิง", "นาย", "นางสาว", "นาง", "ว่าที่ร้อยตรี"];

const SCOUT_LEVEL_EN_MAP = {
  "ลูกเสือสำรอง": "Cub Scout",
  "ลูกเสือสามัญ": "Scout",
  "ลูกเสือสามัญรุ่นใหญ่": "Senior Scout",
  "ลูกเสือวิสามัญ": "Rover Scout",
  "ผู้บังคับบัญชาลูกเสือ": "Scout Leader",
  "บุคคลทั่วไป": "General Public",
  "ลูกเสือ/เนตรนารี": "Scout",
};

export function translateScoutLevel(level, lang = "th") {
  if (!level) return "";
  return lang === "en" ? SCOUT_LEVEL_EN_MAP[level] || level : level;
}

function renderOrgFieldsHtml() {
  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">${t("ประเภทลูกเสือ", "Scout Section")}</label>
        <select name="scoutLevel" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-amber-400 outline-none">
          <option value="ลูกเสือสำรอง">${t("ลูกเสือสำรอง", "Cub Scout")}</option>
          <option value="ลูกเสือสามัญ" selected>${t("ลูกเสือสามัญ", "Scout")}</option>
          <option value="ลูกเสือสามัญรุ่นใหญ่">${t("ลูกเสือสามัญรุ่นใหญ่", "Senior Scout")}</option>
          <option value="ลูกเสือวิสามัญ">${t("ลูกเสือวิสามัญ", "Rover Scout")}</option>
          <option value="ผู้บังคับบัญชาลูกเสือ">${t("ผู้บังคับบัญชาลูกเสือ", "Scout Leader")}</option>
          <option value="บุคคลทั่วไป">${t("บุคคลทั่วไป", "General Public")}</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">${t("จังหวัด (ภาษาไทย)", "Province / City (Local)")}</label>
        <input type="text" name="province" placeholder="${t("เช่น ปทุมธานี", "e.g. Pathum Thani")}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
      </div>
    </div>
    <div>
      <label class="block text-xs font-semibold text-slate-700 mb-1">${t("กองลูกเสือ / โรงเรียน / หน่วยงาน (ภาษาไทย)", "Scout Unit / School (Local)")}</label>
      <input type="text" name="scoutUnit" placeholder="${t("เช่น กองลูกเสือโรงเรียน...", "e.g. School Scout Troop...")}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">${t("โรงเรียน/หน่วยงาน (อังกฤษ - ถ้ามี)", "School / Unit (EN - Optional)")}</label>
        <input type="text" name="scoutUnitEn" placeholder="e.g. Suankularb School" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">${t("จังหวัด/ประเทศ (อังกฤษ - ถ้ามี)", "Province / Country (EN - Optional)")}</label>
        <input type="text" name="provinceEn" placeholder="e.g. Pathum Thani" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
      </div>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">${t("เบอร์โทรติดต่อ (ไม่บังคับ)", "Phone (Optional)")}</label>
        <input type="tel" name="phone" autocomplete="off" placeholder="08x-xxx-xxxx" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">${t("LINE ID (ไม่บังคับ)", "LINE ID (Optional)")}</label>
        <input type="text" name="lineId" autocomplete="off" placeholder="@lineid" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
      </div>
    </div>
  `;
}

function renderNameFieldsHtml() {
  const options = THAI_NAME_PREFIXES.map((p) => `<option value="${p}">${p}</option>`).join("");
  return `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">${t("คำนำหน้า (ไทย) *", "Title (TH) *")}</label>
        <select name="titleTh" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-amber-400 outline-none">
          ${options}
          <option value="__other__">${t("อื่น ๆ (ระบุ)", "Other")}</option>
        </select>
        <input type="text" name="customTitleTh" placeholder="${t("ระบุคำนำหน้า", "Custom title")}" class="hidden mt-1.5 w-full px-3 py-1.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
      </div>
      <div class="sm:col-span-2">
        <label class="block text-xs font-semibold text-slate-700 mb-1">${t("ชื่อ - นามสกุล (ภาษาไทย) *", "Full Name (Thai) *")}</label>
        <input type="text" name="fullNameTh" required placeholder="${t("เช่น รักโลก แสงอาทิตย์", "e.g. Raklok Saengarthit")}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
      </div>
    </div>
    <div>
      <label class="block text-xs font-semibold text-slate-700 mb-1">${t("ชื่อ - นามสกุล (ภาษาอังกฤษสำหรับเกียรติบัตร EN) *", "Full Name (English for EN Certificate) *")}</label>
      <input type="text" name="fullNameEn" required placeholder="e.g. Mr. Raklok Saengarthit" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
    </div>
  `;
}

function wirePrefixSelector(formEl) {
  const selectEl = formEl?.elements?.titleTh;
  const customEl = formEl?.elements?.customTitleTh;
  if (!selectEl || !customEl) return;
  const sync = () => {
    const isOther = selectEl.value === "__other__";
    customEl.classList.toggle("hidden", !isOther);
    customEl.required = isOther;
  };
  selectEl.addEventListener("change", sync);
  sync();
}

function extractNameFields(fd) {
  const selectedTitle = (fd.get("titleTh") || "").toString().trim();
  const customTitle = (fd.get("customTitleTh") || "").toString().trim();
  const titleTh = selectedTitle === "__other__" ? customTitle : selectedTitle;
  const fullNameTh = (fd.get("fullNameTh") || "").toString().trim();
  const fullNameEn = (fd.get("fullNameEn") || "").toString().trim();
  return { titleTh, fullNameTh, fullNameEn };
}

function populateNameFields(formEl, profile) {
  const selectEl = formEl.elements.titleTh;
  const customEl = formEl.elements.customTitleTh;
  const nameThEl = formEl.elements.fullNameTh;
  const nameEnEl = formEl.elements.fullNameEn;

  let titleTh = (profile.titleTh || "").trim();
  let fullNameTh = (profile.fullNameTh || "").trim();

  if (!fullNameTh && profile.fullName) {
    const raw = profile.fullName.trim();
    const matched = THAI_NAME_PREFIXES.find((p) => raw.startsWith(p + " ") || raw.startsWith(p));
    if (matched) {
      titleTh = matched;
      fullNameTh = raw.slice(matched.length).trim();
    } else {
      fullNameTh = raw;
    }
  }

  if (titleTh && THAI_NAME_PREFIXES.includes(titleTh)) {
    selectEl.value = titleTh;
    customEl.value = "";
  } else if (titleTh) {
    selectEl.value = "__other__";
    customEl.value = titleTh;
  } else {
    selectEl.value = THAI_NAME_PREFIXES[0];
    customEl.value = "";
  }
  selectEl.dispatchEvent(new Event("change"));
  nameThEl.value = fullNameTh;
  nameEnEl.value = profile.fullNameEn || "";
}

let authModalLang = null;

export function initAuthModal(forceRebuild = false) {
  const existing = document.getElementById("auth-modal");
  if (existing) {
    if (!forceRebuild && authModalLang === getLang()) return;
    existing.remove();
  }
  authModalLang = getLang();

  const eyeOpenSvg = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const eyeOffSvg = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18M10.584 10.587a2 2 0 002.828 2.83M9.363 5.365A9.466 9.466 0 0112 5c4.478 0 8.268 2.943 9.542 7a9.78 9.78 0 01-2.054 3.492M6.228 6.228A9.78 9.78 0 002.458 12c1.274 4.057 5.064 7 9.542 7 1.65 0 3.21-.397 4.596-1.104"/></svg>`;
  const renderPasswordField = (placeholder, padClass = "py-2.5", autocomplete = "current-password") => `
    <div class="relative">
      <input type="password" name="password" autocomplete="${autocomplete}" required minlength="6" placeholder="${placeholder}" class="w-full pl-3.5 pr-10 ${padClass} rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none" />
      <button type="button" data-toggle-password aria-label="${t("แสดงหรือซ่อนรหัสผ่าน", "Show or hide password")}" title="${t("แสดง/ซ่อนรหัสผ่าน", "Show/Hide password")}" class="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-700 transition">
        ${eyeOpenSvg}
      </button>
    </div>
  `;

  const modalHtml = `
    <div id="auth-modal" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 my-8">
        <div class="px-6 py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center justify-between">
          <div>
            <h2 id="auth-modal-title" class="font-bold text-lg">${t("เข้าสู่ระบบ", "Login")}</h2>
            <p class="text-xs text-amber-100">${t("Scouts Go Solar • ระบบเรียนรู้และออกใบประกาศ", "Scouts Go Solar • Learning & Certificate Portal")}</p>
          </div>
          <button id="auth-close-btn" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center transition text-xl leading-none">&times;</button>
        </div>

        <div class="flex border-b border-slate-200 text-sm font-semibold">
          <button id="tab-login" class="flex-1 py-3 text-amber-600 border-b-2 border-amber-500">${t("เข้าสู่ระบบ", "Login")}</button>
          <button id="tab-register" class="flex-1 py-3 text-slate-500 hover:text-slate-800">${t("ลงทะเบียนใหม่", "Register")}</button>
        </div>

        <div class="p-6">
          <div id="auth-error" class="hidden mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs"></div>
          <div id="auth-success" class="hidden mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs"></div>

          <!-- Login Form -->
          <form id="login-form" class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">${t("อีเมล", "Email")}</label>
              <input type="email" name="email" autocomplete="username" required placeholder="scout@example.com" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none" />
            </div>
            <div>
              <div class="flex items-center justify-between mb-1">
                <label class="block text-xs font-semibold text-slate-700">${t("รหัสผ่าน", "Password")}</label>
                <button type="button" id="forgot-password-btn" class="text-xs font-semibold text-amber-600 hover:text-amber-700 hover:underline">
                  ${t("ลืมรหัสผ่าน?", "Forgot password?")}
                </button>
              </div>
              ${renderPasswordField(t("อย่างน้อย 6 ตัวอักษร", "At least 6 characters"), "py-2.5", "current-password")}
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition shadow-sm">
              ${t("เข้าสู่ระบบ", "Login")}
            </button>
          </form>

          <!-- Register Form -->
          <form id="register-form" autocomplete="off" class="space-y-3.5 hidden">
            ${renderNameFieldsHtml()}
            ${renderOrgFieldsHtml()}
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">${t("อีเมล *", "Email *")}</label>
              <input type="email" name="email" autocomplete="off" required placeholder="scout@example.com" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-400 outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">${t("รหัสผ่าน (อย่างน้อย 6 ตัวอักษร) *", "Password (at least 6 characters) *")}</label>
              ${renderPasswordField("••••••", "py-2", "new-password")}
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition shadow-sm">
              ${t("ลงทะเบียนและเริ่มเรียน", "Register & Start Learning")}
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
  const successBox = document.getElementById("auth-success");
  const forgotBtn = document.getElementById("forgot-password-btn");
  wirePrefixSelector(registerForm);

  modal.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = btn.parentElement?.querySelector("input");
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.innerHTML = show ? eyeOffSvg : eyeOpenSvg;
    });
  });

  const showError = (msg) => {
    successBox.classList.add("hidden");
    errorBox.textContent = msg;
    errorBox.classList.remove("hidden");
  };
  const showSuccess = (msg) => {
    errorBox.classList.add("hidden");
    successBox.textContent = msg;
    successBox.classList.remove("hidden");
  };
  const clearError = () => {
    errorBox.classList.add("hidden");
    successBox.classList.add("hidden");
  };

  if (forgotBtn) {
    forgotBtn.addEventListener("click", async () => {
      clearError();
      const email = (loginForm.elements.email.value || "").trim();
      if (!email) {
        showError("กรุณากรอกอีเมลของคุณในช่องด้านบนก่อนกด \"ลืมรหัสผ่าน?\"");
        loginForm.elements.email.focus();
        return;
      }
      forgotBtn.disabled = true;
      const prevText = forgotBtn.textContent;
      forgotBtn.textContent = "กำลังส่ง...";
      try {
        await resetUserPassword(email);
        showSuccess(`ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ${email} แล้ว (โปรดเช็กในกล่องจดหมาย หรือ Spam/Junk)`);
      } catch (err) {
        showError(err.message || "ไม่สามารถส่งอีเมลรีเซ็ตรหัสผ่านได้");
      } finally {
        forgotBtn.disabled = false;
        forgotBtn.textContent = prevText;
      }
    });
  }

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
      const { titleTh, fullNameTh, fullNameEn } = extractNameFields(fd);
      await registerUser({
        email: fd.get("email"),
        password: fd.get("password"),
        titleTh,
        fullNameTh,
        fullNameEn,
        scoutLevel: fd.get("scoutLevel"),
        province: fd.get("province"),
        provinceEn: fd.get("provinceEn"),
        scoutUnit: fd.get("scoutUnit"),
        scoutUnitEn: fd.get("scoutUnitEn"),
        phone: fd.get("phone"),
        lineId: fd.get("lineId"),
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
    title.textContent = t("ลงทะเบียนผู้เรียนใหม่", "Create Learner Account");
  } else {
    tabLogin.className = "flex-1 py-3 text-amber-600 border-b-2 border-amber-500";
    tabRegister.className = "flex-1 py-3 text-slate-500 hover:text-slate-800";
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");
    title.textContent = t("เข้าสู่ระบบ", "Login");
  }
}

export function openAuthModal(mode = "login") {
  initAuthModal(authModalLang !== getLang());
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
    "no-print fixed bottom-5 right-5 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900/95 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-xl border border-amber-400/50 backdrop-blur transition";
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

        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div class="flex flex-wrap items-center gap-2">
            <a href="admin.html" class="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition">
              📊 แดชบอร์ดผู้เรียน
            </a>
            <a href="certificate.html?preview=1" class="px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-[#4D2A7B] text-xs font-bold transition">
              🎓 ตัวอย่างเกียรติบัตร
            </a>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" id="sgs-theme-cancel" class="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100">ปิด</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold shadow-sm transition">บันทึกใช้ทั้งเว็บ</button>
          </div>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(wrapper);
  wirePrefixSelector(document.getElementById("sgs-profile-form"));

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

// ---------- User Profile Edit Modal ----------
let profileModalContext = { activePage: "home", currentUser: null };

function initProfileModal() {
  if (document.getElementById("sgs-profile-modal")) return;
  const wrapper = document.createElement("div");
  wrapper.id = "sgs-profile-modal";
  wrapper.className =
    "no-print fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto";
  wrapper.innerHTML = `
    <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 my-8">
      <div class="px-6 py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center justify-between">
        <div>
          <h3 class="font-bold text-lg">${t("แก้ไขข้อมูลส่วนตัว", "Edit Profile")}</h3>
          <p class="text-xs text-amber-50">${t("ใช้แสดงบนหน้าเว็บและเกียรติบัตรออนไลน์", "Used for display and online certificates")}</p>
        </div>
        <button id="sgs-profile-close" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center text-xl">&times;</button>
      </div>
      <form id="sgs-profile-form" class="p-6 space-y-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">${t("อีเมล (ไม่สามารถแก้ไขได้)", "Email (Read-only)")}</label>
          <input type="email" name="email" readonly class="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-sm outline-none" />
        </div>
        ${renderNameFieldsHtml()}
        ${renderOrgFieldsHtml()}
        <div id="sgs-profile-status" class="hidden text-xs font-semibold p-2.5 rounded-lg border"></div>
        <div class="flex items-center justify-end gap-2 pt-1">
          <button type="button" id="sgs-profile-cancel" class="px-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100">${t("ปิด", "Close")}</button>
          <button type="submit" id="sgs-profile-save" class="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-bold shadow-sm transition">${t("บันทึกข้อมูล", "Save Changes")}</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(wrapper);
  wirePrefixSelector(document.getElementById("sgs-profile-form"));

  const close = () => {
    wrapper.classList.add("hidden");
    wrapper.classList.remove("flex");
  };
  document.getElementById("sgs-profile-close").addEventListener("click", close);
  document.getElementById("sgs-profile-cancel").addEventListener("click", close);

  document.getElementById("sgs-profile-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { activePage, currentUser } = profileModalContext;
    if (!currentUser) return;
    const statusEl = document.getElementById("sgs-profile-status");
    const saveBtn = document.getElementById("sgs-profile-save");
    const fd = new FormData(e.target);

    saveBtn.disabled = true;
    try {
      const { titleTh, fullNameTh, fullNameEn } = extractNameFields(fd);
      const updated = await updateUserProfile(currentUser.uid, {
        titleTh,
        fullNameTh,
        fullNameEn,
        scoutLevel: fd.get("scoutLevel"),
        scoutUnit: fd.get("scoutUnit"),
        scoutUnitEn: fd.get("scoutUnitEn"),
        province: fd.get("province"),
        provinceEn: fd.get("provinceEn"),
        phone: fd.get("phone"),
        lineId: fd.get("lineId"),
      });
      currentUser.profile = { ...(currentUser.profile || {}), ...updated };
      renderNavbar(activePage, currentUser);
      statusEl.textContent = t("บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว!", "Profile updated successfully!");
      statusEl.className = "text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5";
      statusEl.classList.remove("hidden");
    } catch (err) {
      statusEl.textContent = t("บันทึกไม่สำเร็จ: ", "Save failed: ") + err.message;
      statusEl.className = "text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5";
      statusEl.classList.remove("hidden");
    } finally {
      saveBtn.disabled = false;
    }
  });
}

export function openProfileModal(activePage, currentUser) {
  initProfileModal();
  profileModalContext = { activePage, currentUser };
  const modal = document.getElementById("sgs-profile-modal");
  const form = document.getElementById("sgs-profile-form");
  const p = currentUser?.profile || {};
  form.elements.email.value = currentUser?.email || p.email || "";
  populateNameFields(form, p);
  if (p.scoutLevel) form.elements.scoutLevel.value = p.scoutLevel;
  form.elements.scoutUnit.value = p.scoutUnit || "";
  form.elements.scoutUnitEn.value = p.scoutUnitEn || "";
  form.elements.province.value = p.province || "";
  form.elements.provinceEn.value = p.provinceEn || "";
  form.elements.phone.value = p.phone || "";
  form.elements.lineId.value = p.lineId || "";
  document.getElementById("sgs-profile-status").classList.add("hidden");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}
