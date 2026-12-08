// Multi-language (TR / EN / AR / ZH / RU) Engine with Browser Auto-Detection
(function () {
  const SUPPORTED_LANGS = ["tr", "en", "ar", "zh", "ru"];

  const translations = {
    tr: {
      metaTitleIndex: "Ahmet Kaan Öztürk — Portfolyo",
      metaTitleAbout: "Hakkımda — Ahmet Kaan Öztürk",
      metaTitleContact: "İletişim — Ahmet Kaan Öztürk",
      navBackCity: "← ŞEHRE DÖN",
      navAbout: "Hakkımda",
      navContact: "İletişim",
      navAboutArrow: "Hakkımda →",
      navContactArrow: "İletişim →",
      navAboutBack: "← HAKKIMDA",
      navCvDownload: "CV İndir",
      btnLive: "↻ CANLI",
      titleLiveReset: "Canlı Saate Dön",
      ariaDaySlider: "Gün Döngüsü Kaydırıcı",
      timeModeLive: "CANLI SAAT",
      timeModeManual: "MANUEL AYAR",
      langToggleTitle: "Dili Değiştir (TR/EN/AR/ZH/RU)",
      statusBadge: "YENİ FIRSATLARA AÇIK",
      heroKicker: "MERHABA, BEN",
      gameKicker: "OYUNUM",
      gameDesc: "Piksel idle RPG. Tarayıcıda oyna ya da telefonuna indir.",
      gamePlay: "▶ Oyna",
      gameDownload: "⬇ İndir",
      gameApk: "Android APK (doğrudan)",
      catOrangeTooltip: "Turuncu Kedi 🐱",
      catBwTooltip: "Siyah Beyaz Kedi 🐱",
      catVanTooltip: "Van Kedisi 🐱",
      squirrelTreeTooltip: "Zarif Huş Ağacı 🌳",
      fountainTooltip: "Su Fıskiyesi ⛲",
      benchTooltip: "Park Bankı & Sokak Feneri 🪑💡",
      labelName: "AD SOYAD",
      titleStudent: "Öğrenci",
      labelTitle: "Ünvan:",
      labelEducation: "EĞİTİM",
      eduSchool1: "Afyon Lisesi",
      eduGrade1: "Not: 78.5",
      eduSchool2: "Afyon Kocatepe Üniv.",
      eduGrade2: "YBS — 2. Sınıf",
      labelExperience: "DENEYİM",
      expRole: "Staj / Kariyer",
      expRoleVal: "Fırsatlara Açık",
      labelLanguages: "DİLLER & BECERİLER",
      subProgramming: "Programlama",
      skillBeginner: "Başlangıç",
      subLanguages: "Yabancı Dil",
      langEn: "İngilizce",
      langDe: "Almanca",
      labelProjects: "PROJELER",
      projName1: "TEKNOFEST İHA Otonomisi",
      projTech1: "Python / MAVLink / YOLO",
      projName2: "R-CZ-TOPSIS Karar Destek",
      projTech2: "Python / Streamlit",
      projName3: "Pixel Portfolyo & CV",
      projTech3: "HTML / CSS / JS",
      labelContactCenter: "İLETİŞİM MERKEZİ",
      contactStatus: "Yeni projelere ve iş birliklerine açık",
      labelStatus: "Durum:",
      labelLocationInfo: "LOKASYON & BİLGİ",
      infoLocation: "Konum",
      infoLocationVal: "Afyonkarahisar, Türkiye",
      infoWorkModel: "Çalışma Modeli",
      infoWorkModelVal: "Uzaktan (Remote) / Hibrit",
      infoResponseTime: "Yanıt Süresi",
      infoResponseTimeVal: "24 saat içinde",
      labelChannels: "İLETİŞİM KANALLARI",
      chEmail: "E-posta",
      chPhone: "Telefon",
      chWebsite: "Web Sitesi",
      themeNight: "☾ GECE",
      themeDay: "☀ GÜNDÜZ"
    },
    en: {
      metaTitleIndex: "Ahmet Kaan Öztürk — Portfolio",
      metaTitleAbout: "About — Ahmet Kaan Öztürk",
      metaTitleContact: "Contact — Ahmet Kaan Öztürk",
      navBackCity: "← BACK TO CITY",
      navAbout: "About",
      navContact: "Contact",
      navAboutArrow: "About →",
      navContactArrow: "Contact →",
      navAboutBack: "← ABOUT",
      navCvDownload: "Download CV",
      btnLive: "↻ LIVE",
      titleLiveReset: "Reset to Live Time",
      ariaDaySlider: "Time of Day Slider",
      timeModeLive: "LIVE TIME",
      timeModeManual: "MANUAL SET",
      langToggleTitle: "Switch Language (TR/EN/AR/ZH/RU)",
      statusBadge: "OPEN TO OPPORTUNITIES",
      heroKicker: "HELLO, I AM",
      gameKicker: "MY GAME",
      gameDesc: "Pixel idle RPG. Play in your browser or install it on your phone.",
      gamePlay: "▶ Play",
      gameDownload: "⬇ Download",
      gameApk: "Android APK (direct)",
      catOrangeTooltip: "Orange Tabby Cat 🐱",
      catBwTooltip: "Tuxedo Cat 🐱",
      catVanTooltip: "Van Cat (Odd-eyed) 🐱",
      squirrelTreeTooltip: "Silver Birch Tree 🌳",
      fountainTooltip: "Water Fountain ⛲",
      benchTooltip: "Park Bench & Street Lamp 🪑💡",
      labelName: "FULL NAME",
      titleStudent: "Student",
      labelTitle: "Title:",
      labelEducation: "EDUCATION",
      eduSchool1: "Afyon High School",
      eduGrade1: "GPA: 78.5",
      eduSchool2: "Afyon Kocatepe Univ.",
      eduGrade2: "MIS — Sophomore (Year 2)",
      labelExperience: "EXPERIENCE",
      expRole: "Career / Internship",
      expRoleVal: "Open to Opportunities",
      labelLanguages: "SKILLS & LANGUAGES",
      subProgramming: "Programming",
      skillBeginner: "Beginner",
      subLanguages: "Spoken Languages",
      langEn: "English",
      langDe: "German",
      labelProjects: "PROJECTS",
      projName1: "TEKNOFEST UAV Autonomy",
      projTech1: "Python / MAVLink / YOLO",
      projName2: "R-CZ-TOPSIS Decision Support",
      projTech2: "Python / Streamlit",
      projName3: "Pixel Portfolio & CV",
      projTech3: "HTML / CSS / JS",
      labelContactCenter: "CONTACT HUB",
      contactStatus: "Open to new projects & collaborations",
      labelStatus: "Status:",
      labelLocationInfo: "LOCATION & INFO",
      infoLocation: "Location",
      infoLocationVal: "Afyonkarahisar, Turkey",
      infoWorkModel: "Work Model",
      infoWorkModelVal: "Remote / Hybrid",
      infoResponseTime: "Response Time",
      infoResponseTimeVal: "Within 24 hours",
      labelChannels: "CONTACT CHANNELS",
      chEmail: "Email",
      chPhone: "Phone",
      chWebsite: "Website",
      themeNight: "☾ NIGHT",
      themeDay: "☀ DAY"
    },
    ar: {
      metaTitleIndex: "أحمد كان أوزتورك — معرض الأعمال",
      metaTitleAbout: "من أنا — أحمد كان أوزتورك",
      metaTitleContact: "اتصل بي — أحمد كان أوزتورك",
      navBackCity: "← العودة إلى المدينة",
      navAbout: "من أنا",
      navContact: "اتصل بي",
      navAboutArrow: "من أنا ←",
      navContactArrow: "اتصل بي ←",
      navAboutBack: "← من أنا",
      navCvDownload: "تحميل السيرة الذاتية",
      btnLive: "↻ مباشر",
      titleLiveReset: "العودة للوقت الفعلي",
      ariaDaySlider: "شريط دورة اليوم",
      timeModeLive: "وقت مباشر",
      timeModeManual: "ضبط يدوي",
      langToggleTitle: "تغيير اللغة (TR/EN/AR/ZH/RU)",
      statusBadge: "متاح للفرص الجديدة",
      heroKicker: "مرحباً، أنا",
      gameKicker: "لعبتي",
      gameDesc: "لعبة RPG خاملة بأسلوب البكسل. العب في المتصفح أو ثبّتها على هاتفك.",
      gamePlay: "▶ العب",
      gameDownload: "⬇ تنزيل",
      gameApk: "APK لأندرويد (مباشر)",
      catOrangeTooltip: "قطة برتقالية 🐱",
      catBwTooltip: "قطة بيضاء وسوداء 🐱",
      catVanTooltip: "قط فان تركي 🐱",
      squirrelTreeTooltip: "شجرة بتولا أنيقة 🌳",
      fountainTooltip: "نافورة مياه ⛲",
      benchTooltip: "مقعد الحديقة ومصباح الشارع 🪑💡",
      labelName: "الاسم الكامل",
      titleStudent: "طالب",
      labelTitle: "المسمى:",
      labelEducation: "التعليم",
      eduSchool1: "ثانوية أفيون",
      eduGrade1: "المعدل: 78.5",
      eduSchool2: "جامعة أفيون كوكاتيبي",
      eduGrade2: "نظم المعلومات الإدارية — السنة 2",
      labelExperience: "الخبرة",
      expRole: "تدريب / مسار وظيفي",
      expRoleVal: "متاح للفرص",
      labelLanguages: "المهارات واللغات",
      subProgramming: "البرمجة",
      skillBeginner: "مبتدئ",
      subLanguages: "اللغات الأجنبية",
      langEn: "الإنجليزية",
      langDe: "الألمانية",
      labelProjects: "المشاريع",
      projName1: "استقلالية الطائرة المسيّرة TEKNOFEST",
      projTech1: "Python / MAVLink / YOLO",
      projName2: "دعم القرار R-CZ-TOPSIS",
      projTech2: "Python / Streamlit",
      projName3: "معرض بكسل وسيرة ذاتية",
      projTech3: "HTML / CSS / JS",
      labelContactCenter: "مركز التواصل",
      contactStatus: "متاح للمشاريع والتعاون",
      labelStatus: "الحالة:",
      labelLocationInfo: "الموقع والمعلومات",
      infoLocation: "الموقع",
      infoLocationVal: "أفيون قره حصار، تركيا",
      infoWorkModel: "نموذج العمل",
      infoWorkModelVal: "عن بُعد / هجين",
      infoResponseTime: "وقت الرد",
      infoResponseTimeVal: "خلال 24 ساعة",
      labelChannels: "قنوات التواصل",
      chEmail: "البريد الإلكتروني",
      chPhone: "الهاتف",
      chWebsite: "الموقع الإلكتروني",
      themeNight: "☾ ليل",
      themeDay: "☀ نهار"
    },
    zh: {
      metaTitleIndex: "Ahmet Kaan Öztürk — 作品集",
      metaTitleAbout: "关于我 — Ahmet Kaan Öztürk",
      metaTitleContact: "联系我 — Ahmet Kaan Öztürk",
      navBackCity: "← 返回城市",
      navAbout: "关于我",
      navContact: "联系我",
      navAboutArrow: "关于我 →",
      navContactArrow: "联系我 →",
      navAboutBack: "← 关于我",
      navCvDownload: "下载简历",
      btnLive: "↻ 实时",
      titleLiveReset: "恢复实时时间",
      ariaDaySlider: "时间滑块",
      timeModeLive: "实时时间",
      timeModeManual: "手动设置",
      langToggleTitle: "切换语言 (TR/EN/AR/ZH/RU)",
      statusBadge: "寻找新机会",
      heroKicker: "你好，我是",
      gameKicker: "我的游戏",
      gameDesc: "像素放置 RPG。在浏览器中游玩，或安装到手机。",
      gamePlay: "▶ 开始游戏",
      gameDownload: "⬇ 下载",
      gameApk: "安卓 APK（直接下载）",
      catOrangeTooltip: "橘猫 🐱",
      catBwTooltip: "奶牛猫 🐱",
      catVanTooltip: "梵猫 🐱",
      squirrelTreeTooltip: "白桦树 🌳",
      fountainTooltip: "喷泉 ⛲",
      benchTooltip: "长椅与路灯 🪑💡",
      labelName: "姓名",
      titleStudent: "学生",
      labelTitle: "头衔：",
      labelEducation: "教育背景",
      eduSchool1: "阿菲永高中",
      eduGrade1: "均分：78.5",
      eduSchool2: "阿菲永科卡特佩大学",
      eduGrade2: "管理信息系统 — 大二",
      labelExperience: "经历",
      expRole: "实习 / 职业",
      expRoleVal: "寻求机会",
      labelLanguages: "技能与语言",
      subProgramming: "编程技能",
      skillBeginner: "入门",
      subLanguages: "外语能力",
      langEn: "英语",
      langDe: "德语",
      labelProjects: "精选项目",
      projName1: "TEKNOFEST 无人机自主飞行",
      projTech1: "Python / MAVLink / YOLO",
      projName2: "R-CZ-TOPSIS 决策支持",
      projTech2: "Python / Streamlit",
      projName3: "像素风作品集与简历",
      projTech3: "HTML / CSS / JS",
      labelContactCenter: "联系中心",
      contactStatus: "欢迎新项目与合作机会",
      labelStatus: "状态：",
      labelLocationInfo: "位置与信息",
      infoLocation: "所在地",
      infoLocationVal: "土耳其，阿菲永卡拉希萨尔",
      infoWorkModel: "工作模式",
      infoWorkModelVal: "远程 / 混合办公",
      infoResponseTime: "回复时间",
      infoResponseTimeVal: "24小时内",
      labelChannels: "联系渠道",
      chEmail: "电子邮件",
      chPhone: "联系电话",
      chWebsite: "个人网站",
      themeNight: "☾ 夜间",
      themeDay: "☀ 白天"
    },
    ru: {
      metaTitleIndex: "Ахмет Каан Озтюрк — Портфолио",
      metaTitleAbout: "Обо мне — Ахмет Каан Озтюрк",
      metaTitleContact: "Контакты — Ахмет Каан Озтюрк",
      navBackCity: "← В ГОРОД",
      navAbout: "Обо мне",
      navContact: "Контакты",
      navAboutArrow: "Обо мне →",
      navContactArrow: "Контакты →",
      navAboutBack: "← ОБО МНЕ",
      navCvDownload: "Скачать резюме",
      btnLive: "↻ СЕЙЧАС",
      titleLiveReset: "К текущему времени",
      ariaDaySlider: "Ползунок времени суток",
      timeModeLive: "РЕАЛЬНОЕ ВРЕМЯ",
      timeModeManual: "РУЧНОЙ РЕЖИМ",
      langToggleTitle: "Переключить язык (TR/EN/AR/ZH/RU)",
      statusBadge: "ОТКРЫТ К ПРЕДЛОЖЕНИЯМ",
      heroKicker: "ПРИВЕТ, Я",
      gameKicker: "МОЯ ИГРА",
      gameDesc: "Пиксельная idle RPG. Играй в браузере или установи на телефон.",
      gamePlay: "▶ Играть",
      gameDownload: "⬇ Скачать",
      gameApk: "Android APK (напрямую)",
      catOrangeTooltip: "Рыжий кот 🐱",
      catBwTooltip: "Черно-белый кот 🐱",
      catVanTooltip: "Ванская кошка 🐱",
      squirrelTreeTooltip: "Изящная берёза 🌳",
      fountainTooltip: "Фонтан ⛲",
      benchTooltip: "Скамейка и фонарь 🪑💡",
      labelName: "ИМЯ И ФАМИЛИЯ",
      titleStudent: "Студент",
      labelTitle: "Статус:",
      labelEducation: "ОБРАЗОВАНИЕ",
      eduSchool1: "Лицей Афьон",
      eduGrade1: "Балл: 78.5",
      eduSchool2: "Университет Афьон Коджатепе",
      eduGrade2: "ИСМ — 2 курс",
      labelExperience: "ОПЫТ",
      expRole: "Стажировка / Карьера",
      expRoleVal: "Открыт к предложениям",
      labelLanguages: "НАВЫКИ И ЯЗЫКИ",
      subProgramming: "Программирование",
      skillBeginner: "Базовый",
      subLanguages: "Иностранные языки",
      langEn: "Английский",
      langDe: "Немецкий",
      labelProjects: "ПРОЕКТЫ",
      projName1: "Автономия БПЛА TEKNOFEST",
      projTech1: "Python / MAVLink / YOLO",
      projName2: "Поддержка решений R-CZ-TOPSIS",
      projTech2: "Python / Streamlit",
      projName3: "Пиксельное портфолио & CV",
      projTech3: "HTML / CSS / JS",
      labelContactCenter: "КОНТАКТНЫЙ ЦЕНТР",
      contactStatus: "Открыт для новых проектов и сотрудничества",
      labelStatus: "Статус:",
      labelLocationInfo: "ЛОКАЦИЯ И ДАННЫЕ",
      infoLocation: "Локация",
      infoLocationVal: "Афьонкарахисар, Турция",
      infoWorkModel: "Формат работы",
      infoWorkModelVal: "Удалённо / Гибрид",
      infoResponseTime: "Время ответа",
      infoResponseTimeVal: "В течение 24 часов",
      labelChannels: "СВЯЗЬ",
      chEmail: "Эл. почта",
      chPhone: "Телефон",
      chWebsite: "Веб-сайт",
      themeNight: "☾ НОЧЬ",
      themeDay: "☀ ДЕНЬ"
    }
  };

  function matchLangCode(code) {
    if (!code || typeof code !== "string") return null;
    const c = code.toLowerCase().trim();
    if (c.startsWith("tr") || c.startsWith("az")) return "tr";
    if (c.startsWith("en")) return "en";
    if (c.startsWith("ar")) return "ar";
    if (c.startsWith("zh")) return "zh";
    if (c.startsWith("ru") || c.startsWith("be") || c.startsWith("uk") || c.startsWith("kk") || c.startsWith("ky")) return "ru";
    return null;
  }

  function detectInitialLanguage() {
    // 1. URL Query Parameter (?lang=en, etc.)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const qLang = urlParams.get("lang");
      if (qLang && SUPPORTED_LANGS.includes(qLang.toLowerCase())) {
        return qLang.toLowerCase();
      }
    } catch (_) {}

    // 2. Previously saved preference by user choice (localStorage)
    try {
      const saved = localStorage.getItem("site-lang");
      if (saved && SUPPORTED_LANGS.includes(saved.toLowerCase())) {
        return saved.toLowerCase();
      }
    } catch (_) {}

    // 3. Mobile & PC Device / Browser Preferred Languages
    // navigator.languages contains the user's priority list of preferred languages
    const navLangs = (Array.isArray(navigator.languages) && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || navigator.userLanguage || "tr"];

    // Check each preferred language in priority order
    for (const l of navLangs) {
      const matched = matchLangCode(l);
      if (matched) return matched;
    }

    // 4. Default fallback:
    // If the visitor's device is Turkish, default to "tr".
    // For all other international visitors (e.g. Germany, France, Japan, Spain), default to "en" (global standard).
    const primary = (navLangs[0] || "").toLowerCase();
    if (primary.startsWith("tr") || primary.startsWith("az")) {
      return "tr";
    }
    return "en";
  }

  let currentLang = detectInitialLanguage();

  function t(key) {
    return (translations[currentLang] && translations[currentLang][key]) ||
           (translations.en && translations.en[key]) ||
           translations.tr[key] || "";
  }

  function applyLanguage(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) lang = "tr";
    currentLang = lang;
    try { localStorage.setItem("site-lang", lang); } catch (_) {}
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === "ar") ? "rtl" : "ltr";

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = t(key);
      if (val) {
        if (el.tagName === "INPUT" && el.type === "button") {
          el.value = val;
        } else {
          el.textContent = val;
        }
      }
    });

    document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
      const pairs = el.getAttribute("data-i18n-attr").split(",");
      pairs.forEach((p) => {
        const [attr, key] = p.trim().split(":");
        if (attr && key) {
          const val = t(key);
          if (val) el.setAttribute(attr, val);
        }
      });
    });

    // CV indirme bağlantısı: Türkçe için cv-tr.pdf, diğer diller için İngilizce cv.pdf
    document.querySelectorAll('a[href="cv.pdf"], a[href="cv-tr.pdf"]').forEach((a) => {
      a.setAttribute("href", lang === "tr" ? "cv-tr.pdf" : "cv.pdf");
    });

    if (document.querySelector(".hero")) {
      document.title = t("metaTitleIndex");
    } else if (window.location.pathname.includes("about") || document.querySelector(".page .col") || document.querySelector(".id-block")) {
      document.title = t("metaTitleAbout");
    } else if (window.location.pathname.includes("contact") || window.location.pathname.includes("iletisim") || document.querySelector(".contact-block")) {
      document.title = t("metaTitleContact");
    }

    const LANG_FLAGS = {
      tr: "🇹🇷",
      en: "🇬🇧",
      ar: "🇸🇦",
      zh: "🇨🇳",
      ru: "🇷🇺"
    };

    const langToggles = document.querySelectorAll(".lang-capsule-btn, .lang-btn, #langToggle, #langBtn");
    langToggles.forEach((btn) => {
      const textSpan = btn.querySelector(".lang-text");
      const flagSpan = btn.querySelector(".lang-flag");
      let arrowSpan = btn.querySelector(".lang-arrow");
      const displayCode = lang.toUpperCase();

      if (!textSpan && !flagSpan) {
        btn.innerHTML = `<span class="lang-flag">${LANG_FLAGS[lang] || "🌐"}</span> <span class="lang-text">${displayCode}</span> <span class="lang-arrow" aria-hidden="true">▾</span>`;
      } else {
        if (textSpan) textSpan.textContent = displayCode;
        if (flagSpan) flagSpan.textContent = LANG_FLAGS[lang] || "🌐";
        if (!arrowSpan) {
          const arrow = document.createElement("span");
          arrow.className = "lang-arrow";
          arrow.setAttribute("aria-hidden", "true");
          arrow.textContent = "▾";
          btn.appendChild(arrow);
        }
      }
      btn.setAttribute("title", t("langToggleTitle"));
      btn.setAttribute("aria-label", `${t("langToggleTitle")}: ${displayCode}`);
      btn.setAttribute("aria-haspopup", "listbox");
      const wrap = btn.closest(".lang-dropdown-wrap");
      btn.setAttribute("aria-expanded", (wrap && wrap.classList.contains("is-open")) ? "true" : "false");
    });

    document.querySelectorAll(".lang-opt").forEach((opt) => {
      const isCur = opt.getAttribute("data-lang") === lang;
      opt.classList.toggle("is-active", isCur);
      opt.setAttribute("aria-selected", isCur ? "true" : "false");
    });

    window.dispatchEvent(new CustomEvent("languagechange", { detail: { lang, t } }));
  }

  function toggleDropdown(btn) {
    const wrap = btn.closest(".lang-dropdown-wrap");
    if (!wrap) return;
    const willOpen = !wrap.classList.contains("is-open");
    closeAllDropdowns();
    if (willOpen) {
      wrap.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
    }
  }

  function closeAllDropdowns() {
    document.querySelectorAll(".lang-dropdown-wrap.is-open").forEach((wrap) => {
      wrap.classList.remove("is-open");
      const toggle = wrap.querySelector(".lang-capsule-btn, .lang-btn, #langToggle, #langBtn");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    });
  }

  function toggleLanguage() {
    const idx = SUPPORTED_LANGS.indexOf(currentLang);
    const nextLang = SUPPORTED_LANGS[(idx + 1) % SUPPORTED_LANGS.length];
    applyLanguage(nextLang);
  }

  document.addEventListener("click", (e) => {
    // 1. Language option selected
    const opt = e.target.closest(".lang-opt");
    if (opt) {
      e.preventDefault();
      const targetLang = opt.getAttribute("data-lang");
      if (targetLang && SUPPORTED_LANGS.includes(targetLang)) {
        applyLanguage(targetLang);
      }
      closeAllDropdowns();
      return;
    }

    // 2. Toggle button clicked
    const btn = e.target.closest("#langToggle, #langBtn, .lang-capsule-btn, .lang-btn");
    if (btn) {
      e.preventDefault();
      toggleDropdown(btn);
      return;
    }

    // 3. Clicked outside
    if (!e.target.closest(".lang-dropdown-wrap")) {
      closeAllDropdowns();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllDropdowns();
    }
  });

  window.SiteLang = Object.freeze({
    get current() { return currentLang; },
    get supported() { return [...SUPPORTED_LANGS]; },
    t,
    apply: applyLanguage,
    toggle: toggleLanguage
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => applyLanguage(currentLang));
  } else {
    applyLanguage(currentLang);
  }
})();
