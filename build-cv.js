const { execSync } = require('child_process');
const path = require('path');

const htmlPath = path.resolve(__dirname, 'cv-print.html');
const pdfPath = path.resolve(__dirname, 'cv.pdf');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

console.log('Generating single-page CV PDF...');
try {
  execSync(`"${edgePath}" --headless=new --print-to-pdf="${pdfPath}" --no-pdf-header-footer "file:///${htmlPath.replace(/\\/g, '/')}"`);
  console.log('✅ cv.pdf başarıyla oluşturuldu! (' + pdfPath + ')');
} catch (err) {
  console.error('❌ Hata oluştu:', err.message);
}

