// Bölüm 1c örnek piksel-art üreticisi (yayına gitmez).
// Çıktı: sabit SVG dizeleri; onaylanırsa script.js'e hazır metin olarak taşınır.
// Her ton tek <path> (yatay koşular birleştirilir) -> az DOM, keskin pikseller.

const rngOf = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Piksel haritası: "x,y" -> sınıf. Sınıf başına tek path.
export class Izgara {
  constructor() { this.m = new Map(); }
  set(x, y, c) { if (c == null) this.m.delete(x + ',' + y); else this.m.set(x + ',' + y, c); }
  get(x, y) { return this.m.get(x + ',' + y); }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  path(sira, ekstra = {}) {
    const satir = new Map();
    for (const [k, c] of this.m) { const [x, y] = k.split(',').map(Number); if (!satir.has(c)) satir.set(c, []); satir.get(c).push([x, y]); }
    let s = '';
    for (const c of sira) {
      const p = satir.get(c); if (!p) continue;
      p.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      let d = '';
      for (let i = 0; i < p.length;) {
        const [x, y] = p[i]; let n = 1;
        while (i + n < p.length && p[i + n][1] === y && p[i + n][0] === x + n) n++;
        d += `M${x} ${y}h${n}v1h-${n}z`; i += n;
      }
      s += `<path class="${c}"${ekstra[c] || ''} d="${d}"/>`;
    }
    return s;
  }
}

// ---------- AĞAÇ (geniş meşe, 52x70) ----------
// Tepe (sallanır) ve gövde (sabit) ayrı SVG: tepe kendi katmanında yalnız transform ile döner.
export function mese(seed = 7) {
  const r = rngOf(seed);
  const W = 52, CH = 48; // tepe tuvali 52x48 (gövdenin üstüne 4px biner)
  const blob = [[26, 20, 15], [13, 28, 10], [39, 27, 10], [19, 11, 9], [34, 10, 9], [26, 32, 11], [7, 33, 6], [45, 33, 6]];
  const icinde = (x, y) => blob.some(([cx, cy, rr]) => (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= rr * rr);
  // Yaprak kümeleri: gövdede rastgele, yukarıdan aşağı çizilir (alttakiler öndedir)
  const kume = [];
  for (let t = 0; kume.length < 46 && t < 3000; t++) {
    const x = 2 + r() * 48, y = 1 + r() * 40;
    if (icinde(Math.floor(x), Math.floor(y))) kume.push([x, y, 3.2 + r() * 2.6]);
  }
  kume.sort((a, b) => a[1] - b[1]);
  const g = new Izgara();
  // Dallar (yaprak boşluklarından görünür)
  const dal = (x0, y0, x1, y1, k) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let j = 0; j < k; j++) g.set(x + j, y, i < n * 0.4 ? 'tk' : 'tkd'); }
  };
  dal(23, 47, 12, 31, 2); dal(28, 47, 39, 30, 2); dal(25, 47, 25, 24, 2); dal(26, 38, 33, 22, 1); dal(24, 36, 17, 21, 1);
  g.rect(23, 42, 6, 6, 'tk'); g.rect(23, 42, 1, 6, 'tkl'); g.rect(27, 42, 2, 6, 'tkd');
  const yaprak = new Map();
  for (let y = 0; y < CH; y++) for (let x = 0; x < W; x++) {
    let sahip = null;
    for (const k of kume) if ((x + 0.5 - k[0]) ** 2 + (y + 0.5 - k[1]) ** 2 <= k[2] * k[2]) sahip = k;
    const ic = icinde(x, y);
    if (!sahip && !ic) continue;
    if (y > 42) continue;
    const gl = ((25 - x) * 0.35 + (20 - y) * 0.6) / 16 - Math.max(0, y - 30) / 14;
    let v = 0.5 * gl + (r() - 0.5) * 0.22;
    if (sahip) {
      const [cx, cy, rr] = sahip, dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      v += 0.65 * (-(dx * 0.55 + dy * 0.85) / rr);
      if (Math.hypot(dx, dy) > rr - 1.1 && (dy > 0.3 || dx > 0.8)) v -= 0.75; // küme alt-sağ kenarı: koyu çizgi
    } else v -= 0.35;
    yaprak.set(x + ',' + y, v > 0.58 ? 'tc3' : v > 0.08 ? 'tc2' : v > -0.42 ? 'tc1' : 'tc4');
  }
  // Boşluklar (dal/gök görünür) ve uçta tek tük yaprak
  const bosluk = [[15, 30, 2, 2], [33, 28, 2, 1], [22, 35, 1, 2], [29, 36, 2, 1], [10, 24, 1, 1], [40, 19, 1, 1]];
  for (const [x, y, w, h] of bosluk) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) yaprak.delete((x + i) + ',' + (y + j));
  for (const [k, c] of yaprak) { const [x, y] = k.split(',').map(Number); g.set(x, y, c); }
  // Tepe ışık kıvılcımları
  for (let i = 0; i < 14; i++) { const x = 8 + Math.floor(r() * 30), y = 2 + Math.floor(r() * 20); if (g.get(x, y) === 'tc2') g.set(x, y, 'tc3'); }
  const tepe = `<svg class="tr-crown" viewBox="0 0 ${W} ${CH}" shape-rendering="crispEdges">${g.path(['tkd', 'tk', 'tkl', 'tc4', 'tc1', 'tc2', 'tc3'])}</svg>`;

  // Gövde: kabuk dokusu, kök, sabit piksel gölge, çim
  const b = new Izgara();
  b.rect(12, 68, 28, 1, 'gs'); b.rect(15, 67, 22, 1, 'gs'); b.rect(15, 69, 22, 1, 'gs'); b.rect(19, 68, 14, 1, 'gs2');
  b.rect(23, 44, 6, 24, 'tk');
  b.rect(22, 62, 8, 6, 'tk'); b.rect(20, 66, 12, 2, 'tk'); b.rect(19, 67, 2, 1, 'tkd'); b.rect(31, 67, 2, 1, 'tkd');
  for (let y = 44; y < 68; y++) { b.set(23, y, y > 61 ? 'tk' : 'tkl'); b.set(28, y, 'tkd'); if (y % 5 !== 2) b.set(27, y, 'tkd'); }
  for (let y = 46; y < 66; y += 3) b.set(24 + ((y * 7) % 3), y, 'tkd'); // kabuk çizgileri
  b.rect(25, 52, 2, 2, 'tkd'); b.set(25, 51, 'tkl'); b.set(24, 53, 'tkl'); // budak
  b.set(22, 62, 'tkl'); b.set(21, 66, 'tkl'); b.set(29, 64, 'tkd');
  for (const [x, h] of [[18, 2], [19, 1], [33, 2], [34, 1], [21, 1]]) b.rect(x, 68 - h, 1, h, 'tc2');
  const govde = `<svg class="tr-trunk" viewBox="0 0 52 70" shape-rendering="crispEdges">${b.path(['gs', 'gs2', 'tk', 'tkl', 'tkd', 'tc2'])}</svg>`;
  return { tepe, govde };
}

// ---------- ARABA (sedan, 72x28, sağa bakar) ----------
export function sedan() {
  const g = new Izgara();
  const govde = new Set();
  const dol = (x, y) => govde.add(x + ',' + y);
  const cam = (y) => [23 - (y - 6), 44 + Math.round((y - 6) * 1.4)]; // kabin sol/sağ kenarı
  for (let y = 6; y <= 11; y++) { const [a, z] = cam(y); for (let x = a; x <= z; x++) dol(x, y); }
  const alt = { 12: [9, 60], 13: [5, 66], 22: [5, 67] };
  for (let y = 12; y <= 22; y++) { const [a, z] = alt[y] || [3, 69]; for (let x = a; x <= z; x++) dol(x, y); }
  // Çamurluk boşlukları (tekerlek yuvası)
  const yuva = [[17, 22], [56, 22]];
  for (const [cx, cy] of yuva) for (let y = 15; y <= 23; y++) for (let x = cx - 8; x <= cx + 8; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= 6.1 ** 2) govde.delete(x + ',' + y);
  // Dış çizgi
  for (const k of govde) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!govde.has((x + dx) + ',' + (y + dy))) g.set(x + dx, y + dy, 'co'); }
  for (const k of govde) { const [x, y] = k.split(',').map(Number); g.set(x, y, 'cb'); }
  // Yuva içi karanlık
  for (const [cx, cy] of yuva) for (let y = 16; y <= 22; y++) for (let x = cx - 6; x <= cx + 6; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= 5.6 ** 2 && !govde.has(x + ',' + y)) g.set(x, y, 'cav');
  // Camlar: arka cam | B direği | ön cam (1px direk payı)
  for (let y = 7; y <= 11; y++) {
    const [a, z] = cam(y);
    for (let x = a + 1; x <= 31; x++) g.set(x, y, 'cw');
    for (let x = 34; x <= z - 1; x++) g.set(x, y, 'cw');
  }
  for (const [x, y] of [[27, 7], [26, 8], [25, 9], [28, 7], [47, 8], [48, 9], [46, 8]]) g.set(x, y, 'cg');
  g.rect(39, 8, 2, 2, 'cdr'); g.rect(38, 10, 4, 2, 'cdr'); // sürücü silueti
  // Işık/gölge (yarı saydam, gövde renginden bağımsız)
  for (let x = 24; x <= 44; x++) g.set(x, 6, 'chi');
  for (let x = 9; x <= 60; x++) if (g.get(x, 12) === 'cb') g.set(x, 12, 'chi');
  for (let x = 4; x <= 68; x++) if (g.get(x, 16) === 'cb') g.set(x, 16, 'chi2'); // yan çizgi parlaklığı
  for (let y = 19; y <= 22; y++) for (let x = 3; x <= 69; x++) if (g.get(x, y) === 'cb') g.set(x, y, y >= 21 ? 'csh2' : 'csh');
  // Kapı çizgileri, kollar, ayna
  for (let y = 12; y <= 20; y++) { if (g.get(33, y) !== 'cav') g.set(33, y, 'cln'); if (y > 12) g.set(50, y, 'cln'); }
  for (let y = 7; y <= 11; y++) { g.set(32, y, 'cb'); g.set(33, y, 'cln'); }
  g.rect(29, 14, 2, 1, 'chd'); g.rect(46, 14, 2, 1, 'chd');
  g.rect(52, 10, 2, 2, 'cb'); g.set(54, 10, 'co'); g.set(54, 11, 'co'); g.rect(52, 9, 2, 1, 'co');
  // Far, sinyal, stop, tampon, egzoz
  g.rect(66, 14, 3, 2, 'hl'); g.set(68, 16, 'ind');
  g.rect(3, 14, 2, 3, 'tl'); g.set(3, 17, 'ind');
  g.rect(65, 19, 5, 2, 'bp'); g.rect(3, 19, 4, 2, 'bp'); g.rect(65, 20, 5, 1, 'bpd'); g.rect(3, 20, 4, 1, 'bpd');
  g.rect(0, 21, 3, 1, 'ex');
  const svg = `<svg class="car-body" viewBox="0 0 72 28" width="72" height="28" shape-rendering="crispEdges">${g.path(['cav', 'co', 'cb', 'chi', 'chi2', 'csh', 'csh2', 'cln', 'chd', 'cw', 'cg', 'cdr', 'hl', 'ind', 'tl', 'bp', 'bpd', 'ex'])}</svg>`;
  return svg + teker(11, 16) + teker(50, 16) +
    '<span class="c-beam" aria-hidden="true"></span><span class="c-pool" aria-hidden="true"></span><span class="c-tail" aria-hidden="true"></span>';
}

// Tekerlek: 3 karelik piksel şerit (12x12 x3); dış kutu kırpar, iç şerit steps(3) ile kayar.
// 5 kollu jant, kare başına 24° -> 3 karede 72° = tam döngü, dikişsiz.
let tekerSvg = null;
function teker(x, y) {
  if (!tekerSvg) {
    const g = new Izgara();
    for (let f = 0; f < 3; f++) for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
      const dx = i + 0.5 - 6, dy = j + 0.5 - 6, d = Math.hypot(dx, dy);
      if (d > 5.5) continue;
      const a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
      let c = 'wt';
      if (d > 4.4) c = (Math.floor(((a - f * 24 + 720) % 360) / 36) % 2) ? 'wt2' : 'wt';
      else if (d > 3.5) c = 'wr2';
      else if (d > 1.3) {
        const fark = Math.min(...[0, 1, 2, 3, 4].map(k => { const s = (k * 72 + f * 24) % 360; const e = Math.abs(a - s); return Math.min(e, 360 - e); }));
        c = fark < 16 ? 'wr' : 'wh2';
      } else c = 'wc';
      g.set(f * 12 + i, j, c);
    }
    tekerSvg = `<svg viewBox="0 0 36 12" width="36" height="12" shape-rendering="crispEdges">${g.path(['wt', 'wt2', 'wr2', 'wr', 'wh2', 'wc'])}</svg>`;
  }
  return `<span class="c-wheel" style="left:${x}px;top:${y}px"><span class="c-strip">${tekerSvg}</span></span>`;
}
