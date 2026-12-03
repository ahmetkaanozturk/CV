# Bölüm 1c kuşlar — aynı koşulda önce/sonra (stil ms/sn, başsız Chrome, 2'şer tur, sırayla)

Önce = 6bfd015 (port 8001), sonra = bu değişiklik (port 8000). Değerler tur1 / tur2 → ortalama.

| Görünüm | Önce | Sonra |
|---|---|---|
| Masaüstü gece | 6.3 / 7.8 → 7.1 | 6.7 / 4.0 → 5.4 |
| Masaüstü gündüz | 5.5 / 4.1 → 4.8 | 5.0 / 4.8 → 4.9 |
| Mobil gece | 14.2 / 8.7 → 11.5 | 8.3 / 12.1 → 10.2 |
| Mobil gündüz | 4.6 / 3.9 → 4.3 | 4.8 / 4.0 → 4.4 |
| Mobil gece CPU 4x | 70.4 / 56.5 → 63.5 | 48.1 / 51.6 → 49.9 |
| Mobil gündüz CPU 4x | 55.0 / 50.8 → 52.9 | 49.3 / 38.0 → 43.7 |

Sonuç: masaüstü/mobil normalde fark gürültü içinde (±1-3 ms/sn); CPU 4x'te sonra daha düşük.
Tek koşulu olcum1c-kus.json'da.
