// Bölüm 1c örnek: piksel-art kırlangıç (yandan, sağa bakar; kare 30x18)
// Kareler: 0-5 kanat çırpma döngüsü, 6 süzülme, 7-8 tünemiş (dinlenme / kuyruk oynatma)
import { Izgara } from './sanat.mjs';
export const KUS_KARE = 9, KUS_W = 30, KUS_H = 18;

export function kus() {
  const g = new Izgara();
  const daire = (ox, cx, cy, r, c) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++)
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) g.set(ox + x, y, c);
  };
  // Kanat: omuzdan uca geriye kıvrık bıçak; kökte kalın, uçta sivri; ön kenarı açık
  const kanat = (ox, sx, sy, tx, ty, kal, c, kenar) => {
    const kx = (sx + tx) / 2 - 2.5, ky = (sy + ty) / 2 + (ty < sy ? 1 : -1);
    const on = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, a = (1 - t) ** 2, b = 2 * (1 - t) * t, d = t * t;
      const px = a * sx + b * kx + d * tx, py = a * sy + b * ky + d * ty;
      const w = kal * (1 - t * 0.85) + 0.35;
      for (let y = Math.floor(py - w); y <= py + w; y++) for (let x = Math.floor(px - w); x <= px + w; x++)
        if ((x + 0.5 - px) ** 2 + (y + 0.5 - py) ** 2 <= w * w) g.set(ox + x, y, c);
      if (kenar && t > 0.15 && t < 0.8) on.push([Math.round(px + w - 0.6), Math.round(py)]);
    }
    on.forEach(([x, y]) => { if (g.get(ox + x, y) === c) g.set(ox + x, y, kenar); });
  };
  const govde = (ox, dy) => {
    const s = (y, a, z, c) => { for (let x = a; x <= z; x++) g.set(ox + x, y + dy, c); };
    s(7, 13, 20, 'bk'); s(8, 9, 22, 'bk'); s(9, 7, 24, 'bk'); s(10, 9, 22, 'bk'); s(11, 12, 19, 'bk');
    s(10, 12, 20, 'bb'); s(11, 13, 18, 'bb');                            // açık karın
    daire(ox, 23.4, 8.2 + dy, 2.6, 'bk');                                // baş
    g.set(ox + 22, 9 + dy, 'bt'); g.set(ox + 23, 10 + dy, 'bt'); g.set(ox + 22, 10 + dy, 'bt'); // turuncu gerdan
    for (const [x, y] of [[22, 6], [23, 6], [21, 7], [15, 7], [18, 7]]) g.set(ox + x, y + dy, 'bh'); // parlak tüy
    g.set(ox + 24, 7 + dy, 'be');                                        // göz
    g.set(ox + 26, 8 + dy, 'bg'); g.set(ox + 27, 8 + dy, 'bg'); g.set(ox + 26, 9 + dy, 'bg'); // gaga
    for (const [x, y] of [[6, 8], [5, 7], [4, 7], [3, 6], [2, 6], [1, 5], [0, 5], [6, 10], [5, 10], [4, 11], [3, 11], [2, 12], [1, 12], [0, 13]]) g.set(ox + x, y + dy, 'bk'); // çatal kuyruk
  };
  // Çırpma döngüsü: ön kanat ucu (x, y) ve gövde yaylanması
  const uc = [[10, 0, 0], [7, 2, 0], [3, 6, 0], [7, 14, 1], [11, 17, 1], [5, 11, 0]];
  uc.forEach(([tx, ty, dy], f) => {
    const ox = f * KUS_W, sy = 8 + dy;
    kanat(ox, 17, sy, tx + 4, ty < 8 ? ty + 1 : ty - 2, 1.8, 'bw2');   // arka kanat
    govde(ox, dy);
    kanat(ox, 16, sy, tx, ty + dy, 2.3, 'bw', 'bw3');                  // ön kanat
  });
  { const ox = 6 * KUS_W; kanat(ox, 17, 8, 6, 3, 1.8, 'bw2'); govde(ox, 0); kanat(ox, 16, 8, 1, 5, 2.4, 'bw', 'bw3'); } // süzülme
  const tun = (f, kuyruk) => {
    const ox = f * KUS_W;
    daire(ox, 15, 10, 3.8, 'bk');
    for (let y = 8; y <= 13; y++) for (let x = 15; x <= 18; x++) if ((x + 0.5 - 15) ** 2 + (y + 0.5 - 10) ** 2 <= 3.8 ** 2) g.set(ox + x, y, 'bb');
    daire(ox, 16.8, 5.5, 2.5, 'bk');
    g.set(ox + 18, 7, 'bt'); g.set(ox + 18, 8, 'bt'); g.set(ox + 17, 7, 'bt');
    g.set(ox + 16, 3, 'bh'); g.set(ox + 15, 4, 'bh'); g.set(ox + 18, 4, 'be'); g.set(ox + 20, 5, 'bg'); g.set(ox + 20, 6, 'bg');
    kanat(ox, 14, 7, 10, 15, 1.6, 'bw', 'bw3');                          // sırtta kapalı kanat
    const k = kuyruk ? [[10, 15], [9, 16], [8, 17], [11, 16], [11, 17]] : [[10, 15], [10, 16], [9, 17], [12, 15], [12, 16], [12, 17]];
    k.forEach(([x, y]) => g.set(ox + x, y, 'bk'));
    g.set(ox + 14, 14, 'bf'); g.set(ox + 17, 14, 'bf');                  // ayaklar
  };
  tun(7, false); tun(8, true);
  return `<svg viewBox="0 0 ${KUS_W * KUS_KARE} ${KUS_H}" width="${KUS_W * KUS_KARE}" height="${KUS_H}" shape-rendering="crispEdges">${g.path(['bw2', 'bk', 'bb', 'bt', 'bh', 'be', 'bg', 'bw', 'bw3', 'bf'])}</svg>`;
}
