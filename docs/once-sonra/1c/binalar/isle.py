# agy ham görsellerini site görsellerine çevirir: macenta zemini siler, ön plan paftalarını binalara böler,
# her binayı ortak paletle ve "baskın renk" küçültmesiyle piksel ızgarasına indirir, WebP yazar.
#   python -I isle.py <ham_klasoru> <hedef_klasoru> <onizleme_klasoru>
# Paftalar: on1 (p1,p2,p3,p4), on2 (p5,p6,p7), on3 (p8,p9,p10); uzak = tek şerit. Sürümler: _gunduz, _gece.
import importlib.util, json, os, sys
import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('gi', r'C:/Users/outlo/OneDrive/Masaüstü/Flight/kagit-kanat/tools/gorsel-isle.py')
gi = importlib.util.module_from_spec(spec); spec.loader.exec_module(gi)

HAM, HEDEF, ONIZ = sys.argv[1:4]
PAFTA = {'on1': ['p1', 'p2', 'p3', 'p4'], 'on2': ['p5', 'p6', 'p7'], 'on3': ['p8', 'p9', 'p10']}
# Hedef yükseklik: mevcut CSS binalarının yüksekliği (px). Bir mantıksal piksel = OLCEK css px.
YUK = {'p1': 245, 'p2': 297, 'p3': 323, 'p4': 271, 'p5': 226, 'p6': 310, 'p7': 277, 'p8': 242, 'p9': 258, 'p10': 287}
OLCEK = 2
UZAK_YUK = 150  # mantıksal piksel (css'te 2x = 300 px)


def kirp(r):
    m = r[..., 3] > 128
    ys, xs = np.where(m)
    return r[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def pikselle(r, h, renk_sayisi=32):
    """Baskın palet rengiyle küçültür (ortalama renkleri karartıyordu). h: hedef yükseklik (mantıksal px)."""
    H, W = r.shape[:2]
    w = max(1, round(W * h / H))
    rgb = Image.fromarray(np.clip(r[..., :3], 0, 255).astype(np.uint8))
    q = rgb.quantize(colors=renk_sayisi, method=Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[:renk_sayisi * 3], np.float32).reshape(-1, 3)
    idx = np.asarray(q).astype(np.int32)
    opak = r[..., 3] > 128
    cikti = np.zeros((h, w, 4), np.float32)
    ys = np.linspace(0, H, h + 1).astype(int); xs = np.linspace(0, W, w + 1).astype(int)
    for j in range(h):
        for i in range(w):
            o = opak[ys[j]:ys[j + 1], xs[i]:xs[i + 1]]
            if o.size == 0 or o.mean() < 0.5:
                continue
            k = np.bincount(idx[ys[j]:ys[j + 1], xs[i]:xs[i + 1]][o], minlength=len(pal)).argmax()
            cikti[j, i, :3] = pal[k]; cikti[j, i, 3] = 255
    return cikti


def yaz(r, ad):
    os.makedirs(HEDEF, exist_ok=True)
    Image.fromarray(r.astype(np.uint8)).save(os.path.join(HEDEF, ad + '.png'), optimize=True)
    os.makedirs(ONIZ, exist_ok=True)
    b = Image.fromarray(r.astype(np.uint8)).resize((r.shape[1] * 3, r.shape[0] * 3), Image.NEAREST)
    z = Image.new('RGBA', b.size, (150, 200, 235, 255)); z.alpha_composite(b)
    z.convert('RGB').save(os.path.join(ONIZ, ad + '.png'))


bilgi = {}
for dosya in sorted(os.listdir(HAM)):
    ad, uz = os.path.splitext(dosya)
    if uz.lower() not in ('.jpg', '.jpeg', '.png'):
        continue
    onek, surum = ad.split('_')
    r = gi.zemini_sil(Image.open(os.path.join(HAM, dosya)))
    if onek == 'uzak':
        p = pikselle(kirp(r), UZAK_YUK, 24)
        yaz(p, f'uzak-{surum}'); bilgi[f'uzak-{surum}'] = p.shape[1::-1]
        continue
    adlar = PAFTA[onek]
    parca = gi.bol(r, 1, len(adlar))
    if parca is None:
        print('BÖLÜNEMEDİ', dosya); continue
    for b, pr in zip(adlar, parca):
        p = pikselle(kirp(pr), YUK[b] // OLCEK)
        yaz(p, f'{b}-{surum}'); bilgi[f'{b}-{surum}'] = p.shape[1::-1]
print(json.dumps(bilgi))
