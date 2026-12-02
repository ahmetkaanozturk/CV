// Konsol hatası + yedek yol (OffscreenCanvas yok) kontrolü.
// Kullanım: node kontrol.mjs <url> [yedek]
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [url, mod = ''] = process.argv.slice(2);
const profil = mkdtempSync(join(tmpdir(), 'kn-'));
const PORT = 9300 + Math.floor(Math.random() * 500);
const c = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, 'about:blank'], { stdio: 'ignore' });
const bekle = ms => new Promise(r => setTimeout(r, ms));
let sayfa = null;
for (let i = 0; i < 50 && !sayfa; i++) { try { sayfa = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(h => h.type === 'page'); } catch { await bekle(200); } }
const ws = new WebSocket(sayfa.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
let no = 0; const bek = new Map(); const hatalar = [];
ws.addEventListener('message', m => { const v = JSON.parse(m.data);
  if (v.method === 'Runtime.exceptionThrown') hatalar.push('İSTİSNA: ' + (v.params.exceptionDetails.exception?.description || v.params.exceptionDetails.text).slice(0, 200));
  if (v.method === 'Runtime.consoleAPICalled' && (v.params.type === 'error' || v.params.type === 'warning')) hatalar.push('KONSOL ' + v.params.type + ': ' + JSON.stringify(v.params.args.map(a => a.value ?? a.description)).slice(0, 200));
  if (v.method === 'Log.entryAdded' && v.params.entry.level === 'error') hatalar.push('LOG: ' + v.params.entry.text.slice(0, 200) + ' ' + (v.params.entry.url || ''));
  if (bek.has(v.id)) { bek.get(v.id)(v); bek.delete(v.id); } });
const g = (method, params = {}) => new Promise(r => { const id = ++no; bek.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => (await g('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
await g('Runtime.enable'); await g('Log.enable'); await g('Page.enable');
await g('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
if (mod === 'yedek') await g('Page.addScriptToEvaluateOnNewDocument', { source: 'delete HTMLCanvasElement.prototype.transferControlToOffscreen;' });
await g('Page.navigate', { url }); await bekle(2500);
await ev(`(() => { const s = document.querySelector('#daySlider'); s.value = 0; s.dispatchEvent(new Event('input')); s.dispatchEvent(new Event('change')); })()`);
await bekle(4000);
const durum = await ev(`(() => {
  const r = { motor: window.SceneFxEngine ? 'ana-is-parcacigi' : 'worker', tuvaller: [] };
  document.querySelectorAll('.fx-canvas').forEach(cv => {
    let dolu = 'aktarıldı';
    try { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; dolu = n; } catch (e) {}
    r.tuvaller.push(cv.className.replace('fx-canvas ', '') + ' ' + cv.width + 'x' + cv.height + ' dolu=' + dolu);
  });
  r.tint = document.querySelectorAll('.tint-js').length;
  r.agacGece = getComputedStyle(document.querySelector('.tree-row .tc1')).fill;
  r.paused = document.documentElement.classList.contains('scene-paused');
  return JSON.stringify(r);
})()`);
console.log(mod || 'normal', durum);
console.log('hatalar:', hatalar.length ? hatalar.join('\n  ') : 'yok');
c.kill(); process.exit(0);
