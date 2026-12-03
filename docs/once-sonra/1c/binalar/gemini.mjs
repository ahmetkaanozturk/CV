// Gemini API ile isler.json'daki görselleri sırayla üretir (referans görsel destekli). Var olan çıktı atlanır.
//   node gemini.mjs <isler.json> [--yalniz a,b]
// Anahtar idle-kosucu/.gemini-key dosyasından okunur (kopyalanmaz). Harcama harcama.json'a eklenir.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';

const ANAHTAR = readFileSync('C:/Users/outlo/OneDrive/Masaüstü/idle-kosucu/.gemini-key', 'utf8').trim();
const MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-2.1';
const arg = process.argv.slice(2), dosya = arg.find(a => !a.startsWith('--'));
const yi = arg.indexOf('--yalniz'), YALNIZ = yi >= 0 ? new Set(arg[yi + 1].split(',')) : null;
const kok = dirname(resolve(dosya)), HARCAMA = join(kok, 'harcama.json');
const BUTCE = 3; // $: bu klasördeki toplam harcama sınırı
let toplam = existsSync(HARCAMA) ? JSON.parse(readFileSync(HARCAMA, 'utf8')).toplam : 0;

for (const is of JSON.parse(readFileSync(dosya, 'utf8')).filter(i => !YALNIZ || YALNIZ.has(i.ad))) {
  const hedef = resolve(kok, is.cikti);
  if (existsSync(hedef)) { console.log('atlandı', is.ad); continue; }
  if (toplam >= BUTCE) { console.log('BÜTÇE doldu', toplam.toFixed(3)); process.exit(76); }
  const parts = [{ text: is.istem }];
  for (const r of is.ref || []) parts.push({ inlineData: { mimeType: 'image/jpeg', data: readFileSync(resolve(kok, r)).toString('base64') } });
  const t0 = Date.now();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': ANAHTAR },
    body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: is.oran || '16:9', imageSize: '1K' } } }),
  });
  const d = await res.json();
  if (res.status === 429 || res.status === 403) { console.log('DUR', res.status, (d.error?.message || '').slice(0, 200)); process.exit(75); }
  if (!res.ok) { console.log('HATA', is.ad, res.status, (d.error?.message || '').slice(0, 300)); continue; }
  const u = d.usageMetadata || {};
  const gt = (u.candidatesTokensDetails || []).filter(x => x.modality === 'IMAGE').reduce((a, x) => a + x.tokenCount, 0);
  const dolar = (u.promptTokenCount || 0) * 0.5e-6 + gt * 60e-6 + Math.max(0, (u.candidatesTokenCount || 0) - gt) * 3e-6 + (u.thoughtsTokenCount || 0) * 3e-6;
  toplam += dolar; writeFileSync(HARCAMA, JSON.stringify({ toplam }));
  const img = (d.candidates?.[0]?.content?.parts || []).find(p => p.inlineData);
  if (!img) { console.log('GÖRSEL YOK', is.ad, JSON.stringify(d.candidates?.[0] || d).slice(0, 200)); continue; }
  mkdirSync(dirname(hedef), { recursive: true });
  writeFileSync(hedef, Buffer.from(img.inlineData.data, 'base64'));
  console.log('tamam', is.ad, Math.round((Date.now() - t0) / 1000) + ' sn', '$' + dolar.toFixed(3), 'toplam $' + toplam.toFixed(3));
}
