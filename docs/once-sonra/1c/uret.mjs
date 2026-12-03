// node docs/once-sonra/1c/uret.mjs  -> docs/once-sonra/1c-ornek.html
// Eski çizimler script.js'ten birebir çekilir, yeniler sanat.mjs'ten gelir.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mese, sedan } from './sanat.mjs';

const kok = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const js = readFileSync(join(kok, 'script.js'), 'utf8');
const kes = (bas, son) => { const i = js.indexOf(bas); const j = js.indexOf(son, i); return js.slice(i, j); };
const carSrc = kes('const carSvg = (kind) =>', 'const addCars');
const oakSrc = kes('const broadOak = (w, h) =>', '// 3. Golden');
const eskiAraba = new Function(carSrc + '; return carSvg;')()(0);
const eskiAgac = new Function(oakSrc + '; return broadOak;')()(52, 70);
const yeniAgac = mese();
const yeniAraba = sedan();

const sahne = (yeni, gece) => `
  <div class="pano ${gece ? 'gece' : 'gunduz'}">
    <div class="sahne">
      <div class="cim"></div><div class="yol"><i></i></div>
      ${yeni
        ? `<div class="n-tree ton"><div class="n-tree-in">${yeniAgac.govde}${yeniAgac.tepe}</div></div>`
        : `<span class="tree-shadow"></span><div class="tree ton">${eskiAgac}</div>`}
      ${yeni
        ? `<div class="n-car" style="--c:#2563eb">${yeniAraba}</div>`
        : `<div class="veh" style="--c:#2563eb">${eskiAraba}<span class="headlight-beam"></span><span class="road-light-patch"></span></div>`}
    </div>
    <b>${yeni ? 'YENİ' : 'ESKİ'} · ${gece ? 'gece' : 'gündüz'}</b>
  </div>`;

const html = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bölüm 1c örnek: ağaç ve araba</title>
<link rel="stylesheet" href="1c/ornek.css">
</head><body>
<h1>Bölüm 1c örnek — geniş meşe ve sedan (3x büyütülmüş)</h1>
<div class="izgara">${sahne(false, false)}${sahne(false, true)}${sahne(true, false)}${sahne(true, true)}</div>
<h2>Gerçek boyut (1x)</h2>
<div class="izgara kucuk">${sahne(false, false)}${sahne(false, true)}${sahne(true, false)}${sahne(true, true)}</div>
</body></html>
`;
writeFileSync(join(kok, 'docs', 'once-sonra', '1c-ornek.html'), html);
console.log('yazıldı', html.length);
