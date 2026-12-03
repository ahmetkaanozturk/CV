# Ahmet Kaan Öztürk — Kişisel CV & İnteraktif Piksel Portfolyo Web Sitesi

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

Bu depo, **Ahmet Kaan Öztürk**'e ait kişisel web sitesi, interaktif piksel temalı portfolyo, çok dilli (TR / EN) CV ve iletişim sayfalarını barındırır.

Canlı web sitesi: **[ahmetkaanozturk.com](https://ahmetkaanozturk.com)**

---

## 🌟 Öne Çıkan Özellikler

- **İnteraktif Piksel Şehir Teması:** Özel tasarlanmış retro/piksel arayüz öğeleri ve dinamik animasyonlar.
- **Çoklu Dil Desteği (i18n):** Türkçe ve İngilizce dilleri arasında dinamik geçiş (`lang.js`).
- **Yazdırılabilir CV Şablonları:**
  - Türkçe Yazdırma Görünümü (`cv-print-tr.html`)
  - İngilizce Yazdırma Görünümü (`cv-print.html`)
  - İndirilebilir PDF'ler: `cv.pdf` (EN) ve `cv-tr.pdf` (TR) — site dili Türkçe ise Türkçe PDF indirilir
- **Siber Güvenlik & Web Sıkılaştırma (Hardening):**
  - Satır içi (inline) script içermeyen katı Content-Security-Policy (CSP) başlıkları (`_headers`)
  - `X-Content-Type-Options: nosniff`
  - `Permissions-Policy` ve katı referans politikaları
- **SEO & Sosyal Medya Uyumlu (Open Graph):** Dinamik önizleme kartları, zengin meta etiketleri ve optimize edilmiş `sitemap.xml`.
- **Statik & Hızlı:** Sıfır ağır framework bağımlılığı; modern Vanilla JS, HTML5 ve CSS3 ile ultra hızlı yükleme süresi.

---

## 📁 Proje Yapısı

```
CV/
├── index.html          <- Ana sayfa ve interaktif portfolyo
├── about.html          <- Hakkımda sayfası
├── contact.html        <- İletişim sayfası (/iletisim adresinden de açılır)
├── cv-print.html       <- Yazdırılabilir İngilizce CV
├── cv-print-tr.html    <- Yazdırılabilir Türkçe CV
├── cv.pdf              <- İndirilebilir PDF özgeçmiş (EN)
├── cv-tr.pdf           <- İndirilebilir PDF özgeçmiş (TR)
├── build-cv.js         <- CV PDF'lerini HTML'den üreten betik
├── cv-photo.jpeg       <- Profil fotoğrafı
├── styles.css          <- Ana tasarım ve piksel tema stilleri
├── script.js           <- Etkileşim ve animasyon mantığı
├── phase-init.js       <- Ana sayfa gün evresini ilk çizimden önce ayarlar
├── theme-init.js       <- Hakkımda/İletişim temasını ilk çizimden önce ayarlar
├── page.js             <- Hakkımda/İletişim sayfa etkileşimleri
├── _headers            <- Cloudflare güvenlik ve önbellek başlıkları
├── _redirects          <- Cloudflare yönlendirmeleri
├── lang.js             <- Türkçe / İngilizce dil yöneticisi
├── sitemap.xml         <- Arama motoru haritası
├── robots.txt          <- Arama motoru direktifleri
├── LICENSE             <- MIT Açık Kaynak Lisansı
└── README.md           <- Bu dokümantasyon
```

---

## 🚀 Yerel Olarak Çalıştırma

Projeyi bilgisayarınızda yerel olarak görüntülemek için herhangi bir statik sunucu yeterlidir:

### Seçenek 1: Python ile
```bash
python -m http.server 8000
```
Ardından tarayıcınızdan `http://localhost:8000` adresini açın.

### Seçenek 2: VS Code Live Server Eklentisi
`index.html` dosyasına sağ tıklayıp **"Open with Live Server"** seçeneğini seçebilirsiniz.

---

## 📄 CV PDF'lerini Yeniden Oluşturma

`cv-print.html` veya `cv-print-tr.html` değiştiğinde PDF'leri yeniden üretin (Edge, Chrome veya Chromium gerekir):

```bash
node build-cv.js        # cv.pdf ve cv-tr.pdf
node build-cv.js tr     # yalnızca cv-tr.pdf
```

Tarayıcı otomatik bulunamazsa yolunu `CHROME_PATH` ortam değişkeniyle verin.

---

## 📄 Lisans

Bu proje [MIT Lisansı](LICENSE) altında açık kaynak olarak lisanslanmıştır.
