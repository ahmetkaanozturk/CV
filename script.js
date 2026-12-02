const $ = (selector) => document.querySelector(selector);

const scene = $(".scene");
const sun = $(".sun");
const moon = $(".moon");
const slider = $("#daySlider");
const liveMode = $("#liveMode");
// phaseLabel removed
let manualCycle = false;
const palettes = {
  night: ["#030611", "#070c20", "#0c132c", "#f5f5ff"],
  dawn: ["#63609e", "#b87d85", "#e8a87c", "#ffd98a"],
  day: ["#7ccce5", "#b9eced", "#f8d997", "#fff2ac"],
  dusk: ["#3b3663", "#7a496b", "#b25f61", "#ffbc67"]
};

// Yumuşak renk geçişi fonksiyonları (Ani renk patlamalarını ve GPU rasterizasyon takılmalarını engeller)
function hexToRgb(hex) {
  const num = parseInt(hex.replace("#", ""), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}
function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
}
function lerpColor(c1, c2, t) {
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  return rgbToHex(
    r1 + (r2 - r1) * t,
    g1 + (g2 - g1) * t,
    b1 + (b2 - b1) * t
  );
}

function getInterpolatedSky(minutes) {
  // 00:00 - 04:30 (0 - 270): Saf Gece
  if (minutes < 270) {
    return { top: palettes.night[0], bottom: palettes.night[1], ground: palettes.night[2], stars: 0.95 };
  }
  // 04:30 - 05:45 (270 - 345): Gece -> Şafak yumuşak geçişi
  if (minutes < 345) {
    const t = (minutes - 270) / 75;
    return {
      top: lerpColor(palettes.night[0], palettes.dawn[0], t),
      bottom: lerpColor(palettes.night[1], palettes.dawn[1], t),
      ground: lerpColor(palettes.night[2], palettes.dawn[2], t),
      stars: (1 - t) * 0.95
    };
  }
  // 05:45 - 06:30 (345 - 390): Saf Şafak
  if (minutes < 390) {
    return { top: palettes.dawn[0], bottom: palettes.dawn[1], ground: palettes.dawn[2], stars: 0 };
  }
  // 06:30 - 07:30 (390 - 450): Şafak -> Gündüz yumuşak geçişi
  if (minutes < 450) {
    const t = (minutes - 390) / 60;
    return {
      top: lerpColor(palettes.dawn[0], palettes.day[0], t),
      bottom: lerpColor(palettes.dawn[1], palettes.day[1], t),
      ground: lerpColor(palettes.dawn[2], palettes.day[2], t),
      stars: 0
    };
  }
  // 07:30 - 17:45 (450 - 1065): Saf Gündüz
  if (minutes < 1065) {
    return { top: palettes.day[0], bottom: palettes.day[1], ground: palettes.day[2], stars: 0 };
  }
  // 17:45 - 18:45 (1065 - 1125): Gündüz -> Alacakaranlık yumuşak geçişi
  if (minutes < 1125) {
    const t = (minutes - 1065) / 60;
    return {
      top: lerpColor(palettes.day[0], palettes.dusk[0], t),
      bottom: lerpColor(palettes.day[1], palettes.dusk[1], t),
      ground: lerpColor(palettes.day[2], palettes.dusk[2], t),
      stars: t * 0.25
    };
  }
  // 18:45 - 19:45 (1125 - 1185): Saf Alacakaranlık
  if (minutes < 1185) {
    return { top: palettes.dusk[0], bottom: palettes.dusk[1], ground: palettes.dusk[2], stars: 0.25 };
  }
  // 19:45 - 20:45 (1185 - 1245): Alacakaranlık -> Gece yumuşak geçişi
  if (minutes < 1245) {
    const t = (minutes - 1185) / 60;
    return {
      top: lerpColor(palettes.dusk[0], palettes.night[0], t),
      bottom: lerpColor(palettes.dusk[1], palettes.night[1], t),
      ground: lerpColor(palettes.dusk[2], palettes.night[2], t),
      stars: 0.25 + t * 0.7
    };
  }
  // 20:45 - 24:00 (1245 - 1440): Saf Gece
  return { top: palettes.night[0], bottom: palettes.night[1], ground: palettes.night[2], stars: 0.95 };
}

const pad = (value) => String(value).padStart(2, "0");
const formatMinutes = (minutes) => `${pad(Math.floor(minutes / 60) % 24)}:${pad(Math.floor(minutes % 60))}`;
const getPhase = (minutes) => {
  // Real-life realistic times:
  // 00:00 - 05:30: night (Tam Gece)
  // 05:30 - 07:00: dawn (Şafak)
  // 07:00 - 18:45: day (Gündüz)
  // 18:45 - 20:00: dusk (Gün batımı / Alacakaranlık)
  // 20:00 - 24:00: night (Gerçek hayatta hava kararınca tam Gece Modu!)
  if (minutes < 330 || minutes >= 1200) return "night";
  if (minutes < 420) return "dawn";
  if (minutes < 1125) return "day";
  return "dusk";
};

let currentPhase = null;
let phaseFadeTimer = null;
// Faz değişince renkler bir anda değil, kısa bir geçişle değişsin;
// akşam pencere ışıkları teker teker yansın.
const onPhaseChange = (prev, next, source) => {
  const root = document.documentElement;
  root.classList.add("phase-fade");
  clearTimeout(phaseFadeTimer);
  phaseFadeTimer = setTimeout(() => root.classList.remove("phase-fade"), 1700);
  const dark = (p) => p === "night" || p === "dusk";
  if (window.__winRollout) {
    if (dark(next) && !dark(prev)) window.__winRollout(true, source === "live" ? 9000 : 3500);
    else if (!dark(next)) window.__winRollout(false);
  }
};
let lastTop = "", lastBottom = "", lastGround = "", lastStarsOpacity = "";

const paintWorld = (minutes, source = "live") => {
  const phase = getPhase(minutes);
  const sky = getInterpolatedSky(minutes);
  const progress = minutes / 1440;
  const dayProgress = (minutes - 360) / 720;
  const nightProgress = minutes >= 1080 ? (minutes - 1080) / 720 : (minutes + 360) / 720;
  const sunVisible = dayProgress >= 0 && dayProgress <= 1;
  const moonVisible = nightProgress >= 0 && nightProgress <= 1;

  const placeCelestial = (element, arcProgress, visible) => {
    if (!visible) {
      if (element.style.opacity !== "0") element.style.opacity = "0";
      return;
    }
    const x = 4 + Math.max(0, Math.min(1, arcProgress)) * 92;
    const y = 190 - Math.sin(Math.max(0, Math.min(1, arcProgress)) * Math.PI) * 155;
    element.style.left = `${x.toFixed(2)}%`;
    element.style.top = `${y.toFixed(1)}px`;
    if (element.style.opacity !== "1") element.style.opacity = "1";
  };
  placeCelestial(sun, dayProgress, sunVisible);
  placeCelestial(moon, nightProgress, moonVisible);

  if (lastTop !== sky.top) {
    scene.style.setProperty("--sky-top", sky.top);
    lastTop = sky.top;
  }
  if (lastBottom !== sky.bottom) {
    scene.style.setProperty("--sky-bottom", sky.bottom);
    lastBottom = sky.bottom;
  }
  if (lastGround !== sky.ground) {
    scene.style.setProperty("--sky-ground", sky.ground);
    lastGround = sky.ground;
  }
  const starsStr = sky.stars.toFixed(2);
  if (lastStarsOpacity !== starsStr) {
    scene.style.setProperty("--stars-opacity", starsStr);
    lastStarsOpacity = starsStr;
  }
  scene.style.setProperty("--orbit-progress", `${(progress * 100).toFixed(1)}%`);

  // DOM Sınıf Güncellemesi: SADECE faz değiştiğinde çalışır (Her saniye veya slider hareketinde değil!)
  if (currentPhase !== phase) {
    const prevPhase = currentPhase;
    currentPhase = phase;
    if (prevPhase) onPhaseChange(prevPhase, phase, source);
    const allPhases = ["phase-night", "phase-dawn", "phase-day", "phase-dusk"];
    document.documentElement.classList.remove(...allPhases);
    document.documentElement.classList.add("phase-" + phase);
    document.body.classList.remove(...allPhases);
    document.body.classList.add("phase-" + phase);
    scene.classList.remove(...allPhases);
    scene.classList.add("phase-" + phase);
    const timeCapsule = $(".time-slider-capsule");
    if (timeCapsule) {
      timeCapsule.classList.toggle("is-night", phase === "night");
    }
  }

  const clockText = formatMinutes(minutes) + (source === "live" ? `:${pad(new Date().getSeconds())}` : "");
  const clockEl = $("#liveClock");
  if (clockEl && clockEl.textContent !== clockText) clockEl.textContent = clockText;

  const tm = $("#timeMode");
  if (tm) {
    const modeText = source === "live" ? (window.SiteLang ? window.SiteLang.t("timeModeLive") : "CANLI SAAT") : (window.SiteLang ? window.SiteLang.t("timeModeManual") : "MANUEL AYAR");
    if (tm.textContent !== modeText) tm.textContent = modeText;
  }
  if (source === "live") {
    slider.value = Math.round(minutes);
  }
};

const updateLiveClock = () => {
  if (manualCycle) return;
  const now = new Date();
  paintWorld(now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60);
};

let sliderRaf = null;
let sliderIdleTimer = null;

slider.addEventListener("input", () => {
  manualCycle = true;
  document.body.classList.add("manual-mode");
  document.documentElement.classList.add("manual-mode");
  if (sliderRaf) cancelAnimationFrame(sliderRaf);
  sliderRaf = requestAnimationFrame(() => {
    paintWorld(Number(slider.value), "manual");
  });
  if (sliderIdleTimer) clearTimeout(sliderIdleTimer);
  sliderIdleTimer = setTimeout(() => {
    document.body.classList.remove("manual-mode");
    document.documentElement.classList.remove("manual-mode");
  }, 400);
});

slider.addEventListener("change", () => {
  if (sliderIdleTimer) clearTimeout(sliderIdleTimer);
  document.body.classList.remove("manual-mode");
  document.documentElement.classList.remove("manual-mode");
});

liveMode.addEventListener("click", () => {
  manualCycle = false;
  if (sliderIdleTimer) clearTimeout(sliderIdleTimer);
  document.body.classList.remove("manual-mode");
  document.documentElement.classList.remove("manual-mode");
  updateLiveClock();
});

window.addEventListener("languagechange", (e) => {
  const { t } = e.detail;
  const tm = $("#timeMode");
  if (tm) tm.textContent = manualCycle ? t("timeModeManual") : t("timeModeLive");
});

updateLiveClock();
setInterval(updateLiveClock, 1000);

/* ===== Living city setup ===== */
(() => {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Skyline: 2.5D Multi-layer Depth (Distant Skyline + Foreground Modern Plazas)
  const backdrop = $(".city-backdrop");

  // Uzak binalar da öndekiler gibi: cephe rengi + gerçek piksel pencere ızgarası.
  // Pencere dokusu her bina için bir kez küçük bir SVG karosu olarak üretilir
  // (gündüz / akşam / gece); DOM ve animasyon eklemez.
  const DIST_PAL = [
    ["#8a4838", "#4a2219"], ["#8a7e6e", "#4a4033"], ["#3c5678", "#1c2c40"],
    ["#2f6f6a", "#18403d"], ["#5a6577", "#2e3542"], ["#9a6a4a", "#553823"],
    ["#4f6b5a", "#28392e"], ["#6b5a7a", "#382e42"]
  ];
  const svgUrl = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  const distTile = (cols, rows, cw, ch, frame, paint) => {
    let r = "";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * cw + 2, py = y * ch + 2;
        r += `<rect x="${px}" y="${py}" width="${cw - 4}" height="${ch - 5}" fill="${frame}"/>`;
        r += paint(px + 1, py + 1, cw - 6, ch - 7);
        if (x === 0) r += `<rect x="0" y="${y * ch + ch - 2}" width="${cols * cw}" height="1" fill="rgba(0,0,0,0.22)"/>`;
      }
    }
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cw}" height="${rows * ch}" shape-rendering="crispEdges">${r}</svg>`);
  };
  const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const styleDistTower = (tower, idx) => {
    const [face, dark] = DIST_PAL[(idx * 5 + 3) % DIST_PAL.length];
    const cw = 10 + (idx % 2), ch = 13 + (idx % 3 === 0 ? 1 : 0);
    const cols = 4, rows = 5;
    const day = distTile(cols, rows, cw, ch, "#16202b", (x, y, w, h) => {
      const blind = Math.random() < 0.15;
      return rect(x, y, w, h, "#8fc7dd") + rect(x, y, 2, 2, "#e6f7fd") + (blind ? rect(x, y, w, Math.ceil(h / 2), "#dfe6ee") : "");
    });
    const lit = (chance, dimC) => (x, y, w, h) => {
      if (Math.random() < chance) {
        const c = ["#ffd35a", "#ffd35a", "#8ce0f1", "#f59e0b"][Math.floor(Math.random() * 4)];
        return rect(x, y, w, h, c) + rect(x, y, 2, 1, "#fff8e1");
      }
      return rect(x, y, w, h, dimC);
    };
    const dusk = distTile(cols, rows, cw, ch, "#121a26", lit(0.3, "#2b3952"));
    const night = distTile(cols, rows, cw, ch, "#0a0f17", lit(0.42, "#141c28"));
    tower.style.setProperty("--dt-c", face);
    tower.style.setProperty("--dt-d", dark);
    tower.style.setProperty("--dt-ts", `${cols * cw}px ${rows * ch}px`);
    tower.style.setProperty("--dt-day", day);
    tower.style.setProperty("--dt-dusk", dusk);
    tower.style.setProperty("--dt-night", night);
  };

  // 1. Distant Metropolitan Skyline (Arka plan derinlik katan atmosferik silüet)
  const distantSkyline = document.createElement("div");
  distantSkyline.className = "skyline-distant";
  distantSkyline.setAttribute("aria-hidden", "true");
  const distantHeights = [68, 86, 62, 92, 75, 98, 65, 88, 80, 95, 72, 90, 64, 82, 74, 87];
  distantHeights.forEach((h, idx) => {
    const tower = document.createElement("div");
    tower.className = "dist-tower dt-" + ((idx % 4) + 1);
    tower.style.height = h + "%";
    styleDistTower(tower, idx);
    if (h > 78) {
      const beacon = document.createElement("span");
      beacon.className = "dist-beacon";
      tower.appendChild(beacon);
    }
    distantSkyline.appendChild(tower);
  });
  backdrop.prepend(distantSkyline);

  // 2. Option 2: Retro 16-Bit Pixel Art Windows (Belirgin & Sıcak Kare Piksel Pencereler)
  const buildings = backdrop.querySelectorAll(".building");
  const winCounts = {
    p1: 28, p2: 36, p3: 45, p4: 32, p5: 24,
    p6: 42, p7: 35, p8: 28, p9: 30, p10: 36
  };

  buildings.forEach((b, bIdx) => {
    const facade = b.querySelector(".facade");
    if (!facade) return;
    facade.innerHTML = "";

    const key = [...b.classList].find(c => winCounts[c]) || "p1";
    const count = winCounts[key] || 30;

    for (let i = 0; i < count; i++) {
      const win = document.createElement("span");
      win.className = "px-win";

      // 16-bit curtains/blinds on ~25% of windows
      if ((i * 7 + bIdx) % 7 === 0) {
        win.classList.add("blind-l");
      } else if ((i * 5 + bIdx) % 8 === 0) {
        win.classList.add("blind-top");
      }

      // Protruding Window AC units on ~15% of windows in brick & classic towers
      if ((b.classList.contains("p1") || b.classList.contains("p4") || b.classList.contains("p8") || b.classList.contains("p9")) && (i % 6 === 2)) {
        const ac = document.createElement("span");
        ac.className = "window-ac";
        win.appendChild(ac);
      }

      // Cozy 16-bit night lighting palette:
      // ~45% cozy golden, ~20% cool cyan, ~10% amber, ~25% dark/sleeping room
      const rand = (i * 11 + bIdx * 3) % 10;
      if (rand === 0 || rand === 2 || rand === 5 || rand === 7) {
        win.classList.add("lit-gold");
      } else if (rand === 1 || rand === 6) {
        win.classList.add("lit-cyan");
      } else if (rand === 8) {
        win.classList.add("lit-amber");
      } else {
        win.classList.add("is-dark");
      }

      facade.appendChild(win);
    }
  });

  const track = document.createElement("div");
  track.className = "city-track";
  track.style.position = "relative";
  track.style.zIndex = "2";
  const set = document.createElement("div");
  set.className = "city-set";
  [...buildings].forEach((b) => set.appendChild(b));
  track.append(set);
  backdrop.appendChild(track);

  // 3. Living City Pixel Window Toggle (Gece ve alacakaranlıkta yaşayan oda ışığı hissi)
  let cachedWins = null;
  setInterval(() => {
    if (document.hidden) return; // Tab in background optimization
    const isDark = document.documentElement.classList.contains("phase-night") ||
                   document.documentElement.classList.contains("phase-dusk");
    if (!isDark) return;
    if (!cachedWins || !cachedWins.length) {
      cachedWins = backdrop.querySelectorAll(".px-win");
    }
    if (!cachedWins.length) return;
    const target = cachedWins[Math.floor(Math.random() * cachedWins.length)];
    if (target.classList.contains("is-dark")) {
      target.classList.remove("is-dark");
      target.classList.add(Math.random() > 0.35 ? "lit-gold" : "lit-cyan");
    } else {
      target.classList.remove("lit-gold", "lit-cyan", "lit-amber");
      target.classList.add("is-dark");
    }
  }, 5500);

  // Akşam olunca pencereler rastgele sırayla teker teker yansın.
  // Yanık pencereler önce "win-off" ile sönük başlar, sonra küçük gruplar halinde açılır.
  let rolloutTimer = null;
  const stopRollout = () => {
    if (rolloutTimer) clearInterval(rolloutTimer);
    rolloutTimer = null;
    backdrop.querySelectorAll(".px-win.win-off").forEach((w) => w.classList.remove("win-off"));
  };
  window.__winRollout = (on, totalMs) => {
    stopRollout();
    if (!on) return;
    const lit = [...backdrop.querySelectorAll(".px-win:not(.is-dark)")];
    for (let i = lit.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lit[i], lit[j]] = [lit[j], lit[i]];
    }
    lit.forEach((w) => w.classList.add("win-off"));
    const tick = 90;
    const perTick = Math.max(1, Math.ceil(lit.length / (totalMs / tick)));
    let k = 0;
    rolloutTimer = setInterval(() => {
      // Düzensiz aralık: her adımda 0..2*perTick pencere
      const n = Math.round(Math.random() * 2 * perTick);
      for (let m = 0; m < n && k < lit.length; m++) lit[k++].classList.remove("win-off");
      if (k >= lit.length) { clearInterval(rolloutTimer); rolloutTimer = null; }
    }, tick);
  };

  // Traffic: top lane drives right, bottom lane drives left
  const bottom = $(".scene-bottom");
  bottom.querySelectorAll(".car,.veh").forEach((c) => c.remove());
  const colors = ["#7658d7", "#7ebc89", "#ffd35a", "#e25d4e", "#4aa3d8", "#f27d4b", "#e8e8f0"];
  const roadEl = bottom.querySelector(".road");
  const carSvg = (kind) => {
    // 0: Classic Executive Sedan
    // 1: Sleek Sports Coupe
    // 2: Rugged Modern SUV
    // 3: Cyber / Hypercar
    // 4: Modern City Transit Bus (Şehir Otobüsü)
    if (kind === 1) {
      // Sleek Sports Car
      return `<svg viewBox="0 0 76 24" width="76" height="24">
        <path class="cb" d="M3 17v-4l8-4 16-5h22l14 7 10 2v4z"/>
        <path d="M27 4.8h22l13 6.2" fill="none" stroke="#ffffff" stroke-width="0.8" opacity="0.6"/>
        <line x1="41" y1="6" x2="41" y2="17" stroke="#111827" stroke-width="0.8" opacity="0.5"/>
        <rect x="35" y="12" width="4" height="1" rx="0.5" fill="#ffffff" opacity="0.7"/>
        <path d="M54 10.5h3v2h-3z" fill="var(--c)" stroke="#111827" stroke-width="0.7"/>
        <path class="cw" d="M29 6h16l10 5H24z"/>
        <polygon points="31,6.5 35,6.5 29,10.5 26,10.5" fill="#ffffff" class="veh-glare"/>
        <polygon points="40,6.5 43,6.5 36,10.5 34,10.5" fill="#ffffff" class="veh-glare-soft"/>
        <circle cx="46" cy="8.5" r="2.1" fill="#111827" class="veh-driver"/>
        <path d="M43 11c0-2 6-2 6 0z" fill="#111827" class="veh-driver"/>
        <line x1="50.5" y1="9" x2="52" y2="11" stroke="#111827" stroke-width="1"/>
        <polygon points="70,12 75,13 75,15 69,14" class="hl" fill="#475569"/>
        <rect class="tl" x="1" y="12" width="3" height="3" fill="#7f1d1d"/>
        <line x1="2" y1="12.5" x2="10" y2="12.5" stroke="#7f1d1d" stroke-width="1" class="tl-strip"/>
        <rect x="2" y="10.5" width="6" height="1" fill="#111827"/>
        <circle cx="2" cy="16.5" r="1.3" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.6"/>
        <circle cx="5" cy="16.5" r="1.3" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.6"/>
        <rect x="71" y="17" width="4" height="1.5" fill="#0f172a"/>
        <g class="wh">
          <!-- Rear Sports Wheel (cx=18, cy=18) -->
          <g class="wheel-group">
            <path d="M11.3 18 a6.7 6.7 0 0 1 13.4 0" fill="#090d16"/>
            <ellipse cx="18" cy="22.7" rx="5.2" ry="1.2" fill="rgba(0,0,0,0.45)"/>
            <circle cx="18" cy="18" r="5.2" fill="#090d16"/>
            <circle cx="18" cy="18" r="3.9" fill="none" stroke="#e2e8f0" stroke-width="1.1"/>
            <rect x="14.6" y="16.2" width="2.2" height="3.6" rx="0.5" fill="#ef4444"/>
            <circle cx="18" cy="18" r="2.7" fill="#1e293b"/>
            <line x1="18" y1="18" x2="18" y2="14.8" stroke="#cbd5e1" stroke-width="0.9"/>
            <line x1="18" y1="18" x2="15.2" y2="20.4" stroke="#cbd5e1" stroke-width="0.9"/>
            <line x1="18" y1="18" x2="20.8" y2="20.4" stroke="#cbd5e1" stroke-width="0.9"/>
            <line x1="18" y1="18" x2="14.8" y2="16.9" stroke="#cbd5e1" stroke-width="0.9"/>
            <line x1="18" y1="18" x2="21.2" y2="16.9" stroke="#cbd5e1" stroke-width="0.9"/>
            <circle cx="18" cy="18" r="1.1" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>
          </g>
          <!-- Front Sports Wheel (cx=58, cy=18) -->
          <g class="wheel-group">
            <path d="M51.3 18 a6.7 6.7 0 0 1 13.4 0" fill="#090d16"/>
            <ellipse cx="58" cy="22.7" rx="5.2" ry="1.2" fill="rgba(0,0,0,0.45)"/>
            <circle cx="58" cy="18" r="5.2" fill="#090d16"/>
            <circle cx="58" cy="18" r="3.9" fill="none" stroke="#e2e8f0" stroke-width="1.1"/>
            <rect x="54.6" y="16.2" width="2.2" height="3.6" rx="0.5" fill="#ef4444"/>
            <circle cx="58" cy="18" r="2.7" fill="#1e293b"/>
            <line x1="58" y1="18" x2="58" y2="14.8" stroke="#cbd5e1" stroke-width="0.9"/>
            <line x1="58" y1="18" x2="55.2" y2="20.4" stroke="#cbd5e1" stroke-width="0.9"/>
            <line x1="58" y1="18" x2="60.8" y2="20.4" stroke="#cbd5e1" stroke-width="0.9"/>
            <line x1="58" y1="18" x2="54.8" y2="16.9" stroke="#cbd5e1" stroke-width="0.9"/>
            <line x1="58" y1="18" x2="61.2" y2="16.9" stroke="#cbd5e1" stroke-width="0.9"/>
            <circle cx="58" cy="18" r="1.1" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>
          </g>
        </g>
      </svg>`;
    } else if (kind === 2) {
      // Rugged Modern SUV
      return `<svg viewBox="0 0 76 30" width="76" height="30">
        <rect x="14" y="1" width="38" height="2" rx="0.5" fill="#334155" stroke="#111827" stroke-width="0.6"/>
        <line x1="20" y1="1" x2="20" y2="3.5" stroke="#111827" stroke-width="1.2"/>
        <line x1="33" y1="1" x2="33" y2="3.5" stroke="#111827" stroke-width="1.2"/>
        <line x1="46" y1="1" x2="46" y2="3.5" stroke="#111827" stroke-width="1.2"/>
        <path class="cb" d="M2 22v-8q0-3 4-4h8l9-7h25l12 7h12q3 0 3 4v8z"/>
        <line x1="23" y1="4" x2="48" y2="4" stroke="#ffffff" stroke-width="0.8" opacity="0.6"/>
        <line x1="39" y1="4" x2="39" y2="21" stroke="#111827" stroke-width="0.8" opacity="0.5"/>
        <rect x="34" y="15" width="4" height="1" rx="0.5" fill="#ffffff" opacity="0.7"/>
        <rect x="45" y="15" width="4" height="1" rx="0.5" fill="#ffffff" opacity="0.7"/>
        <rect x="68" y="22.5" width="6" height="2" fill="#94a3b8"/>
        <path d="M58 11.5h3.5v2.5h-3.5z" fill="var(--c)" stroke="#111827" stroke-width="0.7"/>
        <path class="cw" d="M24 5h14v7H20zM41 5h15l8 7H41z"/>
        <polygon points="26,5.5 30,5.5 24,11.5 21,11.5" fill="#ffffff" class="veh-glare"/>
        <polygon points="44,5.5 48,5.5 40,11.5 37,11.5" fill="#ffffff" class="veh-glare"/>
        <circle cx="47" cy="8.5" r="2.2" fill="#111827" class="veh-driver"/>
        <path d="M44 12c0-2.5 6-2.5 6 0z" fill="#111827" class="veh-driver"/>
        <rect x="71" y="18" width="3" height="3" fill="#111827"/>
        <circle cx="72" cy="20" r="1" fill="#475569" class="fog-lamp"/>
        <rect class="hl" x="71" y="14" width="4" height="3.5" rx="0.5" fill="#475569"/>
        <rect class="tl" x="1" y="12" width="3" height="6" rx="0.5" fill="#7f1d1d"/>
        <g class="wh">
          <!-- Rear SUV Wheel (cx=17, cy=23) -->
          <g class="wheel-group">
            <path d="M9.3 23 a7.7 7.7 0 0 1 15.4 0" fill="#090d16"/>
            <ellipse cx="17" cy="28.7" rx="6.2" ry="1.4" fill="rgba(0,0,0,0.45)"/>
            <circle cx="17" cy="23" r="6.2" fill="#090d16"/>
            <circle cx="17" cy="23" r="4.7" fill="none" stroke="#e2e8f0" stroke-width="1.2"/>
            <rect x="13.2" y="21" width="2.4" height="4" rx="0.5" fill="#ef4444"/>
            <circle cx="17" cy="23" r="3.2" fill="#1e293b"/>
            <line x1="17" y1="19.2" x2="17" y2="26.8" stroke="#94a3b8" stroke-width="1"/>
            <line x1="13.5" y1="21" x2="20.5" y2="25" stroke="#94a3b8" stroke-width="1"/>
            <line x1="13.5" y1="25" x2="20.5" y2="21" stroke="#94a3b8" stroke-width="1"/>
            <circle cx="17" cy="23" r="1.3" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
          </g>
          <!-- Front SUV Wheel (cx=57, cy=23) -->
          <g class="wheel-group">
            <path d="M49.3 23 a7.7 7.7 0 0 1 15.4 0" fill="#090d16"/>
            <ellipse cx="57" cy="28.7" rx="6.2" ry="1.4" fill="rgba(0,0,0,0.45)"/>
            <circle cx="57" cy="23" r="6.2" fill="#090d16"/>
            <circle cx="57" cy="23" r="4.7" fill="none" stroke="#e2e8f0" stroke-width="1.2"/>
            <rect x="53.2" y="21" width="2.4" height="4" rx="0.5" fill="#ef4444"/>
            <circle cx="57" cy="23" r="3.2" fill="#1e293b"/>
            <line x1="57" y1="19.2" x2="57" y2="26.8" stroke="#94a3b8" stroke-width="1"/>
            <line x1="53.5" y1="21" x2="60.5" y2="25" stroke="#94a3b8" stroke-width="1"/>
            <line x1="53.5" y1="25" x2="60.5" y2="21" stroke="#94a3b8" stroke-width="1"/>
            <circle cx="57" cy="23" r="1.3" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
          </g>
        </g>
      </svg>`;
    } else if (kind === 3) {
      // Futuristic Hypercar
      return `<svg viewBox="0 0 78 22" width="78" height="22">
        <path class="cb" d="M2 16v-3l12-6 24-3h16l14 6 8 3v3z"/>
        <path d="M14 10l24-3h16l14 5" fill="none" stroke="#00ffff" stroke-width="0.9" opacity="0.85" class="veh-neon"/>
        <line x1="38" y1="4.5" x2="54" y2="4.5" stroke="#ffffff" stroke-width="0.8" opacity="0.7"/>
        <rect x="2" y="9.5" width="7" height="1.5" rx="0.5" fill="#0f172a"/>
        <line x1="8" y1="11" x2="8" y2="13" stroke="#0f172a" stroke-width="1"/>
        <path class="cw" d="M34 6h15l10 4H26z"/>
        <polygon points="36,6.5 40,6.5 32,9.5 29,9.5" fill="#ffffff" class="veh-glare"/>
        <circle cx="42" cy="7.8" r="1.8" fill="#111827" class="veh-driver"/>
        <path d="M40 10c0-1.8 4-1.8 4 0z" fill="#111827" class="veh-driver"/>
        <polygon points="72,11 77,12 77,14 71,13" class="hl" fill="#475569"/>
        <rect class="tl" x="1" y="11" width="3" height="2" fill="#7f1d1d"/>
        <line x1="1" y1="11.5" x2="9" y2="11.5" stroke="#7f1d1d" stroke-width="1" class="tl-strip"/>
        <g class="wh">
          <!-- Rear Cyber Wheel (cx=19, cy=17) -->
          <g class="wheel-group">
            <path d="M12.7 17 a6.3 6.3 0 0 1 12.6 0" fill="#090d16"/>
            <ellipse cx="19" cy="21.4" rx="4.8" ry="1" fill="rgba(0,0,0,0.45)"/>
            <circle cx="19" cy="17" r="4.8" fill="#050811"/>
            <circle cx="19" cy="17" r="3.6" fill="none" stroke="#00ffff" stroke-width="1.1" class="wh-neon"/>
            <circle cx="19" cy="17" r="2.2" fill="#0f172a"/>
            <circle cx="19" cy="17" r="1.1" fill="#00ffff"/>
          </g>
          <!-- Front Cyber Wheel (cx=60, cy=17) -->
          <g class="wheel-group">
            <path d="M53.7 17 a6.3 6.3 0 0 1 12.6 0" fill="#090d16"/>
            <ellipse cx="60" cy="21.4" rx="4.8" ry="1" fill="rgba(0,0,0,0.45)"/>
            <circle cx="60" cy="17" r="4.8" fill="#050811"/>
            <circle cx="60" cy="17" r="3.6" fill="none" stroke="#00ffff" stroke-width="1.1" class="wh-neon"/>
            <circle cx="60" cy="17" r="2.2" fill="#0f172a"/>
            <circle cx="60" cy="17" r="1.1" fill="#00ffff"/>
          </g>
        </g>
      </svg>`;
    } else if (kind === 4) {
      // Modern City Transit Bus
      return `<svg viewBox="0 0 108 34" width="108" height="34">
        <rect x="28" y="1" width="36" height="3.5" rx="1" fill="#334155" stroke="#111827" stroke-width="0.8"/>
        <line x1="32" y1="2.5" x2="60" y2="2.5" stroke="#64748b" stroke-width="0.8" stroke-dasharray="2,1.5"/>
        <rect x="34" y="0" width="24" height="1.8" rx="0.5" fill="#475569"/>
        <rect x="74" y="2" width="16" height="2.2" rx="0.5" fill="#334155" stroke="#111827" stroke-width="0.6"/>
        <path class="cb" d="M3 26v-18q0-4 5-4h90q6 0 7 6l1 16z"/>
        <line x1="8" y1="4.8" x2="98" y2="4.8" stroke="#ffffff" stroke-width="0.8" opacity="0.6"/>
        <rect x="85" y="3.5" width="18" height="4" rx="0.8" fill="#0a0f1d" stroke="#111827" stroke-width="0.8"/>
        <rect x="87" y="4.5" width="14" height="2" fill="#f59e0b" class="bus-dest-led"/>
        <rect x="104.5" y="12" width="2" height="5" rx="0.5" fill="var(--c)" stroke="#111827" stroke-width="0.6"/>
        <path class="cw" d="M86 7h16l2 12H86zM64 7h18v12H64zM42 7h18v12H42zM20 7h18v12H20zM6 7h10v12H6z"/>
        <polygon points="8,7.5 12,7.5 7,18.5 6,18.5" fill="#ffffff" class="veh-glare"/>
        <polygon points="22,7.5 26,7.5 21,18.5 20,18.5" fill="#ffffff" class="veh-glare"/>
        <polygon points="44,7.5 48,7.5 43,18.5 42,18.5" fill="#ffffff" class="veh-glare"/>
        <polygon points="66,7.5 70,7.5 65,18.5 64,18.5" fill="#ffffff" class="veh-glare"/>
        <polygon points="88,7.5 92,7.5 87,18.5 86,18.5" fill="#ffffff" class="veh-glare"/>
        <g class="bus-passengers">
          <circle cx="11" cy="11.5" r="2.2"/><path d="M8 17c0-2.5 6-2.5 6 0z"/>
          <circle cx="25" cy="11.5" r="2"/><path d="M22 17c0-2.2 6-2.2 6 0z"/>
          <circle cx="33" cy="11.5" r="2"/><path d="M30 17c0-2.2 6-2.2 6 0z"/>
          <circle cx="51" cy="11.5" r="2.2"/><path d="M48 17c0-2.5 6-2.5 6 0z"/>
          <circle cx="73" cy="11.5" r="2.2"/><path d="M70 17c0-2.5 6-2.5 6 0z"/>
          <circle cx="94" cy="11.5" r="2.3"/><path d="M91 17c0-2.5 6-2.5 6 0z"/>
          <line x1="98" y1="12" x2="100" y2="15" stroke="#111827" stroke-width="1.3"/>
        </g>
        <g stroke="#111827" stroke-width="1.2">
          <line x1="39" y1="7" x2="39" y2="25"/>
          <line x1="42" y1="7" x2="42" y2="25"/>
          <line x1="82" y1="7" x2="82" y2="25"/>
          <line x1="85" y1="7" x2="85" y2="25"/>
        </g>
        <line x1="40.5" y1="14" x2="40.5" y2="17" stroke="#ffffff" stroke-width="0.8"/>
        <line x1="83.5" y1="14" x2="83.5" y2="17" stroke="#ffffff" stroke-width="0.8"/>
        <rect class="hl" x="103" y="19" width="4" height="6" rx="0.5" fill="#475569"/>
        <rect class="tl" x="1" y="17" width="3" height="7" rx="0.5" fill="#7f1d1d"/>
        <g class="wh">
          <!-- Rear Bus Wheels (cx=26, cy=27) -->
          <g class="wheel-group">
            <path d="M18 27 a8 8 0 0 1 16 0" fill="#090d16"/>
            <ellipse cx="26" cy="33" rx="6.5" ry="1.2" fill="rgba(0,0,0,0.45)"/>
            <circle cx="26" cy="27" r="6.5" fill="#090d16"/>
            <circle cx="26" cy="27" r="4.9" fill="none" stroke="#cbd5e1" stroke-width="1.3"/>
            <circle cx="26" cy="27" r="3.4" fill="#1e293b"/>
            <circle cx="24" cy="25" r="0.4" fill="#cbd5e1"/>
            <circle cx="28" cy="25" r="0.4" fill="#cbd5e1"/>
            <circle cx="24" cy="29" r="0.4" fill="#cbd5e1"/>
            <circle cx="28" cy="29" r="0.4" fill="#cbd5e1"/>
            <circle cx="26" cy="27" r="1.4" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>
          </g>
          <!-- Front Bus Wheels (cx=82, cy=27) -->
          <g class="wheel-group">
            <path d="M74 27 a8 8 0 0 1 16 0" fill="#090d16"/>
            <ellipse cx="82" cy="33" rx="6.5" ry="1.2" fill="rgba(0,0,0,0.45)"/>
            <circle cx="82" cy="27" r="6.5" fill="#090d16"/>
            <circle cx="82" cy="27" r="4.9" fill="none" stroke="#cbd5e1" stroke-width="1.3"/>
            <circle cx="82" cy="27" r="3.4" fill="#1e293b"/>
            <circle cx="80" cy="25" r="0.4" fill="#cbd5e1"/>
            <circle cx="84" cy="25" r="0.4" fill="#cbd5e1"/>
            <circle cx="80" cy="29" r="0.4" fill="#cbd5e1"/>
            <circle cx="84" cy="29" r="0.4" fill="#cbd5e1"/>
            <circle cx="82" cy="27" r="1.4" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>
          </g>
        </g>
      </svg>`;
    } else {
      // Classic Executive Sedan
      return `<svg viewBox="0 0 74 26" width="74" height="26">
        <path class="cb" d="M2 19v-5q0-3 4-4l10-1 9-6h22l10 7h13q3 0 3 4v5z"/>
        <line x1="25" y1="4.8" x2="47" y2="4.8" stroke="#ffffff" stroke-width="0.8" opacity="0.6"/>
        <line x1="42" y1="5" x2="42" y2="18" stroke="#111827" stroke-width="0.8" opacity="0.5"/>
        <rect x="36" y="13" width="4" height="1" rx="0.5" fill="#ffffff" opacity="0.7"/>
        <rect x="46" y="13" width="4" height="1" rx="0.5" fill="#ffffff" opacity="0.7"/>
        <line x1="70" y1="14" x2="73" y2="14" stroke="#e2e8f0" stroke-width="1"/>
        <line x1="70" y1="16" x2="73" y2="16" stroke="#e2e8f0" stroke-width="1"/>
        <path d="M57 11h3v2h-3z" fill="var(--c)" stroke="#111827" stroke-width="0.7"/>
        <path class="cw" d="M27 5h14v6H20zM44 5h10l8 6H44z"/>
        <polygon points="29,5.5 33,5.5 27,10.5 24,10.5" fill="#ffffff" class="veh-glare"/>
        <polygon points="46,5.5 50,5.5 42,10.5 39,10.5" fill="#ffffff" class="veh-glare"/>
        <circle cx="49" cy="8.5" r="2.1" fill="#111827" class="veh-driver"/>
        <path d="M46 11c0-2 6-2 6 0z" fill="#111827" class="veh-driver"/>
        <line x1="53" y1="9" x2="54.5" y2="11" stroke="#111827" stroke-width="1"/>
        <rect class="hl" x="69" y="12" width="4" height="3" rx="0.5" fill="#475569"/>
        <rect class="tl" x="1" y="12" width="3" height="3.5" rx="0.5" fill="#7f1d1d"/>
        <g class="wh">
          <!-- Rear Sedan Wheel (cx=17, cy=20) -->
          <g class="wheel-group">
            <path d="M10.3 20 a6.7 6.7 0 0 1 13.4 0" fill="#090d16"/>
            <ellipse cx="17" cy="24.8" rx="5.2" ry="1.2" fill="rgba(0,0,0,0.45)"/>
            <circle cx="17" cy="20" r="5.2" fill="#090d16"/>
            <circle cx="17" cy="20" r="3.9" fill="none" stroke="#e2e8f0" stroke-width="1.1"/>
            <rect x="13.8" y="18.2" width="2" height="3.5" rx="0.5" fill="#ef4444"/>
            <circle cx="17" cy="20" r="2.7" fill="#1e293b"/>
            <line x1="13.6" y1="20" x2="20.4" y2="20" stroke="#94a3b8" stroke-width="0.8"/>
            <line x1="17" y1="16.6" x2="17" y2="23.4" stroke="#94a3b8" stroke-width="0.8"/>
            <line x1="14.6" y1="17.6" x2="19.4" y2="22.4" stroke="#94a3b8" stroke-width="0.8"/>
            <line x1="14.6" y1="22.4" x2="19.4" y2="17.6" stroke="#94a3b8" stroke-width="0.8"/>
            <circle cx="17" cy="20" r="1.1" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
          </g>
          <!-- Front Sedan Wheel (cx=56, cy=20) -->
          <g class="wheel-group">
            <path d="M49.3 20 a6.7 6.7 0 0 1 13.4 0" fill="#090d16"/>
            <ellipse cx="56" cy="24.8" rx="5.2" ry="1.2" fill="rgba(0,0,0,0.45)"/>
            <circle cx="56" cy="20" r="5.2" fill="#090d16"/>
            <circle cx="56" cy="20" r="3.9" fill="none" stroke="#e2e8f0" stroke-width="1.1"/>
            <rect x="52.8" y="18.2" width="2" height="3.5" rx="0.5" fill="#ef4444"/>
            <circle cx="56" cy="20" r="2.7" fill="#1e293b"/>
            <line x1="52.6" y1="20" x2="59.4" y2="20" stroke="#94a3b8" stroke-width="0.8"/>
            <line x1="56" y1="16.6" x2="56" y2="23.4" stroke="#94a3b8" stroke-width="0.8"/>
            <line x1="53.6" y1="17.6" x2="58.4" y2="22.4" stroke="#94a3b8" stroke-width="0.8"/>
            <line x1="53.6" y1="22.4" x2="58.4" y2="17.6" stroke="#94a3b8" stroke-width="0.8"/>
            <circle cx="56" cy="20" r="1.1" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
          </g>
        </g>
      </svg>`;
    }
  };

  const addCars = (dir, dur) => {
    // 3 vehicles per lane (reduced from 5 per lane) -> 6 vehicles total (reduced by 4 cars as requested)
    const vehicles = dir === "ltr" ? [0, 2, 4] : [1, 3, 4];
    const count = vehicles.length;
    for (let i = 0; i < count; i++) {
      const kind = vehicles[i];
      const isBus = kind === 4;
      const car = document.createElement("div");
      car.className = "veh " + dir + (isBus ? " bus" : "");
      car.innerHTML = carSvg(kind) + '<span class="headlight-beam" aria-hidden="true"></span><span class="road-light-patch" aria-hidden="true"></span>';
      const color = isBus ? (dir === "ltr" ? "#f59e0b" : "#0284c7") : colors[(i * 2 + (dir === "rtl" ? 3 : 0)) % colors.length];
      car.style.setProperty("--c", color);
      car.style.setProperty("--dur", dur + "s");
      car.style.setProperty("--delay", (-(dur / count) * i) + "s");
      bottom.insertBefore(car, roadEl);
    }
  };
  addCars("ltr", 18);
  addCars("rtl", 16);

  // Birds, leaves and wind all travel gracefully across the scene
  const life = document.createElement("div");
  life.className = "life-layer";
  life.setAttribute("aria-hidden", "true");
  $(".scene").appendChild(life);

  // Yaprak renk paleti (yapraklar initSceneFx içinde piksel sprite olarak çiziliyor)
  const leafColors = ["#e11d48", "#ea580c", "#f59e0b", "#84cc16", "#16a34a", "#b45309", "#d97706"];

  // SVG Helper 2: Anatomically Authentic Swallow Bird (Kırlangıç: Doğal Yuvarlak Baş & İnce Gaga, Çatal Kuyruk)
  const birdSvg = `<svg viewBox="0 0 30 18" width="30" height="18" class="bird-svg">
    <!-- Far Wing (Derinlik Katan Arka Kanat) -->
    <g class="b-wing-far">
      <path d="M15 7 C14 3.5, 11 0.5, 6 0 C8.5 2, 11 4.5, 12.8 7 C11.5 6, 9.5 5.5, 7.8 5.2 C10 7, 13.5 8, 15 7 Z" fill="#334155"/>
    </g>
    <!-- Bird Torso, Head, Golden Beak & Forked Tail (Gövde, Doğal Baş, Gaga ve Çatal Kuyruk) -->
    <g class="b-body-group">
      <!-- Aerodynamic Swallow Torso with Rounded Avian Head Crown & Forked Tail -->
      <path class="b-body" d="M25.5 6.7 C25 5.4, 23.5 5.2, 21.5 6.2 C19 7.0, 15 7.5, 10 8.2 C7 8.6, 4 8.2, 0.5 5.5 L4.5 8.8 L0.5 12.2 C4 9.8, 7 9.2, 10 9.6 C14 10.2, 18 10.8, 22 9.8 C24 9.2, 25.2 8.5, 25.5 7.8 Z" fill="#0f172a"/>
      <!-- Soft Amber Throat / Upper Breast Accent -->
      <path d="M25.2 7.8 C24 8.8, 22.5 9.4, 20.5 9.2 C21.5 8.2, 23.5 7.5, 25 7.4 Z" fill="#ea580c" opacity="0.85"/>
      <!-- Sharp Golden Beak Protruding Naturally Forward from Face -->
      <polygon points="28.8,7.25 25.4,6.7 25.4,7.8" fill="#f59e0b"/>
      <line x1="25.4" y1="7.25" x2="28.4" y2="7.25" stroke="#d97706" stroke-width="0.35"/>
      <!-- Naturally Placed Avian Eye with Highlight -->
      <circle cx="23.8" cy="6.6" r="0.7" fill="#ffffff" opacity="0.95"/>
      <circle cx="23.8" cy="6.6" r="0.45" fill="#000000"/>
      <circle cx="24.0" cy="6.4" r="0.18" fill="#ffffff"/>
    </g>
    <!-- Near Wing in Foreground (Ön Kanat - Hilal Biçimli Aerodinamik Kanat) -->
    <g class="b-wing-near">
      <path d="M15 7.5 C14.5 3.2, 10 0.5, 4.5 0 C7.5 2.2, 10 5, 11.8 7.6 C10.2 6.4, 8 6, 5.8 5.8 C8.8 7.8, 12 8.8, 15 7.5 Z" fill="#1e293b"/>
      <path d="M14 7 C12 4.5, 9 2.5, 5.5 1.2" stroke="#475569" stroke-width="0.7" fill="none" stroke-linecap="round"/>
    </g>
  </svg>`;

  // SVG Helper 3: Ghibli-Style Curved Breeze Swirl (Kıvrımlı Hafif Rüzgar Esintisi)
  const windSvg = (w) => `<svg viewBox="0 0 ${w} 14" width="${w}" height="14" class="wind-svg">
    <path d="M0 7 Q${w * 0.3} 1 ${w * 0.6} 7 T${w * 0.9} 7 Q${w} 7 ${w - 2} 4 Q${w - 5} 2 ${w - 3} 6" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>
  </svg>`;

  // 1. Spawn Birds: Solitary Swallows & V-Formation Migrating Flock
  for (let i = 0; i < 4; i++) {
    const bird = document.createElement("span");
    bird.className = "bird bird-solo";
    bird.style.top = `${rnd(48, 155)}px`;
    bird.style.setProperty("--dur", `${rnd(14, 21)}s`);
    bird.style.setProperty("--delay", `${-rnd(0, 20)}s`);
    bird.style.setProperty("--bob", `${rnd(-12, 18)}px`);
    bird.style.setProperty("--flap-delay", `${rnd(0, 9) / 10}s`);
    bird.innerHTML = birdSvg;
    life.appendChild(bird);
  }

  // V-Formation Flock (Göç Eden Gerçekçi V-Sürüsü: Lider Önde, Takipçiler Arkada)
  const flock = document.createElement("div");
  flock.className = "bird-flock";
  flock.style.top = `${rnd(45, 110)}px`;
  flock.style.setProperty("--dur", "20s");
  const offsets = [
    { x: 0,   y: 0 },    // Lider kırlangıç (önde)
    { x: -24, y: -13 },  // Üst kol 1. takipçi (arkada)
    { x: -24, y: 13 },   // Alt kol 1. takipçi (arkada)
    { x: -48, y: -26 },  // Üst kol 2. takipçi (daha arkada)
    { x: -48, y: 26 }    // Alt kol 2. takipçi (daha arkada)
  ];
  offsets.forEach((off, idx) => {
    const b = document.createElement("span");
    b.className = "bird flock-member";
    b.style.left = `${off.x}px`;
    b.style.top = `${off.y}px`;
    b.style.setProperty("--flap-delay", `${idx * 0.12}s`);
    b.innerHTML = birdSvg;
    flock.appendChild(b);
  });
  life.appendChild(flock);

  // 2. Savrulan yapraklar artık tek bir <canvas> üzerinde çiziliyor (initSceneFx).
  //    Renk paleti oradan da kullanılsın diye paylaşılıyor.
  window.__leafColors = leafColors;

  // 3. Spawn 2 Occasional Gentle Breeze Wisps (Nadir ve Dinlendirici Tatlı Rüzgar)
  for (let i = 0; i < 2; i++) {
    const wind = document.createElement("span");
    wind.className = "wind";
    const w = rnd(90, 140);
    wind.style.setProperty("--y", `${rnd(100, 480)}px`);
    wind.style.setProperty("--dur", `${rnd(18, 24)}s`);
    wind.style.setProperty("--delay", `${-i * 11}s`);
    wind.innerHTML = windSvg(w);
    life.appendChild(wind);
  }
})();

/* Beautiful Woodland Forest behind the Railway & Bridge */
(() => {
  const bottom = $(".scene-bottom");
  const row = document.createElement("div");
  row.className = "tree-row";

  // 1. Tall Stately Woodland Pine
  const tallPine = (w, h) => `<svg viewBox="0 0 36 76" width="${w}" height="${h}" shape-rendering="crispEdges">
    <rect class="tk" x="16" y="58" width="4" height="18"/>
    <rect class="tc4" x="4" y="44" width="28" height="18"/>
    <rect class="tc4" x="8" y="28" width="20" height="18"/>
    <rect class="tc4" x="12" y="14" width="12" height="16"/>
    <rect class="tc1" x="2" y="42" width="32" height="18"/>
    <rect class="tc1" x="6" y="26" width="24" height="18"/>
    <rect class="tc1" x="10" y="12" width="16" height="16"/>
    <rect class="tc2" x="6" y="42" width="16" height="12"/>
    <rect class="tc2" x="10" y="26" width="12" height="12"/>
    <rect class="tc2" x="14" y="12" width="8" height="10"/>
    <rect class="tc3" x="16" y="6" width="4" height="8"/>
  </svg>`;

  // 2. Broad Canopy Ancient Oak
  const broadOak = (w, h) => `<svg viewBox="0 0 52 70" width="${w}" height="${h}" shape-rendering="crispEdges">
    <rect class="tk" x="22" y="46" width="8" height="24"/>
    <rect class="tc4" x="4" y="20" width="44" height="28"/>
    <rect class="tc4" x="12" y="8" width="28" height="16"/>
    <rect class="tc1" x="2" y="18" width="48" height="26"/>
    <rect class="tc1" x="10" y="6" width="32" height="16"/>
    <rect class="tc2" x="8" y="14" width="30" height="18"/>
    <rect class="tc2" x="14" y="2" width="24" height="12"/>
    <rect class="tc3" x="14" y="10" width="12" height="8"/>
    <rect class="tc3" x="22" y="4" width="10" height="6"/>
  </svg>`;

  // 3. Golden Amber Autumn Tree
  const autumnTree = (w, h) => `<svg viewBox="0 0 46 64" width="${w}" height="${h}" shape-rendering="crispEdges">
    <rect class="tk" x="20" y="42" width="6" height="22"/>
    <rect class="tc4" x="6" y="20" width="34" height="24"/>
    <rect class="tc4" x="12" y="8" width="22" height="14"/>
    <rect class="tc1" x="4" y="18" width="38" height="24"/>
    <rect class="tc1" x="10" y="6" width="26" height="14"/>
    <rect class="tc2" x="8" y="14" width="24" height="16"/>
    <rect class="tc2" x="14" y="4" width="18" height="10"/>
    <rect class="tc3" x="14" y="10" width="10" height="6"/>
  </svg>`;

  // 4. Dense Woodland Undergrowth Bush
  const forestBush = (w, h) => `<svg viewBox="0 0 44 24" width="${w}" height="${h}" shape-rendering="crispEdges">
    <rect class="tc4" x="2" y="10" width="40" height="14"/>
    <rect class="tc1" x="0" y="8" width="44" height="14"/>
    <rect class="tc1" x="6" y="2" width="18" height="10"/>
    <rect class="tc1" x="22" y="0" width="16" height="12"/>
    <rect class="tc2" x="8" y="6" width="14" height="8"/>
    <rect class="tc3" x="24" y="4" width="10" height="6"/>
  </svg>`;

  let x = -30, n = 0;
  const maxTreeX = Math.min(Math.max((window.innerWidth || 1920) + 350, 2400), 8200);

  while (x < maxTreeX) {
    const isBush = (n % 4 === 3);
    const isPine = (n % 3 === 1);
    const isAutumn = (n % 5 === 2);

    const s = isBush ? (0.85 + Math.random() * 0.4) : (0.9 + Math.random() * 0.55);
    const el = document.createElement("div");
    
    el.className = `tree ${isBush ? "f-bush" : isPine ? "f-pine" : isAutumn ? "f-autumn" : "f-oak"}`;
    el.style.left = `${x}px`;
    el.style.bottom = "0px";
    el.style.zIndex = isBush ? 2 : (n % 2);
    el.style.setProperty("--sw", `${3.5 + Math.random() * 3.5}s`);
    el.style.setProperty("--sd", `${-Math.random() * 5}s`);
    // Ortak rüzgâr (initWind): çam sert, çalı alçak ve az eğilir; esinti soldan sağa dalga gibi geçer
    el.style.setProperty("--wn", isBush ? "windLeanBush" : isPine ? "windLeanPine" : "windLeanTree");
    el.style.setProperty("--wl", `${(Math.max(0, x) / 900).toFixed(2)}s`);

    let treeW;
    if (isBush) {
      treeW = 44 * s;
      el.innerHTML = forestBush(treeW, 24 * s);
    } else if (isPine) {
      treeW = 36 * s;
      el.innerHTML = tallPine(treeW, 76 * s);
    } else if (isAutumn) {
      treeW = 46 * s;
      el.innerHTML = autumnTree(treeW, 64 * s);
    } else {
      treeW = 52 * s;
      el.innerHTML = broadOak(treeW, 70 * s);
    }

    // Yerde duran sabit gölge (sallanan ağaçtan ayrı; filtre yok)
    const shadow = document.createElement("span");
    shadow.className = "tree-shadow";
    shadow.style.left = `${(x + treeW * 0.08).toFixed(1)}px`;
    shadow.style.width = `${(treeW * 0.84).toFixed(1)}px`;
    row.appendChild(shadow);

    x += isBush ? 28 + Math.random() * 22 : isPine ? 32 + Math.random() * 26 : isAutumn ? 36 + Math.random() * 26 : 38 + Math.random() * 28;

    row.appendChild(el);
    n++;
  }

  bottom.insertBefore(row, bottom.querySelector(".bridge"));
})();

/* Expand city skyline across the entire horizon on 2K, 4K and 8K displays */
(() => {
  const backdrop = $(".city-backdrop");
  if (!backdrop) return;
  const expandCity = () => {
    const w = Math.max(window.innerWidth || 0, document.documentElement.clientWidth || 0);
    if (w > 2000 && backdrop.children.length <= 10) {
      const originalBuildings = Array.from(backdrop.children);
      const repeats = w > 5000 ? 3 : 1;
      for (let r = 0; r < repeats; r++) {
        originalBuildings.forEach(b => {
          backdrop.appendChild(b.cloneNode(true));
        });
      }
    }
  };
  expandCity();
  window.addEventListener("resize", expandCity);
  window.addEventListener("load", expandCity);
})();

/* Occasional planes crossing the sky, alternating direction */
(() => {
  const sceneEl = $(".scene");
  const svg = `<svg viewBox="0 0 92 32" width="92" height="32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
  <!-- 1. FAR / UPPER SWEPT WING -->
  <polygon class="pw" points="40,12 32,2 40,2 50,12" fill="#cbd5e1" stroke="#334155" stroke-width="1.2"/>
  <!-- Winglet Far -->
  <line x1="32" y1="2" x2="31" y2="0.5" stroke="#ef4444" stroke-width="1.2"/>
  <!-- Far Wingtip Red Nav Light & Strobe -->
  <circle cx="31.5" cy="1" r="1.4" class="nav-red" fill="#ef4444"/>
  <circle cx="31.5" cy="1" r="1.6" class="strobe-white" fill="#ffffff"/>

  <!-- 2. FAR TURBOFAN JET ENGINE (Üst / Arka Motor) -->
  <g class="engine-far">
    <rect x="43" y="6.5" width="12" height="5" rx="1.8" fill="#94a3b8" stroke="#334155" stroke-width="0.9"/>
    <!-- Cowl Chrome Intake Lip & Turbine Core -->
    <ellipse cx="54.5" cy="9" rx="1.2" ry="2.3" fill="#cbd5e1" stroke="#334155" stroke-width="0.6"/>
    <circle cx="53.8" cy="9" r="1" fill="#0f172a"/>
    <rect x="41.5" y="7.5" width="2" height="3" fill="#334155"/> <!-- Exhaust Nozzle -->
  </g>

  <!-- 3. MAIN FUSELAGE (3D Şekillendirilmiş Gövde) -->
  <!-- Aerodynamic Fuselage Base Shell -->
  <path class="pb" d="M8 12q0-2 4-2h60q12 0 18 5-4 5-18 5H12q-4 0-4-2z" fill="#f8fafc" stroke="#334155" stroke-width="1.4"/>
  <!-- 3D Roofline Highlight (Silindirik Işık Vurgusu) -->
  <path d="M12 11h58q10 0 16 4" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.9"/>
  <!-- Lower Belly Shadow (Alt Gövde Gölgesi) -->
  <path d="M12 19h58q10 0 16-4" fill="none" stroke="#64748b" stroke-width="1" opacity="0.6"/>

  <!-- Radar Dome Seam (Burun Konisi Radom Çizgisi) -->
  <path d="M85 13.5q2 1.5 0 3" fill="none" stroke="#94a3b8" stroke-width="0.8"/>

  <!-- 4. AIRLINE TAIL FIN & LIVERY GRAPHIC (Kuyruk Dikmesi & Havayolu Logosu) -->
  <polygon class="pw" points="8,11 3,2 12,2 21,11" fill="#e2e8f0" stroke="#334155" stroke-width="1.2"/>
  <!-- Tail Livery Stripe (Kırmızı / Lacivert Havayolu Çizgisi) -->
  <polygon points="6,3.5 11,3.5 17,10 12,10" fill="#e11d48"/>
  <!-- Tail Top White Beacon / Strobe -->
  <circle cx="4" cy="2" r="1.3" class="strobe-white" fill="#ffffff"/>

  <!-- 5. MULTI-PANEL COCKPIT WINDSHIELD (Açılı Pilot Kokpit Camı) -->
  <polygon points="78,12 84,14 82,16 76,14" fill="#0f172a"/>
  <polygon points="79,12.6 83.2,14 81.5,15.4 77.2,14" fill="#38bdf8" class="cockpit-glass"/>
  <line x1="80.2" y1="13" x2="79.2" y2="15" stroke="#0f172a" stroke-width="0.8"/> <!-- Cam Direği -->

  <!-- 6. CABIN WINDOWS (Yolcu Pencereleri) -->
  <g class="pk">
    <rect x="18" y="13" width="2.5" height="3" rx="0.8"/>
    <rect x="24" y="13" width="2.5" height="3" rx="0.8"/>
    <rect x="30" y="13" width="2.5" height="3" rx="0.8"/>
    <rect x="36" y="13" width="2.5" height="3" rx="0.8"/>
    <rect x="42" y="13" width="2.5" height="3" rx="0.8"/>
    <rect x="48" y="13" width="2.5" height="3" rx="0.8"/>
    <rect x="54" y="13" width="2.5" height="3" rx="0.8"/>
    <rect x="60" y="13" width="2.5" height="3" rx="0.8"/>
    <rect x="66" y="13" width="2.5" height="3" rx="0.8"/>
  </g>

  <!-- 7. MAIN SWEPT WING (Ön / Ana Kanat) -->
  <polygon class="pw" points="40,16 56,16 44,30 28,30" fill="#cbd5e1" stroke="#334155" stroke-width="1.3"/>
  <!-- Wing Upper Highlight Line -->
  <line x1="41" y1="16.8" x2="55" y2="16.8" stroke="#ffffff" stroke-width="0.8" opacity="0.8"/>
  <!-- Winglet Main -->
  <line x1="28" y1="30" x2="27" y2="28" stroke="#e11d48" stroke-width="1.4"/>
  <!-- Green Nav Light & Strobe (Sağ Kanat Ucu Havacılık Işığı) -->
  <circle cx="27" cy="29" r="1.5" class="nav-green" fill="#22c55e"/>
  <circle cx="27" cy="29" r="1.6" class="strobe-white" fill="#ffffff"/>

  <!-- 8. NEAR TURBOFAN JET ENGINE (Ön / Ana Jet Motoru) -->
  <g class="engine-near">
    <!-- Engine Pylon Connection -->
    <rect x="42" y="19" width="4" height="3" fill="#64748b"/>
    <!-- Nacelle Cowling -->
    <rect x="38" y="21" width="15" height="6.5" rx="2.5" fill="#e2e8f0" stroke="#334155" stroke-width="1"/>
    <line x1="40" y1="22" x2="50" y2="22" stroke="#ffffff" stroke-width="0.8" opacity="0.8"/>
    <!-- Intake Cowl Lip (Gümüş Krom Halka) & Spinner -->
    <ellipse cx="52.5" cy="24.2" rx="1.5" ry="3" fill="#94a3b8" stroke="#334155" stroke-width="0.7"/>
    <circle cx="51.5" cy="24.2" r="1.2" fill="#0f172a"/>
    <rect x="36.5" y="22" width="2.5" height="4.5" fill="#334155"/> <!-- Exhaust Nozzle -->
  </g>

  <!-- 9. ANTI-COLLISION RED BEACON LIGHTS (Gövde Üstü & Altı Kırmızı Flaşör) -->
  <circle cx="48" cy="10" r="1.6" class="beacon-red" fill="#ef4444"/>
  <circle cx="48" cy="20" r="1.6" class="beacon-red" fill="#ef4444"/>
</svg>`;

  let dirRight = true;
  const fly = () => {
    if (!sceneEl) return;
    const plane = document.createElement("div");
    plane.className = "plane";
    plane.innerHTML = `<div class="pf"><span class="trail trail-top"></span><span class="trail trail-bottom"></span>${svg}</div>`;
    const top = 65 + Math.random() * 155; // Altitude range: high clear sky above buildings
    plane.style.top = `${top}px`;
    const frame = plane.querySelector(".pf");
    frame.style.transform = dirRight ? "none" : "scaleX(-1)";
    sceneEl.appendChild(plane);
    const w = window.innerWidth || 1920;
    const from = dirRight ? -360 : w + 80;
    const to = dirRight ? w + 80 : -360;
    const dur = 18000 + Math.random() * 5000;
    const anim = plane.animate(
      [
        { transform: `translate3d(${from}px,0,0)`, opacity: 0 },
        { opacity: 1, offset: 0.05 },
        { opacity: 1, offset: 0.95 },
        { transform: `translate3d(${to}px,${(Math.random() - 0.5) * 20}px,0)`, opacity: 0 }
      ],
      { duration: dur, easing: "linear" }
    );
    anim.onfinish = () => plane.remove();
    dirRight = !dirRight;
  };

  // Expose globally so user or tests can spawn a plane on demand!
  window.spawnPlane = fly;

  // Immediate launch: 1.2s on page load, then regular comfortable schedule every 18s
  setTimeout(fly, 1200);
  setInterval(fly, 18000);
})();


/* Optimized Twinkling Stars & Graceful High-Altitude Shooting Stars */
(() => {
  const sky = $(".sky");
  let starfield = sky.querySelector(".stars");
  if (!starfield) {
    starfield = document.createElement("div");
    starfield.className = "stars";
    sky.appendChild(starfield);
  }
  starfield.innerHTML = "";
  // Parıldayan yıldızlar artık .stars içindeki tek bir <canvas> üzerinde çiziliyor (initSceneFx).

  // Graceful shooting stars (Meteors in high sky, gentle realistic speed)
  const spawnShootingStar = () => {
    // Only spawn during night or dusk
    const isDark = document.body.classList.contains("phase-night") || document.body.classList.contains("phase-dusk");
    if (!isDark) {
      setTimeout(spawnShootingStar, 5000);
      return;
    }

    const meteor = document.createElement("div");
    meteor.className = "shooting-star";
    
    // High sky coordinates (between 8% and 30% from the top)
    const startX = 15 + Math.random() * 65; 
    const startY = 8 + Math.random() * 22;
    meteor.style.left = `${startX}%`;
    meteor.style.top = `${startY}%`;

    sky.appendChild(meteor);

    // Natural duration 2.4s
    setTimeout(() => {
      meteor.remove();
    }, 2500);

    // Schedule next meteor between 7 and 14 seconds
    setTimeout(spawnShootingStar, 7000 + Math.random() * 7000);
  };

  setTimeout(spawnShootingStar, 3500);
})();

  // ==========================================================================
  // HAKKIMDA & ILETISIM CATS: INTERACTIVE DUAL CAT EYE TRACKING & GROOMING
  // ==========================================================================
  const orangeCat = document.getElementById("hakkimdaCat");
  const bwCat = document.getElementById("iletisimCat");
  const vanCat = document.getElementById("cvCat");

  const eyePairs = [
    // Orange Cat eyes
    { eye: document.getElementById("catEyeL"), pupil: document.getElementById("catPupilL") },
    { eye: document.getElementById("catEyeR"), pupil: document.getElementById("catPupilR") },
    // B&W Cat eyes
    { eye: document.getElementById("catBwEyeL"), pupil: document.getElementById("catBwPupilL") },
    { eye: document.getElementById("catBwEyeR"), pupil: document.getElementById("catBwPupilR") },
    // Van Cat eyes (Odd-eyed: Left Cyan/Blue, Right Amber/Gold)
    { eye: document.getElementById("catVanEyeL"), pupil: document.getElementById("catVanPupilL") },
    { eye: document.getElementById("catVanEyeR"), pupil: document.getElementById("catVanPupilR") },
  ];

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let eyeCenters = [];

  function cacheEyeCenters() {
    eyeCenters = eyePairs.map(({ eye, pupil }) => {
      if (!eye || !pupil) return null;
      const rect = eye.getBoundingClientRect();
      return {
        pupil,
        centerX: rect.left + rect.width / 2,
        centerY: rect.top + rect.height / 2
      };
    });
  }

  cacheEyeCenters();
  window.addEventListener("resize", cacheEyeCenters, { passive: true });
  window.addEventListener("scroll", cacheEyeCenters, { passive: true });

  function updateAllCatEyes() {
    if (!eyeCenters.length) cacheEyeCenters();
    for (let i = 0; i < eyeCenters.length; i++) {
      const item = eyeCenters[i];
      if (!item) continue;

      const deltaX = mouseX - item.centerX;
      const deltaY = mouseY - item.centerY;
      const angle = Math.atan2(deltaY, deltaX);
      const distance = Math.hypot(deltaX, deltaY);

      const maxRadius = 2.4;
      const clampedDist = Math.min(maxRadius, distance / 40);

      const px = Math.cos(angle) * clampedDist;
      const py = Math.sin(angle) * clampedDist;

      item.pupil.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0)`;
    }
  }

  let eyeRaf = null;
  function queueEyeUpdate() {
    if (!eyeRaf) {
      eyeRaf = requestAnimationFrame(() => {
        updateAllCatEyes();
        eyeRaf = null;
      });
    }
  }

  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    queueEyeUpdate();
  }, { passive: true });

  window.addEventListener("touchmove", (e) => {
    if (e.touches && e.touches[0]) {
      mouseX = e.touches[0].clientX;
      mouseY = e.touches[0].clientY;
      queueEyeUpdate();
    }
  }, { passive: true });

  document.addEventListener("mouseleave", () => {
    eyePairs.forEach(({ pupil }) => {
      if (pupil) pupil.style.transform = "translate3d(0px, 0.8px, 0)";
    });
  });

  // Independent Paw-Licking Cycles for each cat
  function setupCatLicking(catElement, initialDelay, minInterval, maxInterval) {
    if (!catElement) return;
    let lickTimer = null;

    function doLick() {
      if (catElement.classList.contains("is-licking")) return;
      catElement.classList.add("is-licking");
      updateAllCatEyes();

      setTimeout(() => {
        catElement.classList.remove("is-licking");
        updateAllCatEyes();
        const nextTime = minInterval + Math.random() * (maxInterval - minInterval);
        lickTimer = setTimeout(doLick, nextTime);
      }, 2600);
    }

    lickTimer = setTimeout(doLick, initialDelay);

    catElement.addEventListener("click", (e) => {
      e.stopPropagation();
      clearTimeout(lickTimer);
      doLick();
    });
  }

  // Orange Cat grooms at its own pace (starts at 4.5s)
  setupCatLicking(orangeCat, 4500, 10000, 16000);

  // Black & White Cat grooms at its own offset pace (starts at 7.5s)
  setupCatLicking(bwCat, 7500, 11000, 17000);

  // White Van Cat grooms at its own offset pace (starts at 6.0s)
  setupCatLicking(vanCat, 6000, 10500, 16500);

  // Initial gaze towards center
  updateAllCatEyes();




// ==========================================================================
// TRENİN GÖLDEKİ YANSIMASI (CSS ile senkron)
// Eskiden her karede çalışan bir JS döngüsü trenin konumunu hesaplıyordu.
// Artık yansıma trenle AYNI CSS animasyonunu (railRun) kullanıyor: gölün sol
// kenarı kadar geri kaydırılıyor ve göl kenarında kırpılıyor. JS yalnızca
// evre değişince / yeniden boyutlanınca iki animasyonun başlangıcını eşitler.
// ==========================================================================
(function initTrainPondReflectionSync() {
  const train = document.querySelector(".rail-train");
  const follower = document.querySelector(".pond-train-reflection-follower");
  if (!train || !follower) return;

  const setPondOffset = () => {
    const trainBox = train.offsetParent;
    const pondBox = follower.offsetParent;
    if (!trainBox || !pondBox) return; // yansıma gizliyken (gündüz) ölçülemez
    const dx = pondBox.getBoundingClientRect().left - trainBox.getBoundingClientRect().left;
    follower.style.setProperty("--pond-x", dx.toFixed(1) + "px");
  };
  const railAnim = (el) => (el.getAnimations ? el.getAnimations().find((a) => a.animationName === "railRun") : null);
  // Not: startTime/updateTiming ile WAAPI üzerinden eşitlemek animasyonu ana iş
  // parçacığına düşürüyordu (ölçüldü). Bunun yerine trenin o anki ilerlemesi
  // negatif animation-delay olarak verilip animasyon bir kez yeniden başlatılır;
  // böylece yansıma kompozitörde kalır.
  const sync = () => {
    const ta = railAnim(train);
    if (!ta || !railAnim(follower)) return;
    const dur = ta.effect.getComputedTiming().duration;
    // +16 ms: yeni animasyon bir sonraki karede başladığı için bir karelik payı telafi eder
    const elapsed = (((ta.currentTime || 0) + 16) % dur + dur) % dur;
    follower.style.animationDuration = dur + "ms";
    follower.style.animationDelay = -elapsed.toFixed(0) + "ms";
    follower.style.animationName = "none";
    void follower.offsetWidth;
    follower.style.animationName = "";
    // Azaltılmış harekette tren yavaşlatılmışsa yansıma da aynı hızda koşsun
    const fa = railAnim(follower);
    if (fa && fa.playbackRate !== ta.playbackRate) fa.playbackRate = ta.playbackRate;
  };
  let refreshTimer = null;
  const refresh = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => requestAnimationFrame(() => { setPondOffset(); sync(); }), 120);
  };

  let lastPhase = "";
  const phaseOf = () => (document.documentElement.className.match(/phase-\w+/) || [""])[0];
  new MutationObserver(() => {
    const p = phaseOf();
    if (p !== lastPhase) { lastPhase = p; refresh(); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", refresh, { passive: true });
  lastPhase = phaseOf();
  refresh();
})();


// ==========================================================================
// GECE / GÜNDÜZ RENK TONLAMASI (kapsayıcı `filter` yerine)
// Eskiden .tree-row, kuğular, fıskiye, sincap alanı ve kediler gece/akşam
// `filter: brightness() saturate() sepia()` ile karartılıyordu. Filtreli bir
// kapsayıcının içinde animasyon olunca her karede yeniden rasterleştirme
// gerekiyordu. Aynı renk matrisleri burada her öğenin kendi rengine bir kez
// (yalnızca evre değişince) uygulanıyor; sonuç birebir aynı, maliyet sıfır.
// ==========================================================================
(function initPhaseTint() {
  // CSS Filter Effects 1 belirtimindeki doğrusal renk matrisleri
  const MATRIX = {
    brightness: (a) => [a, 0, 0, 0, a, 0, 0, 0, a],
    saturate: (s) => [
      0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
      0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
      0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s
    ],
    sepia: (a) => {
      const b = 1 - Math.min(1, a);
      return [
        0.393 + 0.607 * b, 0.769 - 0.769 * b, 0.189 - 0.189 * b,
        0.349 - 0.349 * b, 0.686 + 0.314 * b, 0.168 - 0.168 * b,
        0.272 - 0.272 * b, 0.534 - 0.534 * b, 0.131 + 0.869 * b
      ];
    }
  };
  // styles.css'teki eski filtrelerin birebir karşılığı
  const RULES = [
    { sel: ".tree-row", ph: { night: [["brightness", 0.55], ["saturate", 0.85]], dusk: [["brightness", 0.82], ["sepia", 0.2]], dawn: [["brightness", 0.92]] } },
    { sel: ".pond-swimmer svg, .grass-squirrel svg", ph: { night: [["brightness", 0.72]], dusk: [["brightness", 0.88], ["sepia", 0.15]] } },
    { sel: ".hakkimda-cat svg", ph: { night: [["brightness", 0.78]], dusk: [["brightness", 0.9], ["sepia", 0.12]] } },
    { sel: ".squirrel-habitat", ph: { night: [["brightness", 0.72], ["saturate", 0.85]], dusk: [["brightness", 0.88], ["sepia", 0.18]] } },
    { sel: ".pond-fountain svg", ph: { night: [["brightness", 0.72], ["saturate", 0.9]], dusk: [["brightness", 0.88], ["sepia", 0.12]] } }
  ];
  const SVG_PROPS = ["fill", "stroke", "stop-color", "flood-color"];
  const HTML_PROPS = ["background-color", "background-image", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color", "box-shadow", "color"];

  const containers = new Map(); // öğe -> kural
  RULES.forEach((rule) => document.querySelectorAll(rule.sel).forEach((el) => containers.set(el, rule)));
  if (!containers.size) return;

  const touched = new Set();
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const applyOps = (rgb, ops) => {
    let [r, g, b] = rgb;
    for (const [name, amount] of ops) {
      const m = MATRIX[name](amount);
      const nr = m[0] * r + m[1] * g + m[2] * b;
      const ng = m[3] * r + m[4] * g + m[5] * b;
      const nb = m[6] * r + m[7] * g + m[8] * b;
      r = clamp01(nr); g = clamp01(ng); b = clamp01(nb);
    }
    return [r, g, b];
  };
  const tintString = (value, ops) =>
    value.replace(/rgba?\(([^)]+)\)/g, (match, inner) => {
      const parts = inner.split(/[\s,/]+/).filter(Boolean).map(Number);
      const [r, g, b] = applyOps([parts[0] / 255, parts[1] / 255, parts[2] / 255], ops);
      const to255 = (v) => Math.round(v * 255);
      return parts.length > 3 && parts[3] !== 1
        ? `rgba(${to255(r)}, ${to255(g)}, ${to255(b)}, ${parts[3]})`
        : `rgb(${to255(r)}, ${to255(g)}, ${to255(b)})`;
    });

  const animatedProps = (el) => {
    const set = new Set();
    if (!el.getAnimations) return set;
    el.getAnimations().forEach((a) => {
      if (!a.effect || !a.effect.getKeyframes) return;
      a.effect.getKeyframes().forEach((k) => Object.keys(k).forEach((p) => set.add(p.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()))));
    });
    return set;
  };

  const restore = () => {
    touched.forEach((el) => {
      const orig = el.__tintOrig;
      if (!orig) return;
      Object.keys(orig).forEach((prop) => {
        const [val, prio] = orig[prop];
        if (val) el.style.setProperty(prop, val, prio);
        else el.style.removeProperty(prop);
      });
      el.__tintOrig = null;
    });
    touched.clear();
  };

  let currentPhase = null;
  let fadeTimer = null;
  const apply = () => {
    const cls = document.documentElement.classList;
    const phase = ["night", "dusk", "dawn", "day"].find((p) => cls.contains("phase-" + p)) || "day";
    if (phase === currentPhase) return;
    const first = currentPhase === null;
    currentPhase = phase;
    // Önceki geçiş sürüyorsa bitir: okunan renk ara değer olmasın
    clearTimeout(fadeTimer);
    document.documentElement.classList.remove("tint-fade");

    // Yumuşak geçiş için şu anki (eski fazın) tonlu değerlerini ve asıllarını sakla
    const old = [];
    if (!first) {
      touched.forEach((el) => {
        const orig = el.__tintOrig || {};
        Object.keys(orig).forEach((prop) => old.push([el, prop, el.style.getPropertyValue(prop), orig[prop][0], orig[prop][1]]));
      });
    }

    // 1) Önceki tonlamayı geri al, 2) hepsini oku, 3) hepsini yaz (tek stil hesabı)
    restore();
    // Okurken CSS geçişlerini kapat: yoksa getComputedStyle eski (tonlu) rengi döndürür
    document.documentElement.classList.add("tint-reading");
    const jobs = [];
    containers.forEach((rule, container) => {
      container.classList.add("tint-js");
      const ownOps = rule.ph[phase];
      if (!ownOps) return;
      [container, ...container.querySelectorAll("*")].forEach((el) => {
        // İç içe kapsayıcılar: önce içteki, sonra dıştaki filtre (CSS sırası)
        const ops = [];
        for (let p = el; p; p = p.parentElement) {
          const r = containers.get(p);
          if (r && r.ph[phase]) ops.push(...r.ph[phase]);
          if (p === document.body) break;
        }
        jobs.push({ el, ops });
      });
    });
    const seen = new Set();
    const writes = [];
    jobs.forEach(({ el, ops }) => {
      if (seen.has(el)) return;
      seen.add(el);
      const cs = getComputedStyle(el);
      const skip = animatedProps(el);
      const props = el instanceof SVGElement ? SVG_PROPS : HTML_PROPS;
      props.forEach((prop) => {
        if (skip.has(prop)) return;
        const val = cs.getPropertyValue(prop);
        if (!val || val.indexOf("rgb") === -1) return;
        writes.push([el, prop, tintString(val, ops)]);
      });
    });
    if (!first) {
      // Geçişler kapalıyken eski tonu geri koy ve hesaplat; sonra geçişleri açıp yeni tona geçir.
      // Böylece renkler arada asıl (gündüz) rengine sıçramadan 1.2 sn'de kayar.
      old.forEach(([el, prop, cur]) => el.style.setProperty(prop, cur, "important"));
      void document.documentElement.offsetWidth;
      old.forEach(([el, prop, , val, prio]) => {
        if (val) el.style.setProperty(prop, val, prio);
        else el.style.removeProperty(prop);
      });
      document.documentElement.classList.add("tint-fade");
      clearTimeout(fadeTimer);
      fadeTimer = setTimeout(() => document.documentElement.classList.remove("tint-fade"), 1500);
    }
    document.documentElement.classList.remove("tint-reading");
    writes.forEach(([el, prop, val]) => {
      if (!el.__tintOrig) el.__tintOrig = {};
      if (!(prop in el.__tintOrig)) el.__tintOrig[prop] = [el.style.getPropertyValue(prop), el.style.getPropertyPriority(prop)];
      el.style.setProperty(prop, val, "important");
      touched.add(el);
    });
  };

  apply();
  new MutationObserver(() => apply()).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
})();

// ==========================================================================
// SAHNE EFEKTLERİ: YILDIZ, YAPRAK, ATEŞ BÖCEĞİ
// Eskiden 60 yıldız + 18 yaprak + 10 ateş böceği ayrı DOM öğesi ve ayrı
// animasyondu. Şimdi üç küçük <canvas>; çizim motoru fx-worker.js içinde.
// Tarayıcı destekliyorsa tuvaller OffscreenCanvas olarak bir Worker'a
// devredilir: ana iş parçacığı her karede uyanmaz, CSS animasyonları
// kompozitörde kalır. Destek yoksa aynı motor burada çalışır.
// Ayrıca: görünmezken durdurma, kademeli kalite, azaltılmış hareket.
// ==========================================================================
(function initSceneFx() {
  const scene = document.querySelector(".scene");
  if (!scene) return;
  const root = document.documentElement;
  const isDark = () => root.classList.contains("phase-night") || root.classList.contains("phase-dusk");

  // ---- Azaltılmış hareket: hareket kalır ama yavaşlar ----
  const reduceMq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const motionNow = () => (reduceMq && reduceMq.matches ? 0.35 : 1);
  let motion = motionNow();
  const applyCssMotion = () => {
    if (!document.getAnimations) return;
    document.getAnimations().forEach((a) => {
      if (a.playbackRate !== motion) a.playbackRate = motion;
    });
  };
  let motionTimer = null;

  // ---- Kademeli kalite: yalnızca tuval parçacık sayısı ölçeklenir ----
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  let quality = 1;
  if (cores <= 4 || mem <= 4) quality = 0.8;
  if (cores <= 2 || mem <= 2) quality = 0.6;
  const widthFactor = Math.max(0.55, Math.min(1.4, (window.innerWidth || 1440) / 1440));

  // ---- Katmanlar ----
  const defs = [
    { id: "stars", kind: "stars", host: document.querySelector(".sky .stars"), pad: 0 },
    { id: "leaves", kind: "leaves", host: document.querySelector(".life-layer"), pad: 0 },
    { id: "ff-viaduct", kind: "fireflies", host: document.querySelector(".viaduct-fireflies-layer"), pad: 48,
      anchors: [{ x: 8, y: 35 }, { x: 24, y: 55 }, { x: 42, y: 40 }, { x: 58, y: 65 }, { x: 74, y: 45 }, { x: 88, y: 50 }] },
    { id: "ff-birch", kind: "fireflies", host: document.querySelector(".fireflies-layer"), pad: 48,
      anchors: [{ x: 12, y: 65 }, { x: 28, y: 85 }, { x: 48, y: 55 }, { x: 70, y: 75 }] }
  ].filter((d) => d.host);

  const measure = (d) => {
    const r = d.host.getBoundingClientRect();
    return {
      w: Math.max(1, Math.round(r.width + d.pad * 2)),
      h: Math.max(1, Math.round(r.height + d.pad * 2)),
      pad: d.pad,
      scale: Math.min(2, window.devicePixelRatio || 1)
    };
  };
  defs.forEach((d) => {
    if (d.kind === "fireflies") d.host.innerHTML = "";
    const c = document.createElement("canvas");
    c.className = "fx-canvas fx-" + d.kind;
    c.setAttribute("aria-hidden", "true");
    d.host.appendChild(c);
    d.canvas = c;
    d.size = measure(d);
    c.style.width = d.size.w + "px";
    c.style.height = d.size.h + "px";
    c.style.left = -d.pad + "px";
    c.style.top = -d.pad + "px";
  });

  const starHost = document.querySelector(".sky .stars");
  const starsOn = () => !starHost || parseFloat(getComputedStyle(starHost).opacity) > 0.01;
  const cfg = {
    widthFactor,
    quality,
    motion,
    dark: isDark(),
    starsOn: starsOn(),
    running: false,
    windCurve: null,
    windPeriod: 64,
    windBase: 0,
    windWall: 0,
    windRate: 1,
    leafColors: window.__leafColors || ["#e11d48", "#ea580c", "#f59e0b", "#84cc16", "#16a34a", "#b45309", "#d97706"]
  };

  // ---- Motoru başlat: Worker + OffscreenCanvas, yoksa ana iş parçacığı ----
  let send = null;
  const useWorker = "Worker" in window && defs.length && defs.every((d) => d.canvas.transferControlToOffscreen);
  const initMsg = (canvasOf) => ({
    t: "init",
    cfg,
    layers: defs.map((d) => Object.assign({ id: d.id, kind: d.kind, canvas: canvasOf(d), anchors: d.anchors }, d.size))
  });
  const startMainThread = () => {
    const boot = () => {
      if (!window.SceneFxEngine) return;
      const engine = window.SceneFxEngine();
      send = (m) => engine.handle(m);
      send(initMsg((d) => d.canvas));
      updateRunning();
    };
    if (window.SceneFxEngine) boot();
    else {
      const s = document.createElement("script");
      s.src = "fx-worker.js?v=2";
      s.onload = boot;
      document.head.appendChild(s);
    }
  };
  // Devredilmiş tuval yeniden kullanılamaz: yedeğe geçerken yenileriyle değiştir
  const replaceCanvases = () => defs.forEach((d) => {
    const c = d.canvas.cloneNode(false);
    d.canvas.replaceWith(c);
    d.canvas = c;
  });
  if (useWorker) {
    try {
      const worker = new Worker("fx-worker.js?v=2");
      const offs = defs.map((d) => d.canvas.transferControlToOffscreen());
      const msg = initMsg((d) => offs[defs.indexOf(d)]);
      worker.onerror = () => {
        worker.terminate();
        send = null;
        replaceCanvases();
        startMainThread();
      };
      worker.postMessage(msg, offs);
      send = (m) => worker.postMessage(m);
    } catch (err) {
      send = null;
      replaceCanvases();
    }
  }
  if (!send) startMainThread();

  // Mesajlar cfg'ye de işlenir: yedek motor geç yüklenirse güncel durumla başlar
  const post = (m) => {
    Object.keys(m).forEach((k) => { if (k !== "t" && k in cfg) cfg[k] = m[k]; });
    if (send) send(m);
  };

  // ---- Durum değişiklikleri (yalnızca değişince mesaj) ----
  let lastDark = cfg.dark, lastStars = cfg.starsOn;
  new MutationObserver(() => {
    const d = isDark();
    if (d !== lastDark) { lastDark = d; post({ t: "state", dark: d }); }
  }).observe(root, { attributes: true, attributeFilter: ["class"] });
  // .stars opaklığı 1.2 sn'lik geçişle değişir; saniyede bir bakmak yeterli
  setInterval(() => {
    if (document.hidden) return;
    const s = starsOn();
    if (s !== lastStars) { lastStars = s; post({ t: "state", starsOn: s }); }
  }, 1000);

  const syncMotion = () => {
    motion = motionNow();
    applyCssMotion();
    post({ t: "state", motion });
    if (motionTimer) clearInterval(motionTimer);
    // Sonradan doğan animasyonlar (kayan yıldız, uçak) için ara sıra yeniden uygula
    motionTimer = motion < 1 ? setInterval(applyCssMotion, 2000) : null;
  };
  if (reduceMq) {
    if (reduceMq.addEventListener) reduceMq.addEventListener("change", syncMotion);
    else if (reduceMq.addListener) reduceMq.addListener(syncMotion);
    if (motion < 1) syncMotion();
  }

  // Ortak rüzgâr (initWind): yapraklar ağaçlarla aynı rüzgârla savrulur
  window.addEventListener("scenewind", (e) => post(Object.assign({ t: "state" }, e.detail)));

  // ---- Boyutlandırma ----
  const resizeOne = (d) => {
    const s = measure(d);
    if (d.size && s.w === d.size.w && s.h === d.size.h && s.scale === d.size.scale) return;
    d.size = s;
    d.canvas.style.width = s.w + "px";
    d.canvas.style.height = s.h + "px";
    post(Object.assign({ t: "resize", id: d.id }, s));
  };
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(() => defs.forEach(resizeOne));
    defs.forEach((d) => ro.observe(d.host));
  }
  // Pencere olayı da dinlenir: yakınlaştırma / ekran değişince DPR değişir ama kutu boyutu aynı kalabilir
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => defs.forEach(resizeOne), 120);
  }, { passive: true });

  // ---- Görünmeyeni durdur: sekme gizli ya da sahne ekran dışında ----
  let pageVisible = !document.hidden;
  let sceneVisible = true;
  function updateRunning() {
    const run = pageVisible && sceneVisible;
    root.classList.toggle("scene-paused", !run);
    post({ t: "state", running: run });
  }
  document.addEventListener("visibilitychange", () => {
    pageVisible = !document.hidden;
    updateRunning();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      sceneVisible = entries[entries.length - 1].isIntersecting;
      updateRunning();
    }, { threshold: 0.01 }).observe(scene);
  }
  updateRunning();
})();

// ==========================================================================
// BÖLÜM 1b: ORTAK RÜZGÂR
// Tek bir rüzgâr eğrisi (0..1): yavaş değişen taban + ara sıra esinti.
// Açılışta bir kez 64 sn'lik döngü olarak üretilir ve CSS keyframe'ine
// çevrilir: ağaçlar ve sazlar "rotate" ile kompozitörde eğilir, ana iş
// parçacığı hiç uyanmaz. Esinti soldan sağa dalga gibi geçer (konuma göre
// gecikme). Tuvaldeki yapraklar aynı eğriyi saatle okur (fx-worker.js).
// ==========================================================================
(function initWind() {
  const root = document.documentElement;
  const PERIOD = 64, STEP = 0.5, N = PERIOD / STEP, TAU = Math.PI * 2;
  const ph = [Math.random() * TAU, Math.random() * TAU, Math.random() * TAU];
  const curve = [];
  for (let i = 0; i < N; i++) {
    const t = i * STEP;
    // Döngüye tam oturan, farklı periyotlu sinüsler: düzensiz ama yumuşak taban (~0.15–0.45)
    curve.push(0.3 + 0.09 * Math.sin(TAU * 2 * t / PERIOD + ph[0]) + 0.05 * Math.sin(TAU * 5 * t / PERIOD + ph[1]) + 0.03 * Math.sin(TAU * 17 * t / PERIOD + ph[2]));
  }
  // Esintiler: hızlı gelir, yavaş diner; döngüde 2–4 kez
  for (let g = 3 + Math.random() * 6; g < PERIOD - 8;) {
    const dur = 4 + Math.random() * 3, amp = 0.35 + Math.random() * 0.35;
    for (let i = Math.ceil(g / STEP); i * STEP <= g + dur && i < N; i++) {
      const p = (i * STEP - g) / dur;
      curve[i] += amp * (p < 0.25 ? Math.sin((p / 0.25) * Math.PI / 2) : Math.pow(Math.max(0, 1 - (p - 0.25) / 0.75), 2));
    }
    g += dur + 7 + Math.random() * 12;
  }
  for (let i = 0; i < N; i++) curve[i] = Math.min(1, curve[i]);

  // Eğilme açısı = (rüzgâr - 0.15) * şiddet; türüne göre dört keyframe
  const kf = (name, amp) => {
    const deg = (w) => ((w - 0.15) * amp).toFixed(2) + "deg";
    let s = "@keyframes " + name + "{";
    curve.forEach((w, i) => { s += (i / N * 100).toFixed(3) + "%{rotate:" + deg(w) + "}"; });
    return s + "100%{rotate:" + deg(curve[0]) + "}}";
  };
  const style = document.createElement("style");
  style.textContent = kf("windLeanBush", 1.6) + kf("windLeanPine", 2.6) + kf("windLeanTree", 3.2) + kf("windLeanReed", 14);
  document.head.appendChild(style);

  // Sazların gecikmesi de konumlarına göre (ağaçlarınki ağaç satırı kurulurken verildi)
  document.querySelectorAll(".water-reeds").forEach((r) => {
    r.style.setProperty("--wl", (Math.max(0, r.getBoundingClientRect().left) / 900).toFixed(2) + "s");
  });

  // Yaprak motoruna eğri + saat eşlemesi: CSS animasyonunun o anki zamanı okunur (yazılmaz)
  let probe = null;
  const sync = () => {
    if (!probe || !probe.effect) {
      const tree = document.querySelector(".tree-row .tree");
      probe = tree && tree.getAnimations ? tree.getAnimations().find((a) => /^windLean/.test(a.animationName || "")) : null;
    }
    if (!probe || probe.currentTime == null) return;
    window.dispatchEvent(new CustomEvent("scenewind", {
      detail: { windCurve: curve, windPeriod: PERIOD, windBase: probe.currentTime, windWall: Date.now(), windRate: probe.playbackRate ?? 1 }
    }));
  };
  setTimeout(sync, 600);
  setInterval(() => { if (!document.hidden && !root.classList.contains("scene-paused")) sync(); }, 10000);
  // Sahne duraklatılıp yeniden başlayınca saat kayar: hemen yeniden eşle
  let wasPaused = root.classList.contains("scene-paused");
  new MutationObserver(() => {
    const p = root.classList.contains("scene-paused");
    if (wasPaused && !p) setTimeout(sync, 50);
    wasPaused = p;
  }).observe(root, { attributes: true, attributeFilter: ["class"] });
})();

// ==========================================================================
// BÖLÜM 1b: DOĞAL HAREKET
// Aynı türden bağımsız canlılar aynı anda "tik tak" oynamasın:
// her kümeye biraz farklı hız ve başlangıç. CSS üzerinden yapılır
// (WAAPI zamanlaması animasyonu ana iş parçacığına düşürüyordu).
// Yol animasyonlarına (ördek ailesi rotası vb.) dokunulmaz.
// (İkaz ışıkları sözde öğede yanıp söndüğü için kapsam dışı.)
// ==========================================================================
(function initDesync() {
  const NAMES = new Set(["wakePulse", "koiFinFlutterT", "koiFinFlutterB", "koiBodyFlex", "koiTailPropel", "birchLeafSpin", "lilyBob"]);
  const BOXES = ".koi-swimmer, .pond-swimmer, .birch-leaf, .water-lily-cluster";
  document.querySelectorAll(BOXES).forEach((box) => {
    const f = 0.85 + Math.random() * 0.3;
    const shift = Math.random();
    [box, ...box.querySelectorAll("*")].forEach((el) => {
      const cs = getComputedStyle(el);
      if (!cs.animationName || cs.animationName === "none") return;
      const names = cs.animationName.split(",").map((n) => n.trim());
      if (!names.some((n) => NAMES.has(n))) return;
      const durs = cs.animationDuration.split(",");
      const dels = cs.animationDelay.split(",");
      const nd = [], nl = [];
      names.forEach((n, i) => {
        const d = parseFloat(durs[i % durs.length]) || 0;
        const dl = parseFloat(dels[i % dels.length]) || 0;
        if (NAMES.has(n)) {
          nd.push((d * f).toFixed(3) + "s");
          nl.push((dl * f - shift * d * f).toFixed(3) + "s");
        } else {
          nd.push(d + "s");
          nl.push(dl + "s");
        }
      });
      el.style.setProperty("animation-duration", nd.join(", "), "important");
      el.style.setProperty("animation-delay", nl.join(", "), "important");
    });
  });
})();

// ==========================================================================
// BÖLÜM 1b: PARALLAX DERİNLİK
// Fare (masaüstü) ya da cihaz eğimi (mobil) ile üç büyük katman kayar:
// uzak silüet az, binalar orta, ön plan ağaçlar çok. Yalnız "translate".
// iOS gibi izin isteyen tarayıcılarda eğim sessizce atlanır.
// ==========================================================================
(function initParallax() {
  // Geniş ekranda şehir katmanları kopyalanır (expandCity): her seferinde hepsi seçilir
  const LAYERS = [[".skyline-distant", 4], [".city-backdrop .city-track", 9], [".tree-row", 16]];
  if (!document.querySelector(".tree-row, .skyline-distant")) return;
  const root = document.documentElement;
  const reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let target = 0, shown = 0, raf = 0;
  const apply = () => {
    raf = 0;
    const v = reduce && reduce.matches ? 0 : target;
    const q = Math.round(v * 50) / 50; // 0.02 adım: gereksiz stil hesabı yok
    if (q === shown) return;
    shown = q;
    LAYERS.forEach(([sel, max]) => document.querySelectorAll(sel).forEach((el) => { el.style.translate = (-q * max).toFixed(1) + "px 0"; }));
  };
  const set = (v) => {
    if (document.hidden || root.classList.contains("scene-paused")) return;
    target = Math.max(-1, Math.min(1, v));
    if (!raf) raf = requestAnimationFrame(apply);
  };
  if (reduce && reduce.addEventListener) reduce.addEventListener("change", () => set(0));
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") set((e.clientX / Math.max(1, window.innerWidth)) * 2 - 1);
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => set(0));
  if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission !== "function") {
    let base = null, lastT = 0;
    window.addEventListener("deviceorientation", (e) => {
      if (e.gamma == null) return;
      const now = performance.now();
      if (now - lastT < 100) return;
      lastT = now;
      if (base === null) base = e.gamma;
      base += (e.gamma - base) * 0.02; // tutuş açısı değişirse yavaşça yeni ortaya uy
      set((e.gamma - base) / 20);
    }, { passive: true });
  }
})();
