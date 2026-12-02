// node docs/once-sonra/1c/uret-kus.mjs -> docs/once-sonra/1c-kus-ornek.html
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { kus, KUS_W, KUS_KARE } from './kus.mjs';

const kok = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const js = readFileSync(join(kok, 'script.js'), 'utf8');
const bas = 'const birdSvg = `';
const i = js.indexOf(bas), j = js.indexOf('`;', i);
const eski = js.slice(i + bas.length, j);
const serit = kus();
const yeni = (cls, st) => `<span class="nb ${cls}" style="${st}"><span class="nb-s">${serit}</span></span>`;
const AD = ['çırpma 1', 'çırpma 2', 'çırpma 3', 'çırpma 4', 'çırpma 5', 'çırpma 6', 'süzülme', 'tünemiş', 'kuyruk'];
const kareler = AD.map((ad, f) => `<div class="kare"><span class="nb tek" style="--f:${-f * KUS_W}px"><span class="nb-s">${serit}</span></span><i>${ad}</i></div>`).join('');
const sahne = (gece) => `<div class="pano ${gece ? 'gece' : 'gunduz'}"><div class="gok">
  <div class="tel"></div>
  <span class="bird" style="left:14px;top:30px">${eski}</span>
  ${yeni('ucus', 'left:90px;top:22px')}
  ${yeni('ucus', 'left:150px;top:46px;--d:-1.4s')}
  ${yeni('suzul', 'left:110px;top:70px')}
  ${yeni('tunek', 'left:176px;top:87px')}
  ${yeni('tunek k2', 'left:196px;top:87px')}
  </div><b>${gece ? 'gece' : 'gündüz'}: solda eski; sağda yeni (uçan, süzülen, tele konmuş)</b></div>`;
writeFileSync(join(kok, 'docs', 'once-sonra', '1c-kus-ornek.html'), `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>Bölüm 1c örnek: kuşlar</title><link rel="stylesheet" href="1c/kus.css"></head><body>
<h1>Yeni kuş kareleri (4x)</h1><div class="kareler">${kareler}<div class="kare"><span class="bird tek">${eski}</span><i>ESKİ kuş</i></div></div>
<h1>Sahnede (3x)</h1><div class="izgara">${sahne(false)}${sahne(true)}</div>
</body></html>
`);
console.log('ok');
