// CV PDF'lerini yazdırılabilir HTML sayfalarından üretir.
//   node build-cv.js            -> cv.pdf (EN) ve cv-tr.pdf (TR)
//   node build-cv.js tr         -> yalnızca cv-tr.pdf
// Chromium tabanlı bir tarayıcı gerekir (Edge, Chrome veya Chromium).
// Bulunamazsa yolunu CHROME_PATH ortam değişkeniyle verin.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const TARGETS = {
  en: { html: 'cv-print.html', pdf: 'cv.pdf' },
  tr: { html: 'cv-print-tr.html', pdf: 'cv-tr.pdf' },
};

const CANDIDATES = {
  win32: [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ],
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ],
  linux: [
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ],
};

function findBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const found = (CANDIDATES[process.platform] || []).find((p) => fs.existsSync(p));
  if (!found) {
    console.error('❌ Chromium tabanlı tarayıcı bulunamadı. CHROME_PATH ile yolunu belirtin.');
    process.exit(1);
  }
  return found;
}

const browser = findBrowser();
const langs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TARGETS);
let failed = false;

for (const lang of langs) {
  const target = TARGETS[lang];
  if (!target) {
    console.error(`❌ Bilinmeyen dil: ${lang} (geçerli: ${Object.keys(TARGETS).join(', ')})`);
    failed = true;
    continue;
  }
  const htmlUrl = pathToFileURL(path.resolve(__dirname, target.html)).href;
  const pdfPath = path.resolve(__dirname, target.pdf);
  console.log(`${target.html} -> ${target.pdf} oluşturuluyor...`);
  try {
    execFileSync(browser, [
      '--headless=new',
      '--disable-gpu',
      `--print-to-pdf=${pdfPath}`,
      '--no-pdf-header-footer',
      '--virtual-time-budget=5000', // yazı tiplerinin yüklenmesini bekle
      // Linux'ta root olarak (ör. Docker/CI) çalışırken Chromium sandbox'sız başlamalı
      ...(process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : []),
      htmlUrl,
    ], { stdio: 'pipe' });
    console.log(`✅ ${target.pdf} oluşturuldu (${pdfPath})`);
  } catch (err) {
    console.error(`❌ ${target.pdf} oluşturulamadı:`, err.message);
    failed = true;
  }
}

process.exit(failed ? 1 : 0);
