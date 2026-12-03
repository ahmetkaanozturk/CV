// Hakkımda / İletişim sayfaları: tema düğmesi, saat ve kedi animasyonu.
(function () {
  const body = document.body;
  const m = new Date().getHours() * 60 + new Date().getMinutes();
  const autoTheme = m < 360 || m >= 1155 ? "night" : "day";
  let theme = autoTheme;
  try { theme = localStorage.getItem("about-theme") || autoTheme; } catch (_) {}
  const btn = document.getElementById("themeBtn");
  const apply = () => {
    body.classList.remove("phase-night", "phase-day");
    body.classList.add("phase-" + theme);
    document.documentElement.classList.remove("phase-night", "phase-day");
    document.documentElement.classList.add("phase-" + theme);
    const dayText = window.SiteLang ? window.SiteLang.t("themeDay") : "☀ GÜNDÜZ";
    const nightText = window.SiteLang ? window.SiteLang.t("themeNight") : "☾ GECE";
    btn.textContent = theme === "night" ? nightText : dayText;
    btn.title = theme === "night" ? (window.SiteLang && window.SiteLang.current === "en" ? "Switch to Day" : "Gündüz Moduna Geç") : (window.SiteLang && window.SiteLang.current === "en" ? "Switch to Night" : "Gece Moduna Geç");
  };
  let switchTimer = null;
  window.addEventListener("languagechange", apply);
  btn.addEventListener("click", () => {
    body.classList.add("is-switching");
    document.documentElement.classList.add("is-switching");
    theme = theme === "night" ? "day" : "night";
    try { localStorage.setItem("about-theme", theme); } catch (_) {}
    apply();
    clearTimeout(switchTimer);
    switchTimer = setTimeout(() => {
      body.classList.remove("is-switching");
      document.documentElement.classList.remove("is-switching");
    }, 400);
  });
  apply();
  const clock = document.getElementById("clock");
  const tick = () => { clock.textContent = new Date().toLocaleTimeString("tr-TR"); };
  tick(); setInterval(tick, 1000);

  // Cat eye-tracking & grooming on About page
  const catEl = document.getElementById("hakkimdaCat");
  const pupilL = document.getElementById("catPupilL");
  const pupilR = document.getElementById("catPupilR");
  const eyeL = document.getElementById("catEyeL");
  const eyeR = document.getElementById("catEyeR");

  if (catEl && pupilL && pupilR && eyeL && eyeR) {
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;

    function updateCatEyes() {
      const eyes = [
        { eye: eyeL, pupil: pupilL },
        { eye: eyeR, pupil: pupilR },
      ];
      eyes.forEach(({ eye, pupil }) => {
        const rect = eye.getBoundingClientRect();
        const eyeCenterX = rect.left + rect.width / 2;
        const eyeCenterY = rect.top + rect.height / 2;
        const deltaX = mouseX - eyeCenterX;
        const deltaY = mouseY - eyeCenterY;
        const angle = Math.atan2(deltaY, deltaX);
        const distance = Math.hypot(deltaX, deltaY);
        const maxRadius = 2.4;
        const clampedDist = Math.min(maxRadius, distance / 40);
        const px = Math.cos(angle) * clampedDist;
        const py = Math.sin(angle) * clampedDist;
        pupil.style.transform = `translate(${px.toFixed(2)}px, ${py.toFixed(2)}px)`;
      });
    }

    let eyeRaf = null;
    function queueEye() {
      if (!eyeRaf) {
        eyeRaf = requestAnimationFrame(() => {
          updateCatEyes();
          eyeRaf = null;
        });
      }
    }
    window.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      queueEye();
    }, { passive: true });

    window.addEventListener("touchmove", (e) => {
      if (e.touches && e.touches[0]) {
        mouseX = e.touches[0].clientX;
        mouseY = e.touches[0].clientY;
        queueEye();
      }
    }, { passive: true });

    // Periodic Paw Licking
    // SVG animasyonları her karede stil+yerleşim hesaplatır: kedi ekranda değilse dursun
    let catVisible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        catVisible = e.isIntersecting;
        catEl.classList.toggle("cat-off", !catVisible);
      }).observe(catEl);
    }

    function triggerPawLick() {
      if (!catVisible) { setTimeout(triggerPawLick, 4000); return; }
      if (catEl.classList.contains("is-licking")) return;
      catEl.classList.add("is-licking");
      updateCatEyes();
      setTimeout(() => {
        catEl.classList.remove("is-licking");
        updateCatEyes();
        setTimeout(triggerPawLick, 10000 + Math.random() * 5000);
      }, 2600);
    }
    setTimeout(triggerPawLick, 4500);

    catEl.addEventListener("click", () => triggerPawLick());
    updateCatEyes();
  }
})();
