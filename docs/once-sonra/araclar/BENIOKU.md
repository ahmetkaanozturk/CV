# Ölçüm araçları (yayına gitmez)

Node 22+, ek paket yok; başsız Chrome kullanır. Site `python -m http.server 8000` ile açıkken:

- `node olc.mjs <url> <çıktı-klasörü>` — masaüstü 1440x900 ve mobil 390x844 (mobilde ayrıca CPU 4x),
  gece 00:00 ve gündüz 13:00 için ekran görüntüsü + 5 sn iz: stil/layout/paint/katman ms/sn ve kare durumu.
- `node analiz.mjs <url> [dakika]` — en sık stil geçersizleştiren animasyonlar (ortam: SETTLE, PRE, EARLY).
- `node kontrol.mjs <url> [yedek]` — konsol hatası ve tuval motoru (worker / ana iş parçacığı yedeği).
- `node cssbul.mjs styles.css '<bildirim-regex>' ['<seçici-regex>']` — CSS kural tarayıcı.

Önemli: başsız Chrome'da vsync yok; FPS sayısı göreli. Güvenilir ölçü ana iş parçacığı ms/sn.
Sayfada rAF ile FPS saymak ana iş parçacığını uyandırıp ölçümü bozar.

Ölçüm gürültüsü (2026-12-02): aynı kodda stil ms/sn turdan tura ±1-3 oynuyor, eski json ile kıyas yanıltır.
Karşılaştırma: `git archive <önceki-commit> | tar -x -C <geçici>` → orada `python -m http.server 8001`;
olc.mjs'i 8001 (önce) ve 8000 (sonra) için sırayla en az 2'şer tur çalıştır, ölçüm sırasında başka başsız Chrome açma.
Örnek: `../bolum1c-kus/karsilastirma.md`. Kuş yakın çekimi: `../1c/kus-yakin.mjs` (animasyonu dondurur;
negatif gecikmede currentTime eksiye düşer, araç süreyi ekleyerek sarar).
