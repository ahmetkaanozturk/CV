const $ = (selector) => document.querySelector(selector);

// ==========================================================================
// BÖLÜM 1c: PİKSEL-ART ÇİZİCİ (kuşlar; araçlar için yalnız ışık noktaları)
// Kuş şeridi sayfa açılırken bir kez üretilir; her renk tonu tek <path>.
// Kanat çırpma yalnız CSS transform ile (kompozitörde), her karede JS çalışmaz.
// ==========================================================================
const PXART = (() => {
  // Piksel ızgarası: anahtar satır sıralı sayı -> sıralayınca yatay koşular birleşir
  const KEY = (x, y) => (y + 8) * 1024 + (x + 8);
  const grid = () => {
    const m = new Map();
    const g = {
      set(x, y, c) { if (c == null) m.delete(KEY(x, y)); else m.set(KEY(x, y), c); },
      get(x, y) { return m.get(KEY(x, y)); },
      rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.set(x + i, y + j, c); },
      path(order) {
        const by = new Map();
        m.forEach((c, k) => { if (!by.has(c)) by.set(c, []); by.get(c).push(k); });
        let s = "";
        order.forEach((c) => {
          const ks = by.get(c);
          if (!ks) return;
          ks.sort((a, b) => a - b);
          let d = "";
          for (let i = 0; i < ks.length;) {
            let n = 1;
            while (i + n < ks.length && ks[i + n] === ks[i] + n) n++;
            const x = (ks[i] % 1024) - 8, y = Math.floor(ks[i] / 1024) - 8;
            d += "M" + x + " " + y + "h" + n + "v1h-" + n + "z";
            i += n;
          }
          s += '<path class="' + c + '" d="' + d + '"/>';
        });
        return s;
      }
    };
    return g;
  };
  // ---------------- ARAÇ IŞIKLARI ----------------
  // Araç gövdesi img/sahne görseli (sahne-piksel.css); burada yalnız far/stop noktaları.
  // [genişlik, far yüksekliği, stop yüksekliği]
  const CAR_LIGHTS = { 0: [72, 14, 14], 1: [72, 14, 15], 2: [72, 13, 12], 3: [72, 15, 15], 4: [108, 21, 20] };
  const car = (kind) => {
    const [W, hl, tl] = CAR_LIGHTS[kind] || CAR_LIGHTS[0];
    return '<span class="c-beam" style="left:' + (W - 3) + "px;top:" + (hl - 2) + 'px" aria-hidden="true"></span>' +
      '<span class="c-pool" style="left:' + (W + 4) + 'px" aria-hidden="true"></span>' +
      '<span class="c-tail" style="top:' + (tl - 3) + 'px" aria-hidden="true"></span>';
  };

  // ---------------- KUŞ (kırlangıç) ----------------
  // 9 karelik şerit (30x18): 0-5 kanat çırpma, 6 süzülme, 7-8 tünemiş. Bir kez üretilir;
  // kırpıcı span içinde CSS translateX ile kare atlanır (kompozitörde, JS yok).
  let birdCache = null;
  const bird = () => {
    if (birdCache) return birdCache;
    const g = grid(), FW = 30, FN = 9, FH = 18;
    const disc = (ox, cx, cy, r, c) => {
      for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++)
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) g.set(ox + x, y, c);
    };
    // Kanat: omuzdan uca geriye kıvrık bıçak; kökte kalın, uçta sivri; ön kenarı açık
    const wing = (ox, sx, sy, tx, ty, th, c, edge) => {
      const kx = (sx + tx) / 2 - 2.5, ky = (sy + ty) / 2 + (ty < sy ? 1 : -1);
      const front = [];
      for (let i = 0; i <= 60; i++) {
        const t = i / 60, a = (1 - t) ** 2, b = 2 * (1 - t) * t, d = t * t;
        const px = a * sx + b * kx + d * tx, py = a * sy + b * ky + d * ty;
        const w = th * (1 - t * 0.85) + 0.35;
        for (let y = Math.floor(py - w); y <= py + w; y++) for (let x = Math.floor(px - w); x <= px + w; x++)
          if ((x + 0.5 - px) ** 2 + (y + 0.5 - py) ** 2 <= w * w) g.set(ox + x, y, c);
        if (edge && t > 0.15 && t < 0.8) front.push([Math.round(px + w - 0.6), Math.round(py)]);
      }
      front.forEach(([x, y]) => { if (g.get(ox + x, y) === c) g.set(ox + x, y, edge); });
    };
    const body = (ox, dy) => {
      const s = (y, a, z, c) => { for (let x = a; x <= z; x++) g.set(ox + x, y + dy, c); };
      s(7, 13, 20, "bk"); s(8, 9, 22, "bk"); s(9, 7, 24, "bk"); s(10, 9, 22, "bk"); s(11, 12, 19, "bk");
      s(10, 12, 20, "bb"); s(11, 13, 18, "bb");                                   // açık karın
      disc(ox, 23.4, 8.2 + dy, 2.6, "bk");                                          // baş
      g.set(ox + 22, 9 + dy, "bt"); g.set(ox + 23, 10 + dy, "bt"); g.set(ox + 22, 10 + dy, "bt"); // turuncu gerdan
      [[22, 6], [23, 6], [21, 7], [15, 7], [18, 7]].forEach(([x, y]) => g.set(ox + x, y + dy, "bh")); // parlak tüy
      g.set(ox + 24, 7 + dy, "be");                                                 // göz
      g.set(ox + 26, 8 + dy, "bg"); g.set(ox + 27, 8 + dy, "bg"); g.set(ox + 26, 9 + dy, "bg"); // gaga
      [[6, 8], [5, 7], [4, 7], [3, 6], [2, 6], [1, 5], [0, 5], [6, 10], [5, 10], [4, 11], [3, 11], [2, 12], [1, 12], [0, 13]]
        .forEach(([x, y]) => g.set(ox + x, y + dy, "bk"));                         // çatal kuyruk
    };
    // Çırpma döngüsü: ön kanat ucu (x, y) ve gövde yaylanması
    [[10, 0, 0], [7, 2, 0], [3, 6, 0], [7, 14, 1], [11, 17, 1], [5, 11, 0]].forEach(([tx, ty, dy], f) => {
      const ox = f * FW, sy = 8 + dy;
      wing(ox, 17, sy, tx + 4, ty < 8 ? ty + 1 : ty - 2, 1.8, "bw2");               // arka kanat
      body(ox, dy);
      wing(ox, 16, sy, tx, ty + dy, 2.3, "bw", "bw3");                              // ön kanat
    });
    { const ox = 6 * FW; wing(ox, 17, 8, 6, 3, 1.8, "bw2"); body(ox, 0); wing(ox, 16, 8, 1, 5, 2.4, "bw", "bw3"); } // süzülme
    const perched = (f, tail) => {
      const ox = f * FW;
      disc(ox, 15, 10, 3.8, "bk");
      for (let y = 8; y <= 13; y++) for (let x = 15; x <= 18; x++) if ((x + 0.5 - 15) ** 2 + (y + 0.5 - 10) ** 2 <= 3.8 ** 2) g.set(ox + x, y, "bb");
      disc(ox, 16.8, 5.5, 2.5, "bk");
      g.set(ox + 18, 7, "bt"); g.set(ox + 18, 8, "bt"); g.set(ox + 17, 7, "bt");
      g.set(ox + 16, 3, "bh"); g.set(ox + 15, 4, "bh"); g.set(ox + 18, 4, "be"); g.set(ox + 20, 5, "bg"); g.set(ox + 20, 6, "bg");
      wing(ox, 14, 7, 10, 15, 1.6, "bw", "bw3");                                    // sırtta kapalı kanat
      (tail ? [[10, 15], [9, 16], [8, 17], [11, 16], [11, 17]] : [[10, 15], [10, 16], [9, 17], [12, 15], [12, 16], [12, 17]])
        .forEach(([x, y]) => g.set(ox + x, y, "bk"));
      g.set(ox + 14, 14, "bf"); g.set(ox + 17, 14, "bf");                           // ayaklar
    };
    perched(7, false); perched(8, true);
    birdCache = '<svg viewBox="0 0 ' + FW * FN + " " + FH + '" width="' + FW * FN + '" height="' + FH + '" shape-rendering="crispEdges">' +
      g.path(["bw2", "bk", "bb", "bt", "bh", "be", "bg", "bw", "bw3", "bf"]) + "</svg>";
    return birdCache;
  };

  return { car, bird };
})();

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
// Faz değişince renkler bir anda değil, kısa bir geçişle değişsin.
// akşam pencere ışıkları teker teker yansın.
const onPhaseChange = (prev, next, source) => {
  const root = document.documentElement;
  root.classList.add("phase-fade");
  clearTimeout(phaseFadeTimer);
  phaseFadeTimer = setTimeout(() => root.classList.remove("phase-fade"), 1700);
};
let lastTop = "", lastBottom = "", lastGround = "", lastStarsOpacity = "";

// Güneş/ay yörüngesi. Masaüstünde tepe 35 px, ufuk şehir silüetinin hemen üstü. Telefonda (≤760 px) üst menü ve dil
// düğmesiyle çakışmasın diye başlığın altı ile şehir silüeti arasındaki boşlukta döner.
let arcCache = null;
// Görünen silüetin tepesi: bina görselleri kutunun altına "contain" ile oturur, kutu tepesi değil
const skylineTop = () => {
  let top = Infinity;
  document.querySelectorAll(".city-backdrop .building").forEach((b) => {
    const r = b.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const ar = (getComputedStyle(b).aspectRatio || "").split("/").map(Number);
    const h = ar.length === 2 && ar[0] > 0 ? Math.min(r.height, (r.width * ar[1]) / ar[0]) : r.height;
    top = Math.min(top, r.bottom - h);
  });
  if (top === Infinity) {
    const c = document.querySelector(".city-backdrop");
    top = c ? c.getBoundingClientRect().top : 400;
  }
  return top;
};
const celestialArc = () => {
  if (arcCache) return arcCache;
  arcCache = { peak: 35, base: 190 };
  // Güneş/ay zoom: var(--sk) ile ölçeklenir; style.top ölçeklenmemiş px ister, ekran ölçüleri z'ye bölünür
  const z = (sun && parseFloat(getComputedStyle(sun).zoom)) || 1;
  const cityEl = document.querySelector(".city-backdrop");
  if (window.innerWidth > 760 && cityEl) {
    // Masaüstü: güneş/ay şehrin arkasından doğup batar (eskiden başlığın üstünden doğuyordu)
    const size = sun ? sun.offsetHeight || 82 : 82;
    // Tepe noktası üst çubuğun (dil düğmesi, saat kapsülü) altında: öğlen güneşi düğmelerin arkasına girmesin
    const bar = document.querySelector(".topbar");
    const peak = Math.max(35, bar ? bar.getBoundingClientRect().bottom / z + 10 : 35);
    arcCache = { peak, base: Math.max(peak + 60, 190, skylineTop() / z - size * 0.5) };
  }
  if (window.innerWidth <= 760) {
    const hero = document.querySelector(".hero-copy");
    const city = document.querySelector(".city-backdrop");
    const size = sun ? sun.offsetHeight || 82 : 82;
    if (hero && city) {
      const r = hero.getBoundingClientRect();
      const h = { bottom: r.bottom / z };
      const cityTop = skylineTop() / z;
      // Kısa ekranda (ör. 375x667) başlık ile şehir arasında yer yok: tepe noktası ikinci
      // satırın (kısa soyad) sağındaki boşluğa iner; adın üst satırına çıkmaz, binalara gömülmez.
      const peak = Math.max(h.bottom - size * 0.35, Math.min(h.bottom + 12, cityTop - size - 10));
      const base = Math.max(peak + 30, cityTop - size * 0.6);
      arcCache = { peak, base };
    }
  }
  // Yatay telefon: başlık ile şehir arasında yer yok; güneş/ay ismin altından geçer,
  // şehrin arkasına yarı gömülür (isim satırına çıkmaz)
  if (window.innerHeight <= 520 && window.innerWidth > window.innerHeight) {
    const hero = document.querySelector(".hero-copy");
    if (hero) {
      const peak = hero.getBoundingClientRect().bottom / z + 4;
      arcCache = { peak, base: peak + 60 };
    }
  }
  return arcCache;
};
let arcResizeTimer = null;
window.addEventListener("resize", () => {
  arcCache = null;
  clearTimeout(arcResizeTimer);
  arcResizeTimer = setTimeout(() => resetArc(), 150);
}, { passive: true });
// İlk boyama yazı tipi ve görseller yüklenmeden olur; ölçüler değişince yörüngeyi yeniden hesapla
const resetArc = () => {
  arcCache = null;
  if (manualCycle) paintWorld(Number(slider.value), "manual");
  else updateLiveClock();
};
window.addEventListener("load", resetArc);
if (document.fonts) document.fonts.ready.then(resetArc);

// Bina pencere ışıkları (gece): 5 grup akşam 20:00-21:15 arasında sırayla yanar, gecenin ilk
// saatlerinde hepsi yanık (her binada birkaç pencere hiç yanmaz), 23:30'dan 05:30'a sırayla söner.
// t: gece yarısına göre dakika (20:00 = -240, 05:30 = 330). Görseller: img/binalar/pN-isik-0..4.png.
const LIGHT_ON = [-240, -225, -205, -185, -165];
const LIGHT_OFF = [330, 180, 90, 30, -30];
let lightKey = "";
const paintWindowLights = (minutes) => {
  const t = minutes >= 720 ? minutes - 1440 : minutes;
  let key = "";
  for (let k = 0; k < 5; k++) key += t >= LIGHT_ON[k] && t < LIGHT_OFF[k] ? "1" : "0";
  if (key === lightKey) return;
  lightKey = key;
  const root = document.querySelector(".city-backdrop");
  if (!root) return;
  for (let k = 0; k < 5; k++) {
    if (key[k] === "1") root.style.setProperty("--ls" + k, "contain");
    else root.style.removeProperty("--ls" + k);
  }
};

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
    const t = Math.max(0, Math.min(1, arcProgress));
    // Masaüstünde yörünge başlığın sağından başlar; ufka yakın güneş/ay ada binmez
    const x = window.innerWidth > 760 ? 26 + t * 70 : 4 + t * 92;
    const arc = celestialArc();
    const y = arc.base - Math.sin(t * Math.PI) * (arc.base - arc.peak);
    element.style.left = `${x.toFixed(2)}%`;
    element.style.top = `${y.toFixed(1)}px`;
    if (element.style.opacity !== "1") element.style.opacity = "1";
  };
  placeCelestial(sun, dayProgress, sunVisible);
  placeCelestial(moon, nightProgress, moonVisible);
  paintWindowLights(minutes);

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
    sliderRaf = null;
    if (manualCycle) paintWorld(Number(slider.value), "manual");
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
  if (sliderRaf) { cancelAnimationFrame(sliderRaf); sliderRaf = null; }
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

  // 1. Distant Metropolitan Skyline (Arka plan derinlik katan atmosferik silüet)
  const distantSkyline = document.createElement("div");
  distantSkyline.className = "skyline-distant";
  distantSkyline.setAttribute("aria-hidden", "true");
  backdrop.prepend(distantSkyline);

  const buildings = backdrop.querySelectorAll(".building");

  const track = document.createElement("div");
  track.className = "city-track";
  track.style.position = "relative";
  track.style.zIndex = "2";
  const set = document.createElement("div");
  set.className = "city-set";
  [...buildings].forEach((b) => set.appendChild(b));
  track.append(set);
  backdrop.appendChild(track);

  // Traffic: top lane drives right, bottom lane drives left
  const bottom = $(".scene-bottom");
  bottom.querySelectorAll(".car,.veh").forEach((c) => c.remove());
  const colors = ["#7658d7", "#7ebc89", "#ffd35a", "#e25d4e", "#4aa3d8", "#f27d4b", "#e8e8f0"];
  const roadEl = bottom.querySelector(".road");
  // Bölüm 1c: piksel-art araçlar (PXART, dosya başı)
  const carSvg = (kind) => PXART.car(kind);

  const addCars = (dir, dur) => {
    // 3 vehicles per lane (reduced from 5 per lane) -> 6 vehicles total (reduced by 4 cars as requested)
    const vehicles = dir === "ltr" ? [0, 2, 4] : [1, 3, 4];
    const count = vehicles.length;
    for (let i = 0; i < count; i++) {
      const kind = vehicles[i];
      const isBus = kind === 4;
      const car = document.createElement("div");
      car.className = "veh px " + dir + (isBus ? " bus" : "");
      car.style.setProperty("--wr", (0.22 + Math.random() * 0.08).toFixed(2) + "s");
      car.style.setProperty("--bd", (-Math.random() * 6).toFixed(2) + "s"); // fren ışıkları birlikte yanmasın
      car.innerHTML = carSvg(kind);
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

  // SVG Helper 3: Ghibli-Style Curved Breeze Swirl (Kıvrımlı Hafif Rüzgar Esintisi)
  const windSvg = (w) => `<svg viewBox="0 0 ${w} 14" width="${w}" height="14" class="wind-svg">
    <path d="M0 7 Q${w * 0.3} 1 ${w * 0.6} 7 T${w * 0.9} 7 Q${w} 7 ${w - 2} 4 Q${w - 5} 2 ${w - 3} 6" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>
  </svg>`;

  // 1. Kuşlar (Bölüm 1c): PXART.bird şeridi; kuş = kırpıcı .nb + kayan .nb-s (yalnız CSS transform/opacity)
  const birdStrip = PXART.bird();
  const makeBird = (cls, flap) => {
    const b = document.createElement("span");
    b.className = "nb " + cls;
    b.innerHTML = '<span class="nb-s">' + birdStrip + "</span>";
    b.style.setProperty("--d", (-flap).toFixed(2) + "s");
    return b;
  };
  // Tek uçan kuşlar (çırpma + süzülme)
  for (let i = 0; i < 4; i++) {
    const b = makeBird("nb-ucus", rnd(0, 36) / 10);
    b.style.top = `${rnd(48, 155)}px`;
    b.style.setProperty("--dur", `${rnd(14, 21)}s`);
    b.style.setProperty("--delay", `${-rnd(0, 20)}s`);
    b.style.setProperty("--bob", `${rnd(-12, 18)}px`);
    life.appendChild(b);
  }
  // Sürüler: V düzeni (lider önde) ve uzakta dağınık ikinci sürü (daha küçük, daha yavaş)
  const addFlock = (cls, top, dur, delay, members) => {
    const f = document.createElement("div");
    f.className = "nb-suru " + cls;
    f.style.top = `${top}px`;
    f.style.setProperty("--dur", dur + "s");
    f.style.setProperty("--delay", delay + "s");
    members.forEach(([x, y], idx) => {
      const b = makeBird("nb-uye", cls === "v" ? idx * 0.12 : rnd(0, 36) / 10);
      b.style.left = `${x}px`;
      b.style.top = `${y}px`;
      f.appendChild(b);
    });
    life.appendChild(f);
  };
  addFlock("v", rnd(45, 110), 20, 0, [[0, 26], [-24, 13], [-24, 39], [-48, 0], [-48, 52]]);
  addFlock("dag", rnd(30, 70), 34, -17, [[0, 8], [-30, 22], [-52, 2], [-70, 30], [-96, 14], [-118, 26]]);
  // Konup kalkan kuşlar: gelir, tünemiş karelerle bekler, kalkar (uçuş/tünek şeritleri opacity ile değişir)
  const perch = (host, cls, left, top, dur, delay) => {
    if (!host) return;
    const b = document.createElement("span");
    b.className = "nb nb-konar " + cls;
    b.setAttribute("aria-hidden", "true");
    b.style.left = left;
    b.style.top = top;
    b.style.setProperty("--dur", dur + "s");
    b.style.setProperty("--delay", delay + "s");
    b.innerHTML = '<span class="nb-s nb-f">' + birdStrip + '</span><span class="nb-s nb-p">' + birdStrip + "</span>";
    host.appendChild(b);
  };
  const wire = document.querySelector(".railway-catenary");
  perch(wire, "tel", "calc(24% + 16px)", "-2px", 29, -6);
  perch(wire, "tel k2", "calc(48% + 18px)", "-2px", 35, -21);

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

  // Bölüm 1c: ağaç görselleri sahne-piksel.css'te (img/sahne); burada yalnız yerleşim ve rüzgâr
  let x = -30, n = 0;
  const maxTreeX = Math.min(Math.max((window.innerWidth || 1920) + 350, 2400), 8200);

  while (x < maxTreeX) {
    const isBush = (n % 4 === 3);
    const isPine = (n % 3 === 1);
    const isAutumn = (n % 5 === 2);

    const s = isBush ? (0.85 + Math.random() * 0.4) : (0.9 + Math.random() * 0.55);
    const el = document.createElement("div");
    
    el.className = `tree px ${isBush ? "f-bush" : isPine ? "f-pine" : isAutumn ? "f-autumn" : "f-oak"}`;
    el.style.left = `${x}px`;
    el.style.bottom = "0px";
    el.style.zIndex = isBush ? 2 : (n % 2);
    el.style.setProperty("--sw", `${3.5 + Math.random() * 3.5}s`);
    el.style.setProperty("--sd", `${-Math.random() * 5}s`);
    // Ortak rüzgâr (initWind): çam sert, çalı alçak ve az eğilir; esinti soldan sağa dalga gibi geçer
    el.style.setProperty("--wn", isBush ? "windLeanBush" : isPine ? "windLeanPine" : "windLeanTree");
    el.style.setProperty("--wl", `${(Math.max(0, x) / 900).toFixed(2)}s`);

    x += isBush ? 28 + Math.random() * 22 : isPine ? 32 + Math.random() * 26 : isAutumn ? 36 + Math.random() * 26 : 38 + Math.random() * 28;

    row.appendChild(el);
    n++;
  }

  bottom.insertBefore(row, bottom.querySelector(".bridge"));
})();

/* Occasional planes crossing the sky, alternating direction */
(() => {
  const sceneEl = $(".scene");
  let dirRight = true;
  const fly = () => {
    if (document.hidden) return;
    if (!sceneEl) return;
    const plane = document.createElement("div");
    plane.className = "plane";
    plane.innerHTML = `<div class="pf"><span class="trail trail-top"></span><span class="trail trail-bottom"></span></div>`;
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
    // Sağa doğru ~320 px gider: dar ekranda solda doğsun ki ekranda görünsün
    const startX = innerWidth < 768 ? Math.random() * 30 : 8 + Math.random() * 55;
    const startY = 6 + Math.random() * 14; // binalara inmesin: yüksek gökte kalır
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
    { sel: ".hakkimda-cat svg", ph: { night: [["brightness", 0.78]], dusk: [["brightness", 0.9], ["sepia", 0.12]] } },
    { sel: ".squirrel-habitat", ph: { night: [["brightness", 0.72], ["saturate", 0.85]], dusk: [["brightness", 0.88], ["sepia", 0.18]] } }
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
    // Düzen ölçüsü (offsetWidth): .scene-bottom zoom'u tuvale bir kez daha uygulanmasın
    return {
      w: Math.max(1, Math.round(d.host.offsetWidth + d.pad * 2)),
      h: Math.max(1, Math.round(d.host.offsetHeight + d.pad * 2)),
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
  style.textContent = kf("windLeanBush", 1.6) + kf("windLeanPine", 2.6) + kf("windLeanTree", 3.2);
  document.head.appendChild(style);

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

// ==========================================================================
// TREN YANSIMASI: gece trenin yanan pencereleri gölün suyunda trenle birlikte kayar.
// Şerit, trenin railRun animasyonuyla aynı başlangıç zamanını paylaşan bir WAAPI
// animasyonudur (kare başına JS yok); konumlar yalnız boyut değişince yeniden ölçülür.
// ==========================================================================
(function initTrainReflection() {
  const train = document.querySelector(".rail-train");
  const pond = document.querySelector(".water-pond");
  if (!train || !pond || !train.getAnimations) return;
  const root = document.documentElement;
  const box = document.createElement("div");
  box.className = "train-yansima";
  box.setAttribute("aria-hidden", "true");
  const strip = document.createElement("span");
  box.appendChild(strip);
  pond.appendChild(box);
  let refAnim = null;
  const sync = () => {
    const a = train.getAnimations().find((x) => x.animationName === "railRun");
    if (!a) return;
    const timing = a.effect.getComputedTiming();
    const delay = timing.delay || 0;
    const dur = Number(timing.duration) || 0;
    if (!dur) return;
    const keep = a.currentTime;
    // Başlangıç ve bitiş konumu: animasyon kısa süre o anlara alınıp ölçülür (aynı görevde, kare çizilmez)
    a.currentTime = delay;
    const x0 = train.getBoundingClientRect().left;
    a.currentTime = delay + dur * 0.9999;
    const x1 = train.getBoundingClientRect().left;
    a.currentTime = keep;
    const br = box.getBoundingClientRect();
    const z = box.offsetWidth ? br.width / box.offsetWidth : 1;
    strip.style.width = (train.getBoundingClientRect().width / z).toFixed(1) + "px";
    if (refAnim) refAnim.cancel();
    refAnim = strip.animate(
      [{ transform: `translateX(${((x0 - br.left) / z).toFixed(1)}px)` },
        { transform: `translateX(${((x1 - br.left) / z).toFixed(1)}px)` }],
      { duration: dur, delay, iterations: Infinity, easing: "linear" }
    );
    if (a.playState === "running" && a.startTime != null) refAnim.startTime = a.startTime;
    else { refAnim.currentTime = a.currentTime; refAnim.pause(); }
  };
  const later = () => setTimeout(sync, 60);
  later();
  window.addEventListener("load", later);
  let rt = null;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(sync, 200); }, { passive: true });
  let wasPaused = root.classList.contains("scene-paused");
  new MutationObserver(() => {
    const p = root.classList.contains("scene-paused");
    if (p && !wasPaused && refAnim) refAnim.pause();
    if (!p && wasPaused) later();
    wasPaused = p;
  }).observe(root, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) later(); });
})();
