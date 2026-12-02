// node cek.mjs <url> <çıktı.png> [genişlik] [bekleme-ms]  — başsız Chrome ile tam sayfa ekran görüntüsü
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, out, gen = '1380', bek = '1500'] = process.argv.slice(2);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profil = mkdtempSync(join(tmpdir(), 'cek-'));
const PORT = 9800 + Math.floor(Math.random() * 150);
const c = spawn(CHROME, ['--headless=new', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, 'about:blank'], { stdio: 'ignore' });
const bekle = ms => new Promise(r => setTimeout(r, ms));
try {
  let sayfa = null;
  for (let i = 0; i < 50 && !sayfa; i++) { try { sayfa = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(h => h.type === 'page'); } catch { await bekle(200); } }
  const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let no = 0; const bekleyen = new Map();
  ws.addEventListener('message', m => { const v = JSON.parse(m.data); if (bekleyen.has(v.id)) { bekleyen.get(v.id)(v); bekleyen.delete(v.id); } });
  const gonder = (method, params = {}) => new Promise(r => { const id = ++no; bekleyen.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await gonder('Emulation.setDeviceMetricsOverride', { width: +gen, height: 800, deviceScaleFactor: 1, mobile: false });
  await gonder('Page.navigate', { url });
  await bekle(+bek);
  const h = (await gonder('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true })).result.result.value;
  await gonder('Emulation.setDeviceMetricsOverride', { width: +gen, height: h, deviceScaleFactor: 1, mobile: false });
  await bekle(300);
  const r = await gonder('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(r.result.data, 'base64'));
  console.log('kaydedildi', out, h);
  ws.close();
} finally { c.kill(); await bekle(300); try { rmSync(profil, { recursive: true, force: true }); } catch {} }
