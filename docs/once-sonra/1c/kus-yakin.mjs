// Kullanım: node kus-yakin.mjs <url> <çıktı-öneki> [dakika=780] [seçici='.nb-konar, .nb-suru']
// Kuş animasyonlarını sabit bir anda dondurup (yalnız inceleme) konan kuşlar ve sürülerin
// 3x büyütülmüş kesitlerini ayrı PNG dosyaları olarak yazar (<çıktı>-<sınıf>.png).
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url = 'http://127.0.0.1:8000/', out = 'kus-yakin', dk = '780', secici = '.nb-konar, .nb-suru'] = process.argv.slice(2);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9300 + Math.floor(Math.random() * 500);
const c = spawn(CHROME, ['--headless=new', '--hide-scrollbars', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'kus-'))}`, 'about:blank'], { stdio: 'ignore' });
const bekle = ms => new Promise(r => setTimeout(r, ms));
try {
  let sayfa = null;
  for (let i = 0; i < 50 && !sayfa; i++) { try { sayfa = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(h => h.type === 'page'); } catch { await bekle(200); } }
  const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let no = 0; const bekleyen = new Map();
  ws.addEventListener('message', m => { const v = JSON.parse(m.data); if (bekleyen.has(v.id)) { bekleyen.get(v.id)(v); bekleyen.delete(v.id); } });
  const gonder = (method, params = {}) => new Promise(r => { const id = ++no; bekleyen.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const degerlendir = async (expression) => (await gonder('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
  await gonder('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 3, mobile: false });
  await gonder('Page.navigate', { url }); await bekle(2500);
  await degerlendir(`(() => { const s = document.querySelector('#daySlider'); s.value = ${Number.isFinite(+dk) ? +dk : 780}; s.dispatchEvent(new Event('input')); s.dispatchEvent(new Event('change')); })()`);
  await bekle(3000);
  // faz: konan kuşlar %40 (tünek), uçanlar ekranın ortasında
  const kutular = JSON.parse(await degerlendir(`(() => {
    const at = (a, f) => { const t = a.effect.getTiming(); let c = t.duration * f + t.delay; while (c < 0) c += t.duration; a.pause(); a.currentTime = c; };
    document.getAnimations().forEach(a => {
      const n = a.animationName;
      if (n === 'kusKonTel' || n === 'kusKonCati' || n === 'kusGorF' || n === 'kusGorP') at(a, 0.4);
      if (n === 'kusUc' || n === 'kusSuru' || n === 'flockFly' || n === 'birdFly') at(a, 0.5);
    });
    return JSON.stringify([...document.querySelectorAll(${JSON.stringify(secici)})].map(e => {
      const r = e.getBoundingClientRect(); return { ad: e.className.replace(/\\s+/g, '_'), x: Math.max(0, r.left - 40), y: Math.max(0, r.top - 30), w: r.width + 80, h: r.height + 50 };
    }));
  })()`));
  await bekle(300);
  for (const k of kutular) {
    const s = await gonder('Page.captureScreenshot', { format: 'png', clip: { x: k.x, y: k.y, width: k.w, height: k.h, scale: 1 } });
    writeFileSync(`${out}-${k.ad}.png`, Buffer.from(s.result.data, 'base64'));
  }
  console.log(kutular.map(k => k.ad).join(' '));
} finally { c.kill(); }
