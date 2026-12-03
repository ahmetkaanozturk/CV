# Sahne paftalarını (ağaç, viyadük, eşya, şerit, gölet, canlı, araç, tren, gök) site görsellerine çevirir.
#   python -I isle2.py <ham> <hedef> <onizleme>
# Ölçüler mantıksal piksel (CSS'te 2x gösterilir). Izgara paftalar önce satırlara, sonra sütunlara bölünür.
import importlib.util, json, os, sys
import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('gi', r'C:/Users/outlo/OneDrive/Masaüstü/Flight/kagit-kanat/tools/gorsel-isle.py')
gi = importlib.util.module_from_spec(spec); spec.loader.exec_module(gi)
spec = importlib.util.spec_from_file_location('i1', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'isle.py'))
HAM, HEDEF, ONIZ = sys.argv[1:4]
sys.argv = ['isle.py', HAM + '_yok', HEDEF, ONIZ]  # isle.py'nin ana döngüsü boş klasörde çalışsın
os.makedirs(HAM + '_yok', exist_ok=True)
i1 = importlib.util.module_from_spec(spec); spec.loader.exec_module(i1)
kirp, pikselle, yaz = i1.kirp, i1.pikselle, i1.yaz

# ad -> (düzen, parçalar). düzen: ('satir', n) soldan sağa n parça; ('izgara', satir, [sütun sayıları]);
# ('ust_alt', n) üstten alta n parça; ('tek',). parça: (ad, yükseklik) ya da (ad, None, genişlik)
PAFTA = {
    'agaclar': (('satir', 6), [('agac-mese', 48), ('agac-cam', 55), ('agac-sonbahar', 38), ('agac-cali', 15), ('agac-mese2', 50), ('agac-cam2', 46)]),
    'esyalar': (('satir', 4), [('direk', 44), ('lamba', 30), ('bank', 14), ('cop', 11)]),
    'seritler': (('ust_alt', 3), [('serit-cimen', 24), ('serit-patika', 12), ('serit-bariyer', 9)]),
    'viyaduk': (('tek',), [('viyaduk', 66)]),
    'golet': (('tek',), [('golet', 46)]),
    'canlilar': (('izgara', 2, [4, 3]), [('sincap-otur', 11), ('sincap-kos', 9), ('ordek', 8), ('ordek-beyaz', 8), ('kelebek', 6), ('balik', 7), ('soget', 46)]),
    'araclar': (('izgara', 3, [2, 2, 2]), [('arac-taksi', None, 36), ('arac-spor', None, 36), ('arac-hatchback', None, 34), ('arac-van', None, 36), ('arac-stw', None, 37), ('arac-otobus', None, 54)]),
    'tren': (('ust_alt', 2), [('tren-lokomotif', 30), ('tren-vagon', 30)]),
    'gok': (('izgara', 2, [3, 3]), [('gunes', 34), ('ay', 30), ('ucak', None, 46), ('bulut1', None, 48), ('bulut2', None, 40), ('bulut3', None, 24)]),
}


def etiketle(m):
    """4-komşuluk bağlı bileşen etiketleri (yığınla yayılma)."""
    et = np.zeros(m.shape, np.int32); n = 0
    for y, x in zip(*np.where(m)):
        if et[y, x]:
            continue
        n += 1; yig = [(y, x)]; et[y, x] = n
        while yig:
            cy, cx = yig.pop()
            for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                if 0 <= ny < m.shape[0] and 0 <= nx < m.shape[1] and m[ny, nx] and not et[ny, nx]:
                    et[ny, nx] = n; yig.append((ny, nx))
    return et, n


def bilesenler(r, adet, olcek=3):
    """Saydam olmayan alanı bileşenlere ayırır; küçük parçalar x aralığı örtüşen büyük bileşene katılır.
    Her parça yalnız kendi pikselleriyle (komşular silinmiş) döner, soldan sağa."""
    m = r[::olcek, ::olcek, 3] > 128
    et, n = etiketle(m)
    alan = np.bincount(et.ravel())[1:]
    sira = np.argsort(-alan)
    ana = [int(i) + 1 for i in sira[:adet]]
    aralik = {}
    for e in range(1, n + 1):
        xs = np.where((et == e).any(axis=0))[0]; aralik[e] = (xs.min(), xs.max())
    grup = {e: e for e in ana}
    for e in range(1, n + 1):
        if e in grup:
            continue
        x0, x1 = aralik[e]
        en_iyi = max(ana, key=lambda a: min(x1, aralik[a][1]) - max(x0, aralik[a][0]))
        if min(x1, aralik[en_iyi][1]) - max(x0, aralik[en_iyi][0]) >= 0:
            grup[e] = en_iyi
    out = []
    for a in sorted(ana, key=lambda a: aralik[a][0]):
        es = [e for e, g in grup.items() if g == a]
        km = np.isin(et, es)
        buyuk = np.kron(km, np.ones((olcek, olcek), bool))[:r.shape[0], :r.shape[1]]
        buyuk = gi.genislet(buyuk, olcek)
        s = r.copy(); s[~buyuk, 3] = 0
        out.append(s)
    return out


def parcala(r, duzen):
    if duzen[0] == 'tek':
        return [r]
    if duzen[0] == 'satir':
        p = gi.bol(r, 1, duzen[1])
        if p is None:  # yedek: bağlı bileşenler (ağaçlar birbirine 2-3 px yaklaştı)
            p = bilesenler(r, duzen[1])
        return p
    if duzen[0] == 'ust_alt':
        return gi.bol(r, 0, duzen[1])
    satirlar = gi.bol(r, 0, duzen[1])
    if satirlar is None:
        return None
    out = []
    for s, n in zip(satirlar, duzen[2]):
        p = gi.bol(s, 1, n)
        if p is None:
            return None
        out += p
    return out


bilgi = {}
for dosya in sorted(os.listdir(HAM)):
    ad, uz = os.path.splitext(dosya)
    onek, _, surum = ad.partition('_')
    if onek not in PAFTA:
        continue
    duzen, parcalar = PAFTA[onek]
    r = gi.zemini_sil(Image.open(os.path.join(HAM, dosya)))
    pp = parcala(r, duzen)
    if pp is None or len(pp) != len(parcalar):
        print('BÖLÜNEMEDİ', dosya, None if pp is None else len(pp)); continue
    for tanim, pr in zip(parcalar, pp):
        k = kirp(pr)
        h = tanim[1] if tanim[1] else max(1, round(k.shape[0] * tanim[2] / k.shape[1]))
        p = pikselle(k, h)
        yaz(p, f'{tanim[0]}-{surum}'); bilgi[f'{tanim[0]}-{surum}'] = p.shape[1::-1]
print(json.dumps(bilgi))
