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
  - Doğrudan indirilebilir `cv.pdf` belgesi
- **Siber Güvenlik & Web Sıkılaştırma (Hardening):**
  - Kapsamlı Content-Security-Policy (CSP) başlıkları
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
├── contact.html        <- İletişim sayfası (EN)
├── iletisim.html       <- İletişim sayfası (TR)
├── cv-print.html       <- Yazdırılabilir İngilizce CV
├── cv-print-tr.html    <- Yazdırılabilir Türkçe CV
├── cv.pdf              <- İndirilebilir PDF özgeçmiş
├── cv-photo.jpeg       <- Profil fotoğrafı
├── styles.css          <- Ana tasarım ve piksel tema stilleri
├── script.js           <- Etkileşim ve animasyon mantığı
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

## 📄 Lisans

Bu proje [MIT Lisansı](LICENSE) altında açık kaynak olarak lisanslanmıştır.
