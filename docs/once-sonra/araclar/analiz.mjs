// Kompozitöre gidemeyen animasyonları ve stil hesaplamasını tetikleyenleri listeler.
// Kullanım: node analiz.mjs <url> [dakika]
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [url = 'http://127.0.0.1:8000/', dk = '780'] = process.argv.slice(2);
const profil = mkdtempSync(join(tmpdir(), 'anl-'));
const PORT = 9300 + Math.floor(Math.random() * 500);
const c = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--hide-scrollbars', ...(process.env.CFLAGS||'').split(' ').filter(Boolean), `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, 'about:blank'], { stdio: 'ignore' });
const bekle = ms => new Promise(r => setTimeout(r, ms));
try {
  let sayfa = null;
  for (let i = 0; i < 50 && !sayfa; i++) { try { sayfa = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(h => h.type === 'page'); } catch { await bekle(200); } }
  const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let no = 0; const bekleyen = new Map(); let ev = [], bitti;
  ws.addEventListener('message', m => { const v = JSON.parse(m.data);
    if (v.method === 'Tracing.dataCollected') ev.push(...v.params.value);
    if (v.method === 'Tracing.tracingComplete') bitti();
    if (bekleyen.has(v.id)) { bekleyen.get(v.id)(v); bekleyen.delete(v.id); } });
  const gonder = (method, params = {}) => new Promise(r => { const id = ++no; bekleyen.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await gonder('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await gonder('Page.navigate', { url });
  await bekle(2500);
  if (process.env.EARLY) await gonder('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.animations,devtools.timeline.async', transferMode: 'ReportEvents' });
  await gonder('Runtime.evaluate', { expression: `(() => { const s = document.querySelector('#daySlider'); s.value = ${dk}; s.dispatchEvent(new Event('input')); s.dispatchEvent(new Event('change')); })()` });
  if (process.env.PRE) await gonder('Runtime.evaluate', { expression: process.env.PRE });
  await bekle(+(process.env.SETTLE||2500));
  if (!process.env.EARLY) await gonder('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink.animations,devtools.timeline.async,disabled-by-default-devtools.timeline.invalidationTracking', transferMode: 'ReportEvents' });
  await bekle(4000);
  const p = new Promise(r => { bitti = r; }); await gonder('Tracing.end'); await p;
  const basarisiz = {};
  for (const e of ev) {
    const d = e.args?.data;
    if (e.name === 'Animation' && d) {
      const k = `${d.name || d.id}|cf=${d.compositeFailed}|${(d.unsupportedProperties || []).join(',')}`;
      basarisiz[k] = (basarisiz[k] || 0) + 1;
    }
  }
  for (const e of ev) { const d=e.args?.data; if (e.name==='Animation' && d && d.compositeFailed) { const st = ev.find(x => x.name==='Animation' && x.ph==='b' && (x.id2?JSON.stringify(x.id2):x.id)===(e.id2?JSON.stringify(e.id2):e.id)); console.log('CF', d.compositeFailed, JSON.stringify(d.unsupportedProperties||[]), JSON.stringify(st?.args?.data||{}).slice(0,160)); } }
  console.log('--- Kompozitöre gidemeyen animasyonlar (ad|neden kodu|özellik : adet)');
  
  // Stil geçersizleştirme kaynakları
  const inv = {};
  for (const e of ev) if (e.name === 'StyleRecalcInvalidationTracking' || e.name === 'StyleInvalidatorInvalidationTracking') {
    const d = e.args?.data; const k = `${e.name.slice(0, 10)}|${d?.reason || ''}|${d?.nodeName || ''}|${d?.extraData || ''}`.slice(0, 140);
    inv[k] = (inv[k] || 0) + 1;
  }
  const nd={}; for (const e of ev) if (e.name==='StyleRecalcInvalidationTracking'||e.name==='StyleInvalidatorInvalidationTracking'||e.name==='ScheduleStyleRecalculation') { const r=e.name+'|'+(e.args?.data?.reason||''); nd[r]=(nd[r]||0)+1; } console.log('nedenler', JSON.stringify(nd));
  console.log('--- En sık stil geçersizleştirme');
  Object.entries(inv).sort((a, b) => b[1] - a[1]).slice(0, 400).forEach(([k, v]) => console.log(v, k));
  ws.close();
} finally { c.kill(); await bekle(500); try { rmSync(profil, { recursive: true, force: true }); } catch {} }









