# img/sahne görsellerini son haline getirir ve sahne-piksel.css'i üretir.
#   python -I bagla.py <site_klasoru>
# 1) Tren: arka lokomotif (aynalı) + vagon + lokomotif tek şerit. Koi: başı sağa döndürülür.
# 2) Gece ya da akşam sürümü olmayan görsellere renk çarpımıyla akşam/gece sürümü (filtre ebeveyndeki
#    farları da karartırdı; ayrı dosya ışıkları etkilemez).
# 3) Her öğe için gündüz/akşam/gece arka plan kuralı; eski SVG/CSS çizim çocukları gizlenir.
import os, sys
import numpy as np
from PIL import Image

SITE = sys.argv[1]
D = os.path.join(SITE, 'img', 'sahne')
yol = lambda ad: os.path.join(D, ad + '.png')
ac = lambda ad: np.asarray(Image.open(yol(ad)).convert('RGBA')).astype(np.float32)
kaydet = lambda a, ad: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(yol(ad), optimize=True)

# 1) Tren şeridi
for s in ('gunduz', 'gece'):
    lok, vag = ac(f'tren-lokomotif-{s}'), ac(f'tren-vagon-{s}')
    h = max(lok.shape[0], vag.shape[0])
    alta = lambda a: np.concatenate([np.zeros((h - a.shape[0], a.shape[1], 4), np.float32), a]) if a.shape[0] < h else a
    bosluk = np.zeros((h, 2, 4), np.float32)
    kaydet(np.concatenate([alta(lok[:, ::-1]), bosluk, alta(vag), bosluk, alta(lok)], axis=1), f'tren-{s}')
b = ac('balik-gunduz')
if b.shape[0] > b.shape[1]:  # baş yukarıdan sağa (bir kez)
    kaydet(np.rot90(b, k=-1), 'balik-gunduz')

# 2) Renk çarpımıyla akşam / gece
CARP = {'aksam': np.array([0.93, 0.78, 0.74]), 'gece': np.array([0.40, 0.46, 0.66])}
for f in sorted(os.listdir(D)):
    if not f.endswith('-gunduz.png'):
        continue
    ad = f[:-len('-gunduz.png')]
    a = ac(ad + '-gunduz')
    for s, c in CARP.items():
        if s == 'gece' and os.path.exists(yol(ad + '-gece')) and ad in ('direk', 'lamba', 'bank', 'cop', 'tren', 'tren-lokomotif', 'tren-vagon'):
            continue  # üretilmiş gerçek gece görseli var
        b = a.copy(); b[..., :3] *= c
        kaydet(b, f'{ad}-{s}')
boyut = {f[:-4]: Image.open(os.path.join(D, f)).size for f in os.listdir(D) if f.endswith('.png')}

# 3) CSS
K = 'html:root body .scene '
css = ['/* Bölüm 1c sahne: Gemini piksel görselleri (img/sahne). bagla.py üretir; elle düzenleme. */']


def kural(sec, ad, konum='center bottom', olcu='contain', tekrar='no-repeat', ek='', gizle=('svg',)):
    secler = [K + s for s in sec.split(',')]
    css.append(',\n'.join(secler) + ' {\n  background: url("img/sahne/%s-gunduz.png") %s / %s %s !important;\n'
               '  image-rendering: pixelated; border: 0 !important; box-shadow: none !important; border-radius: 0 !important;%s\n}' % (ad, konum, olcu, tekrar, ek))
    for faz, s in (('phase-dusk', 'aksam'), ('phase-dawn', 'aksam'), ('phase-night', 'gece')):
        css.append(',\n'.join(f'html:root.{faz} body .scene ' + x.strip() for x in sec.split(',')) +
                   ' { background-image: url("img/sahne/%s-%s.png") !important; }' % (ad, s))
    if gizle:
        css.append(',\n'.join(K + x.strip() + ' > ' + g for x in sec.split(',') for g in gizle) + ' { display: none !important; }')


px = lambda ad, olcek=2: '%dpx %dpx' % (boyut[ad + '-gunduz'][0] * olcek, boyut[ad + '-gunduz'][1] * olcek)

# Ağaçlar (rüzgâr animasyonu kalır; SVG gövde ve taç gizli)
kural('.tree-row .tree.f-oak:nth-child(odd)', 'agac-mese')
kural('.tree-row .tree.f-oak:nth-child(even)', 'agac-mese2')
kural('.tree-row .tree.f-pine:nth-child(odd)', 'agac-cam')
kural('.tree-row .tree.f-pine:nth-child(even)', 'agac-cam2')
kural('.tree-row .tree.f-autumn', 'agac-sonbahar')
kural('.tree-row .tree.f-bush', 'agac-cali')
for tur, (g, y) in {'f-oak': (62, 82), 'f-pine': (40, 100), 'f-autumn': (54, 70), 'f-bush': (50, 26)}.items():
    css.append(K + f'.tree-row .tree.{tur} {{ width: {g}px !important; height: {y}px !important; }}')
    css.append(K + f'.tree-row .tree.{tur}:nth-child(3n) {{ width: {round(g * 1.15)}px !important; height: {round(y * 1.15)}px !important; }}')
    css.append(K + f'.tree-row .tree.{tur}:nth-child(4n+1) {{ width: {round(g * 0.85)}px !important; height: {round(y * 0.85)}px !important; }}')
css.append(K + '.tree-row .tree > * { display: none !important; }\n' + K + '.tree-row .tree::before, ' + K + '.tree-row .tree::after { display: none !important; }')

# Viyadük: tekrar eden şerit; eski korkuluk, ray, travers, tabla ve ayaklar gizli
kural('.bridge', 'viyaduk', 'left bottom', 'auto 100%', 'repeat-x', gizle=('*',))
css.append(K + '.railway-barrier-front { display: none !important; }')
css.append(K + '.bridge::before, ' + K + '.bridge::after { display: none !important; }')
# Katener direkleri (kablolar SVG olarak kalır)
kural('.railway-catenary .catenary-mast', 'direk', 'left bottom', 'auto 100%', ek=' width: 36px !important; background-color: transparent !important;', gizle=('*',))
css.append(',\n'.join(K + '.railway-catenary .catenary-mast' + p for p in ('::before', '::after')) + ' { display: none !important; }')
# Tren
w, h = boyut['tren-gunduz']
kural('.rail-train', 'tren', 'left bottom', 'auto 100%', ek=f' width: {w * 2}px !important; height: {h * 2}px !important;', gizle=('svg',))
css.append(K + '.pond-train-reflection-follower { display: none !important; }')

# Park: çimen ve patika şeritleri, çalılar
kural('.bridge-landscape .grass-bank', 'serit-cimen', 'left bottom', 'auto 48px', 'repeat-x', gizle=())
kural('.bridge-landscape .panoramic-trail-ribbon', 'serit-patika', 'left center', 'auto 24px', 'repeat-x', gizle=())
kural('.bridge-landscape .bushes-cluster', 'agac-cali', 'left bottom', 'auto 100%', 'repeat-x', gizle=('*',))
css.append(',\n'.join(K + '.bridge-landscape ' + s for s in ('.roadside-flora', '.bank-flora-cluster', '.stepping-stones', '.scattered-acorns')) + ' { display: none !important; }')
# Eşyalar
kural('.meadow-street-lamp', 'lamba', 'center bottom', 'auto 100%', gizle=('svg',))
kural('.park-trash-bin', 'cop', 'center bottom', 'auto 100%', gizle=('svg',))
css.append(K + '.park-bench-spot {\n  background: url("img/sahne/lamba-gunduz.png") right bottom / auto 100%% no-repeat, url("img/sahne/bank-gunduz.png") 30%% bottom / %s no-repeat !important;\n  image-rendering: pixelated;\n}' % px('bank'))
for faz, s in (('phase-dusk', 'aksam'), ('phase-dawn', 'aksam'), ('phase-night', 'gece')):
    css.append(f'html:root.{faz} body .scene .park-bench-spot {{ background-image: url("img/sahne/lamba-{s}.png"), url("img/sahne/bank-{s}.png") !important; }}')
css.append(K + '.park-bench-spot > svg { display: none !important; }')
# Gölet: görsel ::before ile kutunun altına oturur; eski su, yansıma, nilüfer, saz ve fıskiye gizli
gw, gh = boyut['golet-gunduz']
css.append(K + '.water-pond { background: none !important; border: 0 !important; box-shadow: none !important; border-radius: 0 !important; overflow: visible !important; }')
css.append(K + '.water-pond::before {\n  content: "" !important; display: block !important; position: absolute !important; left: 50% !important; bottom: -6px !important; top: auto !important;\n'
           f'  width: {gw * 2}px !important; height: {gh * 2}px !important; transform: translateX(-50%) !important; z-index: 0 !important; pointer-events: none;\n'
           '  background: url("img/sahne/golet-gunduz.png") center bottom / 100% 100% no-repeat !important; image-rendering: pixelated; border: 0 !important; box-shadow: none !important; border-radius: 0 !important; opacity: 1 !important; animation: none !important;\n}')
for faz, s in (('phase-dusk', 'aksam'), ('phase-dawn', 'aksam'), ('phase-night', 'gece')):
    css.append(f'html:root.{faz} body .scene .water-pond::before {{ background-image: url("img/sahne/golet-{s}.png") !important; }}')
css.append(K + '.water-pond::after { display: none !important; }')
css.append(',\n'.join(K + '.water-pond > ' + s for s in ('.pond-reflection', '.pond-caustics-layer', '.pond-reflections-container', '.pond-water-lilies', '.water-reeds', '.pond-fountain')) + ' { display: none !important; }')
css.append(K + '.water-pond > .pond-underwater, ' + K + '.water-pond > .pond-swimmer, ' + K + '.water-pond > .water-ripples { z-index: 2 !important; margin-top: -16px; }')
kural('.water-pond .koi-swimmer', 'balik', 'center', 'contain', gizle=('svg',))
kural('.water-pond .pond-swimmer.swan-1, .water-pond .pond-swimmer.swan-2, .water-pond .pond-swimmer.goose-1', 'ordek-beyaz', 'center bottom', 'contain', gizle=('svg',))
kural('.water-pond .pond-swimmer.duck-1, .water-pond .pond-swimmer.duckling, .water-pond .pond-swimmer.duck-2', 'ordek', 'center bottom', 'contain', ek=' min-height: 12px;', gizle=('svg',))
# Söğüt ve sincap, kelebekler
kural('.squirrel-habitat .squirrel-tree', 'soget', 'center bottom', 'contain', gizle=('svg',))
kural('.grass-squirrel', 'sincap-kos', 'center bottom', 'contain', gizle=('svg',))
kural('.meadow-butterflies .butterfly', 'kelebek', 'center', 'contain', gizle=('svg',))

css.append('html:root body .scene .scene-bottom { border-top: 0 !important; background: transparent !important; }')
css.append('html:root body .scene .scene-bottom::before, html:root body .scene .tree-row::before { display: none !important; }')

# Yol bariyerleri
kural('.highway-guardrail:not(.lower-guardrail)', 'serit-bariyer', 'left bottom', 'auto 100%', 'repeat-x', ek=' background-color: transparent !important;', gizle=('*',))
kural('.highway-guardrail.lower-guardrail', 'serit-bariyer', 'left bottom', 'auto 100%', 'repeat-x', ek=' background-color: transparent !important;', gizle=('*',))

# Araçlar: gövde SVG'si ve tekerlekler gizli; farlar, ışık havuzu ve stop lambası kalır
arac = ['arac-taksi', 'arac-spor', 'arac-hatchback', 'arac-van', 'arac-stw']
for i, a in enumerate(arac):
    kural(f'.veh.px:not(.bus):nth-of-type({len(arac)}n+{i + 1})', a, 'center bottom', 'contain', ek=' background-color: transparent !important;', gizle=('svg.car-body', '.c-wheel'))
kural('.veh.px.bus', 'arac-otobus', 'center bottom', 'contain', ek=' background-color: transparent !important;', gizle=('svg.car-body', '.c-wheel'))

# Gökyüzü: güneş, ay, bulutlar, uçak
kural('.sky .sun', 'gunes', 'center', 'contain', ek=' filter: none !important;', gizle=())
kural('.sky .moon', 'ay', 'center', 'contain', ek=' filter: none !important;', gizle=())
css.append(',\n'.join(K + '.sky .sun' + p for p in ('::before', '::after')) + ',\n' + ',\n'.join(K + '.sky .moon' + p for p in ('::before', '::after')) + ' { display: none !important; }')
for n, b in (('one', 'bulut1'), ('two', 'bulut2'), ('three', 'bulut3'), ('four', 'bulut1'), ('five', 'bulut2'), ('six', 'bulut3')):
    bw, bh = boyut[b + '-gunduz']
    kural(f'.sky .cloud.cloud-{n}', b, 'center', 'contain', ek=f' width: {bw * 2}px !important; height: {bh * 2}px !important; background-color: transparent !important;', gizle=())
    css.append(K + f'.sky .cloud.cloud-{n}::before, ' + K + f'.sky .cloud.cloud-{n}::after {{ display: none !important; }}')
kural('.plane .pf', 'ucak', 'right center', 'contain', gizle=('svg',))

open(os.path.join(SITE, 'sahne-piksel.css'), 'w', encoding='utf-8', newline='\n').write('\n'.join(css) + '\n')
print(len(css), 'kural;', len(boyut), 'görsel')
