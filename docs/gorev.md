# Görev: ahmetkaanozturk.com — akıcılık (performans) ve görsel iyileştirme

Bu proje statik bir kişisel site (HTML + CSS + vanilla JS, framework yok). Ana sayfa (`index.html` + `styles.css` + `script.js`) animasyonlu piksel-art bir şehir sahnesi; `about.html` / `contact.html` ise `about.css` + `page.js` kullanıyor. Çoklu dil `lang.js` içinde (`data-i18n` öznitelikleri).

## 0. Başlamadan önce
- Çalışma dalı: GitHub `ahmetkaanozturk/CV` deposunda `ccr-8f8571cd-09qsj4` dalı (PR #1). En güncel kod orada; `main` ve Cloudflare'deki canlı sürüm daha eski. Önce bu dalı çek ve onun üzerinde çalış.
- Siteyi yerelde aç: proje klasöründe `python -m http.server 8000` → http://localhost:8000

## 1. Akıcılık — ölçülmüş sorunlar (öncelik sırasıyla)

Ölçüm (masaüstü 1440×900): sayfada ~3.300 DOM öğesi ve **350 eşzamanlı CSS animasyonu** var. JavaScript ana iş parçacığının yalnızca ~%16'sını kullanıyor; darboğaz **çizim (paint/raster)**. Tüm `filter` değerleri kapatılınca FPS ~2 katına çıkıyor; animasyonlar durdurulunca ~3.5 katına. Sayfa bu yüzden kendini `perf-mode-eco` sınıfına düşürüyor.

> **ANA KURAL: Hiçbir animasyon kaldırılmayacak, sayısı azaltılmayacak ve sade görünmeyecek.** Amaç aynı (hatta daha zengin) hareketi ucuz yoldan çizmek. Değişiklik sonrası sahne en az önceki kadar canlı görünmeli.

Animasyonlu öğeye uygulanan `filter`, o öğenin her karede yeniden rasterize edilmesine yol açıyor. Yalnızca `transform` ve `opacity` değişen öğeler ise GPU'da bir kez çizilip kaydırılıyor. Düzeltilecekler:

1. **`.tree` (54 adet, hepsi `treeSway` ile animasyonlu)** — `filter: drop-shadow(0 2px 4px rgba(0,0,0,.3))`. En büyük maliyet bu.
   → Filtreyi sallanan öğeden kaldır. Gölgeyi ağacın altına **sabit** yarı saydam bir elips olarak çiz (yerde duran gerçekçi gölge); yalnızca tepe/gövde `transform` ile, `transform-origin` gövde dibinde olacak şekilde sallansın.
2. **`.skyline-distant`** — ~490.000 px² alan, `filter: contrast(0.9)`, içinde 9 animasyonlu öğe var.
   → Filtreyi kaldır, kontrast etkisini renk değerlerine doğrudan uygula.
3. **`.building::before` (10 adet)** — `filter: brightness(0.88)`, ~333.000 px².
   → Filtre yerine koyulaştırılmış arka plan rengi kullan (`.b1`–`.b4`'teki `:before` renk kurallarına bak).
4. **Küçük ama animasyonlu, `drop-shadow` filtreli öğeler:** `.pond-fountain`, `.bird-svg`, `.pond-swimmer`, `.koi-swimmer`, `.hakkimda-cat`, `.squirrel-tree`, `.water-lily-cluster`, `.grass-squirrel`, `.strobe-white`, `.beacon-red`, bazı `I` (pencere) öğeleri.
   → Aynı yaklaşım: gölgeyi statik yap veya kaldır.
5. **Parçacıklar tek `<canvas>`'a:** `starPulse` (60 ayrı yıldız), `leafBlow` / `leaf3DTumble` / `leafSway` (18'er yaprak) ve ateş böcekleri şu an her biri ayrı DOM öğesi + ayrı animasyon. Bunları sahnenin arkasında/önünde duran tam ekran bir `<canvas>` ve **tek bir `requestAnimationFrame` döngüsü** ile çiz. Aynı maliyetle **daha fazla** parçacık çizilebilir: yıldızlar farklı hızlarda parıldasın, yapraklar rüzgârla savrulup dönsün, ateş böcekleri yumuşak yollar izlesin. Piksel-art görünümü korunsun (`imageSmoothingEnabled = false`, tam sayı koordinatlar). `devicePixelRatio`'yu hesaba kat.
6. **Katman yükseltme:** Sürekli hareket eden büyük grupları (bulutlar, araba şeritleri, kuş sürüsü, tren) `will-change: transform` ile ayrı katmana al. Her küçük öğeye ekleme (bellek); DevTools → Rendering → "Layer borders" ile katman sayısını kontrol et.
7. **`backdrop-filter: blur()`** — `.lang-dropdown-menu`, `.time-slider-capsule`, `.status`, `.lang-capsule-btn`. Bulanıklığı 4–6px'e indir; görünüm korunsun.
8. Animasyonlarda yalnızca `transform` ve `opacity` kullanılsın. SVG `rx` animasyonu (8 adet) ve `filter` animasyonu (5 adet) var; aynı görsel etkiyi `transform`/`opacity` ile yeniden yaz.
9. **Görünmeyeni durdur:** `document.visibilitychange` ile sekme gizliyken, `IntersectionObserver` ile ekran dışındaki bölümlerde animasyonları duraklat (`animation-play-state: paused` ve canvas döngüsünü durdur).
10. **Eco mod yerine kademeli kalite:** Şu an `perf-mode-eco` efektleri kapatıyor. Bunun yerine ilk saniyelerde ölçülen FPS'e, `navigator.hardwareConcurrency`'ye ve ekran boyutuna göre yalnızca **canvas parçacık sayısını** ölçekle (ör. güçlü cihaz %100, zayıf %60). Hiçbir sahne öğesi tamamen kaybolmasın.
11. `prefers-reduced-motion: reduce` için hareketi yavaşlatan/sadeleştiren bir kural ekle (yalnızca bu ayarı açan kullanıcılar için).

## 1b. Animasyonları daha iyi yapmak
- **Ortak rüzgâr sistemi:** JS'te tek bir rüzgâr değeri (yavaş değişen + ara sıra esinti) üret. Ağaçların sallanma açısı, sazlıklar, canvas yaprakları aynı rüzgârdan etkilensin; esinti gelince hepsi birlikte eğilsin. CSS değişkenini `:root` yerine yalnızca ilgili kapsayıcıya yaz (gereksiz stil hesaplamasını önlemek için) ve en fazla birkaç karede bir güncelle.
- **Doğal hareket:** `linear` yerine `ease-in-out` / özel `cubic-bezier` eğrileri kullan; benzer öğelere rastgele süre ve `animation-delay` ver ki senkron "tik tak" sallanma olmasın.
- **Parallax derinlik:** Fare hareketiyle (masaüstü) ve cihaz eğimiyle (mobil, `deviceorientation`, izin gerektirirse sessizce atla) uzak siluet az, binalar orta, ön plan ağaçlar çok kaysın. Sadece birkaç büyük katmana `transform` uygula.
- **Yumuşak gece/gündüz geçişi:** Gökyüzü renk geçişleri yumuşak olsun, akşam pencere ışıkları rastgele sırayla teker teker yansın.

**Doğrulama:** Chrome DevTools → Performance panelinde, değişiklikten önce ve sonra 5 saniyelik kayıt al. Mobil için CPU 4× yavaşlatılmış kaydı da al. FPS ve "Paint"/"Rasterize" sürelerini karşılaştır. Hedef: masaüstünde 60 FPS'e yakın; `perf-mode-eco`'ya düşmemesi. Görsel olarak sahne aynı görünmeli (önce/sonra ekran görüntüsü al).

## 1c. Sahnedeki tüm çizimleri yenile (daha detaylı ve daha güzel)
Ekrandaki her öğe daha kaliteli piksel-art olarak yeniden çizilsin. Piksel-art stili, renk paleti ve gece/gündüz uyumu korunsun; her öğe 1. bölümdeki performans kurallarına uymalı (hareket eden kısımda `filter` yok, yalnızca `transform`/`opacity` animasyonu).
- **Kuşlar** (`birdSvg`, `.bird-svg`): daha akıcı kanat çırpma (en az 4–6 kare), süzülme anları, sürü halinde doğal V/dağınık uçuş; bazıları binalara/tellere konup kalksın.
- **Ağaçlar** (`forestBush`, `tallPine`, `autumnTree`, `broadOak`, söğüt, huş): daha zengin yaprak dokusu, 3–4 tonlu gölgelendirme, gövdede doku; tepe kısmı rüzgârla sallansın, gövde sabit kalsın; yerde sabit gölge.
- **Binalar** (`.building`, `.px-win`, çatı öğeleri): daha fazla mimari detay (balkon, klima, anten, çatı su deposu, tabela); pencerelerde perde/oda ışığı çeşitliliği; geceleri pencerelerde ara sıra yanıp sönen ışık ve TV mavisi titreşimi.
- **Araçlar** (`carSvg`, `.car`, `.veh`): araç çeşitliliği (sedan, taksi, otobüs, kamyonet, motosiklet); dönen tekerlekler, gece far ve stop lambası ışık huzmeleri; farklı hızlarda şerit akışı.
- **Tren** (`.city-track`, viyadük): çok vagonlu, pencerelerinde yolcu siluetleri, geceleri iç aydınlatma, geçerken hafif sarsıntı.
- **Gökyüzü:** güneş/ay, bulutlar (katmanlı, farklı hızlarda), yıldızlar, kayan yıldız, uçak; şafak ve akşam renk geçişleri daha zengin.
- **Park ve havuz:** fıskiye su damlaları, ördek/kuğu/koi hareketleri, nilüferler, sazlıklar, banklar, kediler, sincap; su yüzeyinde yansıma ve parıltı.
- Yeni çizimler için önce 1–2 öğede (ör. bir ağaç ve bir araba) örnek göster, onaylanınca tüm sahneye uygula.
- Her öğe için önce/sonra ekran görüntüsü al (gece ve gündüz, masaüstü ve 390px mobil) ve `docs/once-sonra/` klasörüne kaydet.

## 2. Görsel iyileştirmeler
- **Mobil (390px) ana sayfa:** Üst menü sıkışık; dil düğmesi (EN) ayın üstüne biniyor. Başlık bölümünü mobilde ferahlat; menü, dil düğmesi ve saat kapsülü çakışmasın.
- **Hakkımda / İletişim:** Kartlarda çok boş alan var ve sayfa ana sayfadaki piksel-şehir temasından kopuk duruyor. Kart iç boşluklarını ve hizalamayı düzelt, piksel temasıyla uyumlu küçük dokunuşlar ekle. Tasarım dili ana sayfayla tutarlı olsun.
- Gece/gündüz temalarının ikisinde de metin kontrastı yeterli olsun (WCAG AA).
- İçerik metinlerini (beceri seviyeleri, projeler vb.) **değiştirme**; bunlar site sahibinden gelecek.

## 3. Kurallar
- Sayfaya satır içi `<script>` ekleme. Kod `.js` dosyalarında kalsın (`phase-init.js`, `theme-init.js`, `page.js`, `script.js`, `lang.js`).
- `_headers` ve `_redirects` dosyalarını bozma.
- `data-i18n` özniteliklerini koru; yeni metin eklersen `lang.js`'teki `tr` ve `en` çevirilerini de ekle.
- Değiştirdiğin CSS/JS dosyalarının HTML'deki `?v=` sürüm numarasını bir artır (ör. `styles.css?v=207` → `?v=208`), yoksa ziyaretçiler eski dosyayı görür.
- Framework veya build aracı ekleme.
- Değişiklikleri `ccr-8f8571cd-09qsj4` dalına commit'le.

## 4. Yayına alma (Cloudflare)
Site Cloudflare'de **`divine-bush-641c`** adlı Worker'da statik dosya olarak duruyor ve `ahmetkaanozturk.com` bu Worker'a bağlı. `oyun.ahmetkaanozturk.com`'a bağlı **`wanderers-path`** Worker'ına dokunma.

1. Proje kökünde `deploy/` klasörü oluştur. İçinde `dist/` klasörü olsun ve **yalnızca** şu dosyalar kopyalansın:
   `index.html about.html contact.html cv-print.html cv-print-tr.html styles.css sahne-piksel.css img/ fonts/ about.css script.js fx-worker.js lang.js phase-init.js theme-init.js page.js favicon.svg og-preview.png cv.pdf cv-tr.pdf cv-photo.jpeg robots.txt sitemap.xml _headers _redirects .well-known/security.txt`
   (`README.md`, `LICENSE`, `build-cv.js`, `.git` yayına gitmesin.)
2. `deploy/wrangler.jsonc`:
   ```jsonc
   {
     "name": "divine-bush-641c",
     "compatibility_date": "2026-10-10",
     "workers_dev": true,
     "routes": [{ "pattern": "ahmetkaanozturk.com", "custom_domain": true }],
     "assets": {
       "directory": "./dist",
       "html_handling": "auto-trailing-slash",
       "not_found_handling": "none"
     }
   }
   ```
3. `deploy/` içinde önce `npx wrangler@4 deploy --dry-run`, sorun yoksa `npx wrangler@4 deploy`. (İlk seferde `npx wrangler@4 login` ile tarayıcıdan giriş istenir.)
4. Yükledikten sonra kontrol et: https://ahmetkaanozturk.com açılıyor mu, `/about` ve `/contact` çalışıyor mu, `/cv-photo.jpeg` 200 dönüyor mu, tarayıcı konsolunda hata var mı.
5. Sorun olursa Cloudflare panelinde Workers & Pages → divine-bush-641c → Deployments sekmesinden önceki sürüme geri dönülebilir.
