// Sahne parçacık motoru: yıldızlar, savrulan yapraklar, ateş böcekleri.
// Tercihen bir Web Worker içinde OffscreenCanvas'a çizer; böylece ana iş
// parçacığı her karede uyanmaz ve CSS animasyonları tamamen kompozitörde kalır.
// Tarayıcı OffscreenCanvas desteklemiyorsa script.js bu dosyayı normal betik
// olarak yükler ve aynı motor ana iş parçacığında çalışır (self === window).
// Piksel-art: yumuşatma kapalı, tam sayı koordinatlar.
(function () {
  "use strict";

  function createSceneFxEngine() {
    var TAU = Math.PI * 2;
    var rand = function (a, b) { return a + Math.random() * (b - a); };
    var pickOne = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
    var makeCanvas = function (w, h) {
      if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
      var c = document.createElement("canvas");
      c.width = w; c.height = h;
      return c;
    };
    var raf = typeof self.requestAnimationFrame === "function"
      ? function (fn) { return self.requestAnimationFrame(fn); }
      : function (fn) { return setTimeout(function () { fn(performance.now()); }, 16); };

    var state = { dark: false, starsOn: true, motion: 1, running: false, quality: 1, windCurve: null, windPeriod: 64, windBase: 0, windWall: 0, windRate: 1 };
    var layers = {};
    var clock = 0, last = 0, loopActive = false;
    var probeFrames = 0, probeTime = 0, probed = false;

    // ---------- yardımcılar ----------
    var glowSprite = function (size, stops) {
      var c = makeCanvas(size, size);
      var g = c.getContext("2d");
      var grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(function (s) { grad.addColorStop(s[0], s[1]); });
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    };
    var shade = function (hex, f) {
      var n = parseInt(hex.slice(1), 16);
      var c = function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); };
      return "rgb(" + c(n >> 16) + "," + c((n >> 8) & 255) + "," + c(n & 255) + ")";
    };

    // ---------- 1. yıldızlar ----------
    var stars = [];
    var starColors = ["#ffffff", "#ffffff", "#ffffff", "#e6f3ff", "#fff6d8", "#dbeaff"];
    var starGlow = null;
    var buildStars = function (widthFactor) {
      stars = [];
      var total = Math.round(140 * widthFactor);
      for (var i = 0; i < total; i++) {
        var r = Math.random();
        stars.push({
          x: Math.random() * 0.98,
          y: Math.random() * 0.42,
          size: r < 0.12 ? 3 : r < 0.45 ? 2 : 1,
          period: rand(1.6, 5.2),
          phase: Math.random() * TAU,
          color: pickOne(starColors)
        });
      }
      starGlow = glowSprite(16, [[0, "rgba(255,255,255,0.95)"], [0.35, "rgba(180,230,255,0.55)"], [1, "rgba(180,230,255,0)"]]);
    };
    var drawStars = function (L, t) {
      var ctx = L.ctx, w = L.w, h = L.h;
      ctx.clearRect(0, 0, w, h);
      if (!state.starsOn) return;
      var count = Math.round(stars.length * state.quality);
      for (var i = 0; i < count; i++) {
        var s = stars[i];
        var k = 0.5 + 0.5 * Math.sin((t / s.period) * TAU + s.phase);
        var alpha = 0.2 + 0.78 * k * k * (3 - 2 * k); // ease-in-out parıltı
        var x = Math.round(s.x * w), y = Math.round(s.y * h);
        if (s.size >= 2) {
          ctx.globalAlpha = alpha * (s.size === 3 ? 0.9 : 0.55);
          var gs = s.size === 3 ? 12 + Math.round(k * 4) : 8;
          ctx.drawImage(starGlow, x - gs / 2 + 0.5, y - gs / 2 + 0.5, gs, gs);
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        if (s.size === 3) {
          ctx.fillRect(x - 1, y - 1, 3, 3);
          if (k > 0.55) { ctx.fillRect(x - 3, y, 7, 1); ctx.fillRect(x, y - 3, 1, 7); }
        } else {
          ctx.fillRect(x, y, s.size, s.size);
        }
      }
      ctx.globalAlpha = 1;
    };

    // ---------- 2. yapraklar ----------
    var LEAF_SHAPES = [
      [".....X.....", "..X..X..X..", "..XX.X.XX..", "X.XXXXXXX.X", ".XXXXXXXXX.", "..XXXXXXX..", ".XXXXXXXXX.", "X...XXX...X", ".....X.....", ".....X.....", ".....X....."],
      ["....X....", "...XXX...", "..XXXXX..", ".XXXXXXX.", "XXXXXXXXX", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX..", "...XXX...", "....X....", "....X...."],
      ["...XXX...", "..XXXXX..", ".XXXXXXX.", "..XXXXX..", ".XXXXXXX.", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX..", ".XXXXXXX.", "..XXXXX..", "...XXX...", "....X...."]
    ];
    var leafSprite = function (shapeIdx, color) {
      var rows = LEAF_SHAPES[shapeIdx];
      var c = makeCanvas(rows[0].length, rows.length);
      var g = c.getContext("2d");
      var mid = Math.floor(rows[0].length / 2);
      rows.forEach(function (row, y) {
        for (var x = 0; x < row.length; x++) {
          if (row[x] !== "X") continue;
          var f = 1; // 3 ton: sol kenar açık, sağ kenar koyu, orta damar
          if (x === mid && y > 0 && y < rows.length - 1) f = 0.72;
          else if (x < mid - 1 && row[x - 1] !== "X") f = 1.18;
          else if (x > mid + 1 && row[x + 1] !== "X") f = 0.82;
          g.fillStyle = shade(color, f);
          g.fillRect(x, y, 1, 1);
        }
      });
      return c;
    };
    var leaves = [];
    var buildLeaves = function (widthFactor, colors) {
      leaves = [];
      var cache = {};
      var total = Math.round(30 * Math.max(0.7, widthFactor));
      for (var i = 0; i < total; i++) {
        var dur = rand(8, 16);
        var color = pickOne(colors);
        var key = (i % 3) + color;
        if (!cache[key]) cache[key] = leafSprite(i % 3, color);
        leaves.push({
          y0: rand(80, 520), dur: dur, p: Math.random(), fall: rand(140, 320),
          sway: rand(1.8, 3.2), swayAmp: rand(14, 26),
          spin: rand(2.5, 5.5) * (Math.random() < 0.5 ? -1 : 1),
          tumble: rand(1.6, 3.4), phase: Math.random() * TAU, sprite: cache[key]
        });
      }
    };
    var easeInOut = function (p) { return p * p * (3 - 2 * p); };
    // Ortak rüzgâr: sayfadaki CSS eğrisinin aynısı, duvar saatiyle eşlenir.
    // lagSec: esinti soldan sağa geçer (ağaçlardaki konum gecikmesiyle aynı, 900 px/sn)
    var windAt = function (lagSec) {
      var c = state.windCurve;
      if (!c || !c.length) return 0.3;
      var P = state.windPeriod;
      var t = ((state.windBase + (Date.now() - state.windWall) * state.windRate) / 1000 - lagSec) % P;
      if (t < 0) t += P;
      var f = t / P * c.length, i = Math.floor(f) % c.length, k = f - Math.floor(f);
      return c[i] + (c[(i + 1) % c.length] - c[i]) * k;
    };
    var drawLeaves = function (L, t, dt) {
      var ctx = L.ctx, w = L.w, sc = L.scale;
      var dts = (dt || 0) / 1000;
      ctx.setTransform(sc, 0, 0, sc, 0, 0);
      ctx.clearRect(0, 0, L.w, L.h);
      var count = Math.round(leaves.length * state.quality);
      for (var i = 0; i < count; i++) {
        var f = leaves[i];
        // Ortak rüzgâr: esintide yaprak hızlanır ve daha çok savrulur
        var wind = windAt(Math.max(0, -0.06 * w + f.p * 1.14 * w) / 900);
        f.p = (f.p + (0.55 + 1.1 * wind) * dts / f.dur) % 1;
        if (!(f.p >= 0)) f.p = Math.random(); // NaN / negatif koruması
        var p = f.p;
        var gustAmp = 0.8 + wind * 0.7;
        var alpha = p < 0.06 ? p / 0.06 : p > 0.85 ? (1 - p) / 0.15 : 1;
        var x = -0.06 * w + p * 1.14 * w;
        var y = f.y0 + f.fall * easeInOut(p) + Math.sin((t / f.sway) * TAU + f.phase) * f.swayAmp * gustAmp;
        var rot = (t / f.spin) * TAU + f.phase;
        var flip = Math.cos((t / f.tumble) * TAU + f.phase); // 3B takla
        var sx = Math.abs(flip) < 0.15 ? 0.15 * (flip < 0 ? -1 : 1) : flip;
        var cr = Math.cos(rot), sr = Math.sin(rot);
        ctx.globalAlpha = alpha;
        ctx.setTransform(sc * sx * cr, sc * sx * sr, -sc * sr, sc * cr, Math.round(x) * sc, Math.round(y) * sc);
        ctx.drawImage(f.sprite, -(f.sprite.width >> 1), -(f.sprite.height >> 1));
      }
      ctx.setTransform(sc, 0, 0, sc, 0, 0);
      ctx.globalAlpha = 1;
    };

    // ---------- 3. ateş böcekleri (biyolojik model) ----------
    var ffGlow = null;
    var makeFirefly = function (ax, ay) {
      return { ax: ax, ay: ay, dx: (Math.random() - 0.5) * 20, dy: (Math.random() - 0.5) * 16,
        angle: Math.random() * TAU, speed: rand(7, 13), flight: Math.random() * 10, phase: Math.random() * TAU,
        state: "dark", timer: rand(800, 3800), opacity: 0, scale: 0.9 };
    };
    var stepFirefly = function (f, dt) {
      var dts = dt / 1000;
      f.flight += dts;
      f.angle += (Math.random() - 0.5) * 1.8 * dts;
      if (f.dx > 32) f.angle = Math.PI - 0.3; else if (f.dx < -32) f.angle = 0.3;
      if (f.dy > 22) f.angle = -Math.PI / 2; else if (f.dy < -22) f.angle = Math.PI / 2;
      f.dx += Math.cos(f.angle) * f.speed * dts;
      f.dy += Math.sin(f.angle) * f.speed * dts;
      f.timer -= dt;
      if (f.state === "dark") {
        f.opacity = 0;
        if (f.timer <= 0) { f.state = "ignite"; f.timer = rand(350, 550); }
      } else if (f.state === "ignite") {
        f.opacity += dts * 2.2;
        f.scale = 0.9 + f.opacity * 0.25;
        if (f.opacity >= 0.88 || f.timer <= 0) { f.opacity = 0.88; f.state = "glow"; f.timer = rand(900, 2000); }
      } else if (f.state === "glow") {
        var pulse = Math.sin(f.flight * 4.5) * 0.08;
        f.opacity = Math.max(0.65, Math.min(0.95, 0.84 + pulse));
        f.scale = 1.05 + pulse;
        if (f.timer <= 0) { f.state = "decay"; f.timer = rand(400, 650); }
      } else {
        f.opacity -= dts * 1.8;
        f.scale = Math.max(0.85, f.scale - dts * 0.3);
        if (f.opacity <= 0 || f.timer <= 0) { f.opacity = 0; f.state = "dark"; f.timer = rand(2200, 5200); }
      }
    };
    var spawnAround = function (anchors, perAnchor) {
      var list = [];
      anchors.forEach(function (a) { list.push(makeFirefly(a.x, a.y)); }); // eski konumlar birebir
      for (var k = 1; k < perAnchor; k++) {
        anchors.forEach(function (a) { list.push(makeFirefly(a.x + rand(-6, 6), a.y + rand(-14, 14))); });
      }
      return list;
    };
    var drawFireflies = function (L, t, dt) {
      var ctx = L.ctx;
      if (!state.dark) {
        if (!L.cleared) { ctx.clearRect(0, 0, L.w, L.h); L.cleared = true; }
        return;
      }
      L.cleared = false;
      ctx.clearRect(0, 0, L.w, L.h);
      var list = L.flies;
      var count = Math.max(1, Math.round(list.length * state.quality));
      var innerW = L.w - L.pad * 2, innerH = L.h - L.pad * 2;
      for (var i = 0; i < count; i++) {
        var f = list[i];
        stepFirefly(f, dt);
        if (f.opacity <= 0.01) continue;
        var hoverY = Math.sin(f.flight * 2.8 + f.phase) * 2.2;
        var hoverX = Math.cos(f.flight * 1.6 + f.phase) * 1.2;
        // eski DOM düzeni: left = %ax, bottom = ay px (5px'lik öğe)
        var x = Math.round(L.pad + (f.ax / 100) * innerW + f.dx + hoverX + 2);
        var y = Math.round(L.pad + innerH - f.ay - (f.dy + hoverY) - 2);
        var gs = Math.round(22 * f.scale);
        ctx.globalAlpha = f.opacity;
        ctx.drawImage(ffGlow, x - (gs >> 1), y - (gs >> 1), gs, gs);
        ctx.fillStyle = "#fffbe0";
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      ctx.globalAlpha = 1;
    };

    var DRAW = { stars: drawStars, leaves: drawLeaves, fireflies: drawFireflies };

    // ---------- katman yönetimi ----------
    var sizeLayer = function (L, m) {
      L.w = m.w; L.h = m.h; L.pad = m.pad || 0; L.scale = m.scale || 1;
      L.canvas.width = Math.max(1, Math.round(L.w * L.scale));
      L.canvas.height = Math.max(1, Math.round(L.h * L.scale));
      L.ctx.setTransform(L.scale, 0, 0, L.scale, 0, 0);
      L.ctx.imageSmoothingEnabled = false;
      L.cleared = false;
    };

    // ---------- tek döngü ----------
    var frame = function (now) {
      if (!state.running) { loopActive = false; return; }
      var gap = last ? now - last : 16;
      var dtReal = Math.min(66, gap);
      last = now;
      var dt = dtReal * state.motion;
      clock += dt / 1000;
      // Kademeli kalite: ilk ~2 sn kare süresine göre yalnız parçacık sayısı ölçeklenir
      // (sekme dönüşü gibi >100 ms'lik boşluklar sayılmaz)
      if (!probed && gap < 100) {
        probeFrames++; probeTime += dtReal;
        if (probeTime > 2000) {
          probed = true;
          if (probeTime / probeFrames > 24) state.quality = Math.max(0.6, state.quality * 0.75);
        }
      }
      for (var id in layers) {
        var L = layers[id];
        DRAW[L.kind](L, clock, dt);
      }
      raf(frame);
    };
    var ensureLoop = function () {
      if (state.running && !loopActive) {
        loopActive = true;
        last = 0;
        raf(frame);
      }
    };

    var handle = function (m) {
      if (m.t === "init") {
        var cfg = m.cfg;
        for (var k in cfg) if (k in state) state[k] = cfg[k];
        buildStars(cfg.widthFactor);
        buildLeaves(cfg.widthFactor, cfg.leafColors);
        ffGlow = glowSprite(28, [[0, "rgba(254,240,138,1)"], [0.22, "rgba(250,204,21,0.85)"], [0.5, "rgba(132,204,22,0.35)"], [1, "rgba(132,204,22,0)"]]);
        m.layers.forEach(function (d) {
          var L = { id: d.id, kind: d.kind, canvas: d.canvas, ctx: d.canvas.getContext("2d") };
          if (d.kind === "fireflies") L.flies = spawnAround(d.anchors, 2);
          sizeLayer(L, d);
          layers[d.id] = L;
        });
        ensureLoop();
      } else if (m.t === "resize") {
        if (layers[m.id]) sizeLayer(layers[m.id], m);
      } else if (m.t === "state") {
        for (var key in m) if (key !== "t" && key in state) state[key] = m[key];
        ensureLoop();
      }
    };
    return { handle: handle };
  }

  var isWorker = typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope;
  if (isWorker) {
    var engine = createSceneFxEngine();
    self.onmessage = function (e) { engine.handle(e.data); };
  } else {
    self.SceneFxEngine = createSceneFxEngine;
  }
})();
