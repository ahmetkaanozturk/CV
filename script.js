const $ = (selector) => document.querySelector(selector);

// ==========================================================================
// BÖLÜM 1c: PİKSEL-ART ÇİZİCİ (ağaçlar, araçlar, kuşlar)
// Çizimler sayfa açılırken bir kez üretilir (tür/varyant başına önbellek);
// her renk tonu tek <path>. Her karede JS çalışmaz: ağaç tepesi ve tekerlek
// yalnız CSS transform ile hareket eder, gövde/gövde altı sabit kalır.
// ==========================================================================
const PXART = (() => {
  const rngOf = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
  const line = (g, x0, y0, x1, y1, k) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
      for (let j = 0; j < k; j++) g.set(x + j, y, i < n * 0.4 ? "tk" : "tkd");
    }
  };

  // ---------------- AĞAÇLAR ----------------
  const blobs = (list) => (x, y) => list.some(([cx, cy, r]) => (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r);
  const PINE_TIERS = [[1, 19, 6], [9, 31, 10], [19, 45, 14], [31, 59, 17]];
  const pineTier = (x, y) => {
    let f = null;
    PINE_TIERS.forEach(([t, b, hw]) => { if (y >= t && y <= b && Math.abs(x + 0.5 - 18) <= 1.2 + hw * (y - t) / (b - t)) f = (y - t) / (b - t); });
    return f;
  };
  const TREES = {
    oak: { W: 52, H: 70, CH: 48, tx: 23, tw: 6, ttop: 42, cut: 42, n: 46, r0: 3.2, r1: 5.8, lx: 25, ly: 20,
      shape: blobs([[26, 20, 15], [13, 28, 10], [39, 27, 10], [19, 11, 9], [34, 10, 9], [26, 32, 11], [7, 33, 6], [45, 33, 6]]),
      br: [[23, 47, 12, 31, 2], [28, 47, 39, 30, 2], [25, 47, 25, 24, 2], [26, 38, 33, 22, 1], [24, 36, 17, 21, 1]],
      holes: [[15, 30, 2, 2], [33, 28, 2, 1], [22, 35, 1, 2], [29, 36, 2, 1], [10, 24, 1, 1], [40, 19, 1, 1]] },
    autumn: { W: 46, H: 64, CH: 44, tx: 20, tw: 6, ttop: 38, cut: 38, n: 40, r0: 3, r1: 5.2, lx: 22, ly: 18,
      shape: blobs([[23, 18, 13], [12, 25, 9], [34, 25, 9], [17, 10, 8], [30, 9, 8], [23, 29, 10], [6, 30, 5], [40, 30, 5]]),
      br: [[20, 43, 11, 28, 2], [24, 43, 34, 27, 2], [22, 43, 22, 22, 2]],
      holes: [[13, 27, 2, 1], [30, 26, 1, 2], [20, 32, 1, 1], [36, 18, 1, 1]] },
    pine: { W: 36, H: 76, CH: 62, tx: 16, tw: 4, ttop: 56, cut: 59, n: 44, r0: 2.2, r1: 3.4, lx: 16, ly: 22,
      shape: (x, y) => pineTier(x, y) != null,
      tierF: (x, y) => { const f = pineTier(x, y); return f == null ? 0.5 : f; },
      br: [[17, 61, 17, 12, 2]], holes: [] },
    bush: { W: 44, H: 24, CH: 22, tw: 0, cut: 21, n: 26, r0: 2.8, r1: 4.6, lx: 20, ly: 8,
      shape: blobs([[22, 14, 9], [11, 15, 8], [33, 15, 8], [16, 8, 6], [28, 8, 6], [5, 18, 4], [39, 18, 4]]),
      br: [], holes: [] }
  };

  const crownOf = (P, seed) => {
    const r = rngOf(seed), g = grid();
    const cl = [];
    for (let t = 0; cl.length < P.n && t < 4000; t++) {
      const x = 1 + r() * (P.W - 2), y = 1 + r() * (P.cut - 3);
      if (P.shape(Math.floor(x), Math.floor(y))) cl.push([x, y, P.r0 + r() * (P.r1 - P.r0)]);
    }
    cl.sort((a, b) => a[1] - b[1]); // alttaki kümeler önde
    P.br.forEach((b) => line(g, ...b));
    if (P.tw) {
      const h = P.CH - P.ttop;
      g.rect(P.tx, P.ttop, P.tw, h, "tk"); g.rect(P.tx, P.ttop, 1, h, "tkl"); g.rect(P.tx + P.tw - 2, P.ttop, 2, h, "tkd");
    }
    const leaf = new Map();
    for (let y = 0; y <= P.cut; y++) for (let x = 0; x < P.W; x++) {
      let o = null;
      for (const k of cl) if ((x + 0.5 - k[0]) ** 2 + (y + 0.5 - k[1]) ** 2 <= k[2] * k[2]) o = k;
      if (!o && !P.shape(x, y)) continue;
      let v = 0.5 * (((P.lx - x) * 0.35 + (P.ly - y) * 0.6) / 16 - Math.max(0, y - P.cut * 0.7) / 14) + (r() - 0.5) * 0.22;
      if (P.tierF) v -= 0.7 * P.tierF(x, y) - 0.25;
      if (o) {
        const dx = x + 0.5 - o[0], dy = y + 0.5 - o[1];
        v += 0.65 * (-(dx * 0.55 + dy * 0.85) / o[2]);
        if (Math.hypot(dx, dy) > o[2] - 1.1 && (dy > 0.3 || dx > 0.8)) v -= 0.75; // küme alt-sağ kenarı
      } else v -= 0.35;
      leaf.set(KEY(x, y), v > 0.58 ? "tc3" : v > 0.08 ? "tc2" : v > -0.42 ? "tc1" : "tc4");
    }
    P.holes.forEach(([x, y, w, h]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) leaf.delete(KEY(x + i, y + j)); });
    leaf.forEach((c, k) => g.set((k % 1024) - 8, Math.floor(k / 1024) - 8, c));
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(P.W * 0.15 + r() * P.W * 0.6), y = 2 + Math.floor(r() * P.cut * 0.5);
      if (g.get(x, y) === "tc2") g.set(x, y, "tc3");
    }
    return g.path(["tkd", "tk", "tkl", "tc4", "tc1", "tc2", "tc3"]);
  };

  const trunkOf = (P) => {
    const g = grid(), H = P.H, cx = Math.floor(P.W / 2), sw = Math.round(P.W * 0.55), sx = cx - Math.floor(sw / 2);
    g.rect(sx, H - 2, sw, 1, "gs"); g.rect(sx + 3, H - 3, sw - 6, 1, "gs"); g.rect(sx + 3, H - 1, sw - 6, 1, "gs");
    g.rect(cx - Math.floor(sw / 4), H - 2, Math.floor(sw / 2), 1, "gs2");
    if (P.tw) {
      const x0 = P.tx, w = P.tw;
      g.rect(x0, P.ttop + 2, w, H - P.ttop - 5, "tk");
      g.rect(x0 - 1, H - 8, w + 2, 6, "tk"); g.rect(x0 - 3, H - 4, w + 6, 2, "tk");
      g.set(x0 - 4, H - 3, "tkd"); g.set(x0 + w + 3, H - 3, "tkd");
      for (let y = P.ttop + 2; y < H - 2; y++) {
        g.set(x0, y, y > H - 9 ? "tk" : "tkl"); g.set(x0 + w - 1, y, "tkd");
        if (w > 4 && y % 5 !== 2) g.set(x0 + w - 2, y, "tkd");
      }
      for (let y = P.ttop + 4; y < H - 4; y += 3) g.set(x0 + 1 + ((y * 7) % Math.max(1, w - 3)), y, "tkd"); // kabuk çizgileri
      if (w >= 6) { const ky = P.ttop + 10; g.rect(x0 + 2, ky, 2, 2, "tkd"); g.set(x0 + 2, ky - 1, "tkl"); g.set(x0 + 1, ky + 1, "tkl"); } // budak
      g.set(x0 - 1, H - 8, "tkl"); g.set(x0 - 2, H - 4, "tkl");
    }
    [[-8, 2], [-7, 1], [7, 2], [8, 1], [-5, 1]].forEach(([dx, h]) => g.rect(cx + dx, H - 2 - h, 1, h, "tc2"));
    return g.path(["gs", "gs2", "tk", "tkl", "tkd", "tc2"]);
  };

  const treeCache = {};
  const tree = (type, w, h, variant) => {
    if (!TREES[type]) type = "oak";
    const P = TREES[type];
    const v = Math.abs(variant | 0) % 2;
    const key = type + v;
    if (!treeCache[key]) treeCache[key] = { crown: crownOf(P, 7 + v * 31 + type.length * 101), trunk: trunkOf(P) };
    const c = treeCache[key];
    return '<svg class="tr-trunk" viewBox="0 0 ' + P.W + " " + P.H + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" shape-rendering="crispEdges">' + c.trunk + "</svg>" +
      // Tepe bir HTML kabında: <svg> öğesindeki transform animasyonu kompozitöre gidemiyor
      '<span class="tr-crown" style="width:' + w.toFixed(1) + "px;height:" + (h * P.CH / P.H).toFixed(1) + 'px"><svg viewBox="0 0 ' + P.W + " " + P.CH + '" width="100%" height="100%" preserveAspectRatio="none" shape-rendering="crispEdges">' + c.crown + "</svg></span>";
  };

  // ---------------- ARAÇLAR ----------------
  // Tekerlek: 3 karelik şerit; 5 kollu jant kare başına 24° döner -> 72° = dikişsiz döngü
  let wheelSvg = null;
  const wheel = (cx, cy) => {
    if (!wheelSvg) {
      const g = grid();
      for (let f = 0; f < 3; f++) for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
        const dx = i + 0.5 - 6, dy = j + 0.5 - 6, d = Math.hypot(dx, dy);
        if (d > 5.5) continue;
        const a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
        let c;
        if (d > 4.4) c = (Math.floor(((a - f * 24 + 720) % 360) / 36) % 2) ? "wt2" : "wt";
        else if (d > 3.5) c = "wr2";
        else if (d > 1.3) {
          let best = 360;
          for (let k = 0; k < 5; k++) { const e = Math.abs(a - (k * 72 + f * 24) % 360); best = Math.min(best, e, 360 - e); }
          c = best < 16 ? "wr" : "wh2";
        } else c = "wc";
        g.set(f * 12 + i, j, c);
      }
      wheelSvg = '<svg viewBox="0 0 36 12" width="36" height="12" shape-rendering="crispEdges">' + g.path(["wt", "wt2", "wr2", "wr", "wh2", "wc"]) + "</svg>";
    }
    return '<span class="c-wheel" style="left:' + (cx - 6) + "px;top:" + (cy - 6) + 'px"><span class="c-strip">' + wheelSvg + "</span></span>";
  };

  const span = (y, a, b) => { const r = []; for (let x = a; x <= b; x++) r.push([x, y]); return r; };
  const rowsOf = (list) => list.flatMap(([y, a, b]) => span(y, a, b));
  const fill = (ys, f) => { const r = []; ys.forEach((y) => { const [a, b] = f(y); r.push([y, a, b]); }); return r; };
  const R = (a, b) => { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; };

  const CARS = {
    // 0: sedan
    0: () => ({ W: 72, H: 28, wheels: [[17, 22], [56, 22]], hl: 14, tl: 14,
      body: [...fill(R(6, 11), (y) => [23 - (y - 6), 44 + Math.round((y - 6) * 1.4)]), [12, 9, 60], [13, 5, 66], ...fill(R(14, 21), () => [3, 69]), [22, 5, 67], [10, 52, 53], [11, 52, 53]],
      win: [...fill(R(7, 11), (y) => [23 - (y - 6) + 1, 31]), ...fill(R(7, 11), (y) => [34, 44 + Math.round((y - 6) * 1.4) - 1])],
      glare: [[27, 7], [26, 8], [25, 9], [28, 7], [47, 8], [48, 9], [46, 8]],
      hi: [6, 12], hi2: [16], sh: [19, 20], sh2: [21, 22], seams: [[33, 7, 20], [50, 13, 20]],
      ex: [[39, 8, 2, 2, "kdr"], [38, 10, 4, 2, "kdr"], [29, 14, 2, 1, "khd"], [46, 14, 2, 1, "khd"], [66, 14, 3, 2, "khl"], [68, 16, 1, 1, "kind"], [3, 17, 1, 1, "kind"],
        [3, 14, 2, 3, "ktl"], [65, 19, 5, 2, "kbp"], [3, 19, 4, 2, "kbp"], [65, 20, 5, 1, "kbpd"], [3, 20, 4, 1, "kbpd"], [0, 21, 3, 1, "kex"]] }),
    // 1: spor kupe (alçak, rüzgârlık)
    1: () => ({ W: 72, H: 28, wheels: [[17, 22], [56, 22]], hl: 14, tl: 15,
      body: [[9, 31, 45], [10, 27, 48], [11, 23, 51], [12, 18, 55], [13, 6, 64], [14, 4, 68], ...fill(R(15, 21), () => [3, 69]), [22, 5, 67], [10, 2, 9], [11, 4, 4], [11, 8, 8], [12, 4, 4], [12, 8, 8]],
      win: [[10, 28, 37], [11, 24, 37], [12, 19, 37], [10, 40, 47], [11, 40, 50], [12, 40, 54]],
      glare: [[30, 10], [29, 11], [25, 12], [44, 10], [45, 11], [46, 12]],
      hi: [9, 13, 10], hi2: [16], sh: [19, 20], sh2: [21, 22], seams: [[38, 10, 20]],
      ex: [[42, 10, 2, 1, "kdr"], [41, 11, 4, 2, "kdr"], [33, 15, 2, 1, "khd"], [42, 18, 6, 1, "kln"], [64, 14, 4, 1, "khl"], [68, 16, 1, 1, "kind"], [3, 15, 3, 1, "ktl"],
        [65, 20, 5, 1, "kbpd"], [3, 20, 4, 1, "kbpd"], [0, 21, 3, 1, "kex"]] }),
    // 2: SUV (yüksek, tavan bagajı)
    2: () => ({ W: 72, H: 28, wheels: [[16, 22], [57, 22]], hl: 13, tl: 12,
      body: [[4, 17, 49], [5, 16, 50], ...fill(R(6, 10), (y) => [15, 50 + (y - 5)]), [11, 5, 64], [12, 4, 68], ...fill(R(13, 21), () => [3, 69]), [22, 4, 68], [9, 57, 58], [10, 57, 58]],
      win: [...fill(R(6, 9), () => [17, 26]), ...fill(R(6, 9), () => [29, 38]), ...fill(R(6, 9), (y) => [41, 50 + (y - 5) - 1])],
      glare: [[19, 6], [18, 7], [31, 6], [30, 7], [44, 6], [43, 7]],
      hi: [4, 11], hi2: [15], sh: [19, 20], sh2: [21, 22], seams: [[27, 11, 20], [39, 11, 20]],
      ex: [[18, 2, 28, 1, "kbpd"], [19, 3, 1, 1, "kbpd"], [44, 3, 1, 1, "kbpd"], [45, 7, 2, 2, "kdr"], [44, 9, 4, 1, "kdr"], [23, 13, 2, 1, "khd"], [35, 13, 2, 1, "khd"],
        [65, 13, 4, 2, "khl"], [66, 16, 4, 2, "kbpd"], [68, 15, 1, 1, "kind"], [3, 12, 2, 4, "ktl"], [64, 19, 6, 2, "kbp"], [2, 19, 5, 2, "kbp"], [0, 21, 2, 1, "kex"]] }),
    // 3: hiper araba (kama, koyu kanopi, neon alt ışık)
    3: () => ({ W: 72, H: 28, wheels: [[17, 22], [56, 22]], hl: 15, tl: 15,
      body: [[10, 33, 46], [11, 29, 50], [12, 25, 54], [13, 20, 59], [14, 6, 66], [15, 4, 69], ...fill(R(16, 21), () => [3, 69]), [22, 5, 67], [11, 2, 9], [12, 5, 5]],
      win: [[11, 30, 49], [12, 26, 53], [13, 22, 57]], tint: true,
      glare: [[34, 11], [33, 12], [46, 11]],
      hi: [10, 14, 11], hi2: [17], sh: [19, 20], sh2: [21, 22], seams: [],
      ex: [[40, 17, 10, 2, "kav"], [63, 15, 5, 1, "khl"], [68, 17, 1, 1, "kind"], [3, 15, 6, 1, "ktl"], [10, 23, 52, 1, "kneon"], [0, 21, 3, 1, "kex"]] }),
    // 4: şehir otobüsü (108x34)
    4: () => ({ W: 108, H: 34, wheels: [[22, 28], [88, 28]], hl: 21, tl: 20,
      body: [[2, 4, 103], ...fill(R(3, 27), () => [2, 105]), [28, 3, 104]],
      win: [...[6, 18, 30, 42, 54].flatMap((x) => fill(R(7, 14), () => [x, x + 9])), ...fill(R(7, 26), () => [70, 77]), ...fill(R(5, 18), () => [96, 104])],
      glare: [[8, 7], [7, 8], [20, 7], [19, 8], [32, 7], [44, 7], [56, 7], [98, 6], [97, 7]],
      hi: [2], hi2: [5], sh: [24, 25], sh2: [26, 27, 28], seams: [],
      ex: [[2, 18, 104, 1, "kln"], [73, 7, 2, 20, "kln"], [80, 3, 14, 2, "ksign"], [9, 11, 2, 2, "kdr"], [8, 13, 4, 2, "kdr"], [33, 11, 2, 2, "kdr"], [32, 13, 4, 2, "kdr"],
        [57, 10, 2, 2, "kdr"], [56, 12, 4, 3, "kdr"], [99, 10, 2, 2, "kdr"], [98, 12, 4, 2, "kdr"], [103, 21, 2, 3, "khl"], [104, 24, 1, 1, "kind"], [2, 20, 2, 4, "ktl"],
        [101, 26, 5, 2, "kbp"], [2, 26, 4, 2, "kbp"], [106, 8, 1, 3, "ko"], [0, 27, 3, 1, "kex"]] })
  };

  const carCache = {};
  const car = (kind) => {
    if (carCache[kind]) return carCache[kind];
    const S = CARS[kind] ? CARS[kind]() : CARS[0]();
    const g = grid(), body = new Set();
    rowsOf(S.body).forEach(([x, y]) => body.add(KEY(x, y)));
    // Tekerlek yuvaları
    S.wheels.forEach(([cx, cy]) => {
      for (let y = cy - 7; y <= cy + 1; y++) for (let x = cx - 8; x <= cx + 8; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= 6.1 * 6.1) body.delete(KEY(x, y));
    });
    const has = (x, y) => body.has(KEY(x, y));
    body.forEach((k) => {
      const x = (k % 1024) - 8, y = Math.floor(k / 1024) - 8;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (!has(x + dx, y + dy)) g.set(x + dx, y + dy, "ko"); });
    });
    body.forEach((k) => g.set((k % 1024) - 8, Math.floor(k / 1024) - 8, "kb"));
    S.wheels.forEach(([cx, cy]) => {
      for (let y = cy - 6; y <= cy; y++) for (let x = cx - 6; x <= cx + 6; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= 5.6 * 5.6 && !has(x, y)) g.set(x, y, "kav");
    });
    const onBody = (x, y) => { const c = g.get(x, y); return c === "kb" || c === "khi" || c === "khi2" || c === "ksh" || c === "ksh2"; };
    const band = (ys, c) => ys.forEach((y) => { for (let x = 0; x < S.W; x++) if (g.get(x, y) === "kb") g.set(x, y, c); });
    band(S.hi, "khi"); band(S.hi2, "khi2"); band(S.sh, "ksh"); band(S.sh2, "ksh2");
    rowsOf(S.win).forEach(([x, y]) => g.set(x, y, S.tint ? "kwt" : "kw"));
    S.glare.forEach(([x, y]) => { const c = g.get(x, y); if (c === "kw" || c === "kwt") g.set(x, y, "kg"); });
    S.seams.forEach(([x, a, b]) => { for (let y = a; y <= b; y++) if (onBody(x, y)) g.set(x, y, "kln"); });
    S.ex.forEach(([x, y, w, h, c]) => g.rect(x, y, w, h, c));
    const svg = '<svg class="car-body" viewBox="0 0 ' + S.W + " " + S.H + '" width="' + S.W + '" height="' + S.H + '" shape-rendering="crispEdges">' +
      g.path(["kav", "ko", "kb", "khi", "khi2", "ksh", "ksh2", "kln", "khd", "kw", "kwt", "kg", "kdr", "khl", "kind", "ktl", "kbp", "kbpd", "kex", "kneon", "ksign"]) + "</svg>";
    carCache[kind] = svg + S.wheels.map(([cx, cy]) => wheel(cx, cy)).join("") +
      '<span class="c-beam" style="left:' + (S.W - 3) + "px;top:" + (S.hl - 2) + 'px" aria-hidden="true"></span>' +
      '<span class="c-pool" style="left:' + (S.W + 4) + 'px" aria-hidden="true"></span>' +
      '<span class="c-tail" style="top:' + (S.tl - 3) + 'px" aria-hidden="true"></span>';
    return carCache[kind];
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

  return { tree, car, bird };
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
  perch(document.querySelector(".city-backdrop .building.p1 .roof-water-tower"), "cati", "-7px", "-15px", 31, -12); // su deposu üstü
  perch(document.querySelector(".city-backdrop .building.p8 .roof-hvac"), "cati k2", "0px", "-15px", 38, -2);      // klima kutusu (p8 mobilde de görünür)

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

  // Bölüm 1c: ağaçlar PXART.tree ile çizilir (tepe sallanır, gövde ve gölge sabit)
  let x = -30, n = 0;
  const kindCount = { bush: 0, pine: 0, autumn: 0, oak: 0 }; // varyantlar tür içinde sırayla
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

    let treeW;
    if (isBush) {
      treeW = 44 * s;
      el.innerHTML = PXART.tree("bush", treeW, 24 * s, kindCount.bush++);
    } else if (isPine) {
      treeW = 36 * s;
      el.innerHTML = PXART.tree("pine", treeW, 76 * s, kindCount.pine++);
    } else if (isAutumn) {
      treeW = 46 * s;
      el.innerHTML = PXART.tree("autumn", treeW, 64 * s, kindCount.autumn++);
    } else {
      treeW = 52 * s;
      el.innerHTML = PXART.tree("oak", treeW, 70 * s, kindCount.oak++);
    }

    // Yerdeki gölge artık gövde SVG'sinde (sabit, piksel)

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
      const tree = document.querySelector(".tree-row .tr-crown") || document.querySelector(".tree-row .tree");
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
