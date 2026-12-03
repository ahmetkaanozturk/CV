// Kullanım: node olc.mjs <url> <çıktı-klasörü> [etiket]
// Her görünüm (masaüstü 1440x900, mobil 390x844) x evre (gece, gündüz) için:
// ekran görüntüsü + 5 sn rAF FPS ölçümü. Mobilde ayrıca CPU 4x yavaşlatılmış ölçüm.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url = 'http://127.0.0.1:8000/', out = '.', etiket = ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profil = mkdtempSync(join(tmpdir(), 'olc-'));
const PORT = 9300 + Math.floor(Math.random() * 500);
const c = spawn(CHROME, ['--headless=new', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, 'about:blank'], { stdio: 'ignore' });
const bekle = ms => new Promise(r => setTimeout(r, ms));

const GORUNUM = {
  masaustu: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
  mobil: { width: 390, height: 844, deviceScaleFactor: 3, mobile: true },
};
const EVRE = { gece: 0, gunduz: 780 }; // 00:00 ve 13:00

const SAYFA = `JSON.stringify({ eco: document.documentElement.classList.contains('perf-mode-eco'), animasyon: document.getAnimations().filter(a => a.playState === 'running').length, dom: document.querySelectorAll('*').length })`;
const OLCUM = `(async () => {
  const sure = 5000; const kareler = [];
  let son = performance.now(); const bas = son;
  await new Promise(r => { const f = t => { kareler.push(t - son); son = t; if (t - bas < sure) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
  kareler.shift();
  const s = [...kareler].sort((a, b) => a - b);
  return JSON.stringify({
    fps: +(kareler.length / ((son - bas) / 1000)).toFixed(1),
    p95ms: +s[Math.floor(s.length * 0.95)].toFixed(1),
    yavasKare: kareler.filter(d => d > 25).length,
    eco: document.documentElement.classList.contains('perf-mode-eco'),
    animasyon: document.getAnimations().filter(a => a.playState === 'running').length,
    dom: document.querySelectorAll('*').length,
  });
})()`;

let sonuc = {};
try {
  let sayfa = null;
  for (let i = 0; i < 50 && !sayfa; i++) { try { sayfa = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(h => h.type === 'page'); } catch { await bekle(200); } }
  const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let no = 0; const bekleyen = new Map();
  let izOlaylari = [], izBitti = null;
  ws.addEventListener('message', m => { const v = JSON.parse(m.data);
    if (v.method === 'Tracing.dataCollected') izOlaylari.push(...v.params.value);
    if (v.method === 'Tracing.tracingComplete' && izBitti) izBitti();
    if (bekleyen.has(v.id)) { bekleyen.get(v.id)(v); bekleyen.delete(v.id); } });
  // 5 sn ölçüm + iz: ana iş parçacığı ve rasterleştirme sürelerini (ms/sn) topla
  const izliOlc = async () => {
    izOlaylari = [];
    await gonder('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.frame,cc,benchmark', transferMode: 'ReportEvents' });
    const r = JSON.parse(await degerlendir(SAYFA)); await bekle(5000);
    const bitti = new Promise(res => { izBitti = res; });
    await gonder('Tracing.end'); await bitti;
    const top = {};
    for (const e of izOlaylari) if (e.ph === 'X' && e.dur) {
      const k = { Paint: 'paint', RasterTask: 'raster', UpdateLayoutTree: 'stil', Layout: 'layout', 'Layerize': 'katman', UpdateLayer: 'katman', FunctionCall: 'js', FireAnimationFrame: 'js' }[e.name];
      if (k) top[k] = (top[k] || 0) + e.dur / 1000;
    }
    for (const k in top) r[k + 'MsSn'] = +(top[k] / 5).toFixed(1);
    const durum = {}; for (const e of izOlaylari) if (e.name === 'PipelineReporter' && e.ph === 'b') { const fr = e.args?.frame_reporter || {}; if (fr.frame_type === 'FORKED') continue; const s = fr.state || '?'; durum[s] = (durum[s] || 0) + 1; }
    const sunulan = (durum.STATE_PRESENTED_ALL || 0) + (durum.STATE_PRESENTED_PARTIAL || 0), dusen = durum.STATE_DROPPED || 0;
    r.fps = +(sunulan / 5).toFixed(1); r.dusenKare = dusen; r.akicilik = sunulan + dusen ? +(100 * sunulan / (sunulan + dusen)).toFixed(1) : null;
    return r;
  };
  const gonder = (method, params = {}) => new Promise(r => { const id = ++no; bekleyen.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const degerlendir = async (expression) => { const r = await gonder('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description; };
  await gonder('Page.enable'); await gonder('Runtime.enable');

  for (const [gAd, g] of Object.entries(GORUNUM)) {
    await gonder('Emulation.setDeviceMetricsOverride', g);
    await gonder('Emulation.setTouchEmulationEnabled', { enabled: g.mobile });
    for (const [eAd, dk] of Object.entries(EVRE)) {
      await gonder('Emulation.setCPUThrottlingRate', { rate: 1 });
      await gonder('Page.navigate', { url });
      await bekle(2500);
      await degerlendir(`(() => { const s = document.querySelector('#daySlider'); s.value = ${dk}; s.dispatchEvent(new Event('input')); s.dispatchEvent(new Event('change')); return 1; })()`);
      await bekle(9000);
      const shot = await gonder('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(out, `${gAd}-${eAd}.png`), Buffer.from(shot.result.data, 'base64'));
      const anahtar = `${gAd}-${eAd}`;
      sonuc[anahtar] = await izliOlc();
      if (g.mobile) {
        await gonder('Emulation.setCPUThrottlingRate', { rate: 4 });
        sonuc[anahtar + '-cpu4x'] = await izliOlc();
      }
      console.log(anahtar, JSON.stringify(sonuc[anahtar]), sonuc[anahtar + '-cpu4x'] ? 'cpu4x ' + JSON.stringify(sonuc[anahtar + '-cpu4x']) : '');
    }
  }
  ws.close();
} finally {
  c.kill(); await bekle(500);
  try { rmSync(profil, { recursive: true, force: true }); } catch {}
}
writeFileSync(join(out, `olcum${etiket}.json`), JSON.stringify({ tarih: new Date().toISOString(), ortam: 'Başsız Chrome (headless=new), bu bilgisayar', sonuc }, null, 2));



