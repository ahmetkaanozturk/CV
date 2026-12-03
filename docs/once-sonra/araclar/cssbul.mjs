// Basit CSS kural tarayıcı. Kullanım: node cssbul.mjs <css> <bildirim-regex> [seçici-regex]
// Eşleşen her kural için: satır | @bağlam | seçici | eşleşen bildirimler
import { readFileSync } from 'node:fs';
const [dosya, bRe, sRe] = process.argv.slice(2);
const css = readFileSync(dosya, 'utf8');
const bR = new RegExp(bRe, 'i'), sR = sRe ? new RegExp(sRe, 'i') : null;
let i = 0, satir = 1; const yigin = []; let bas = 0, basSatir = 1;
const yorumsuz = css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
for (; i < yorumsuz.length; i++) {
  const ch = yorumsuz[i];
  if (ch === '\n') satir++;
  if (ch === '{') {
    const sec = yorumsuz.slice(bas, i).trim();
    yigin.push({ sec, satir: basSatir, govdeBas: i + 1 });
    bas = i + 1; basSatir = satir;
  } else if (ch === '}') {
    const ust = yigin.pop();
    if (ust && !ust.sec.startsWith('@')) {
      const govde = yorumsuz.slice(ust.govdeBas, i);
      const decl = govde.split(';').map(d => d.trim()).filter(d => bR.test(d.split(':')[0]) || bR.test(d));
      const baglam = yigin.map(y => y.sec).filter(s => s.startsWith('@')).join(' ');
      if (decl.length && (!sR || sR.test(ust.sec))) console.log(`${ust.satir} | ${baglam.slice(0, 40)} | ${ust.sec.replace(/\s+/g, ' ').slice(0, 110)} | ${decl.join('; ').replace(/\s+/g, ' ').slice(0, 160)}`);
    }
    bas = i + 1; basSatir = satir;
  } else if (ch === ';' && yigin.length === 0) { bas = i + 1; basSatir = satir; }
}
