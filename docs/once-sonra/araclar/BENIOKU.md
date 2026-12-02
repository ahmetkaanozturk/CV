# Ölçüm araçları (yayına gitmez)

Node 22+, ek paket yok; başsız Chrome kullanır. Site `python -m http.server 8000` ile açıkken:

- `node olc.mjs <url> <çıktı-klasörü>` — masaüstü 1440x900 ve mobil 390x844 (mobilde ayrıca CPU 4x),
  gece 00:00 ve gündüz 13:00 için ekran görüntüsü + 5 sn iz: stil/layout/paint/katman ms/sn ve kare durumu.
- `node analiz.mjs <url> [dakika]` — en sık stil geçersizleştiren animasyonlar (ortam: SETTLE, PRE, EARLY).
- `node kontrol.mjs <url> [yedek]` — konsol hatası ve tuval motoru (worker / ana iş parçacığı yedeği).
- `node cssbul.mjs styles.css '<bildirim-regex>' ['<seçici-regex>']` — CSS kural tarayıcı.

Önemli: başsız Chrome'da vsync yok; FPS sayısı göreli. Güvenilir ölçü ana iş parçacığı ms/sn.
Sayfada rAF ile FPS saymak ana iş parçacığını uyandırıp ölçümü bozar.
