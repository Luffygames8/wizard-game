"""
Where does pixel-density inconsistency come from? For each representative source crop, estimate the EFFECTIVE pixel size (source pixels per intended
art pixel) from the luminance power spectrum (the frequency below which 97% of the detail energy lies), then multiply by the manifest scale to get the
size one source pixel-block ends up covering on screen. Run: python3 tools/assets/analysis/density.py  (writes art/manifests/density.json)
"""
import json, numpy as np
from PIL import Image
assets = {a['id']: a for a in json.load(open('art/manifests/assets.json'))}
def crop(a):
    im = Image.open(f"art/source/{a['sheet']}.png").convert('RGBA').crop(tuple(a['rect']))
    al = np.array(im)[:, :, 3] > 128
    if a['kind'] != 'tile':
        ys, xs = np.where(al); im = im.crop((xs.min(), ys.min(), xs.max()+1, ys.max()+1)); al = np.array(im)[:, :, 3] > 128
    else: al[:] = True
    return np.array(im.convert('L')).astype(float), al
def eff_pixel(g, al, q=0.97):
    # fill transparent area with the local mean so the mask edge adds no spectrum, window, FFT
    g = g.copy(); g[~al] = g[al].mean(); g -= g.mean()
    n = 128; H, W = g.shape; s = max(H, W)
    P = np.zeros((s, s)); P[:H, :W] = g * np.outer(np.hanning(H), np.hanning(W))
    F = np.abs(np.fft.fftshift(np.fft.fft2(P))) ** 2
    yy, xx = np.indices(F.shape); r = np.hypot(yy - s/2, xx - s/2) / s   # cycles per source pixel, 0..0.7
    bins = np.linspace(0, 0.5, 100); e = np.array([F[(r >= bins[i]) & (r < bins[i+1])].sum() for i in range(99)])
    c = np.cumsum(e) / e.sum(); fc = bins[1:][np.searchsorted(c, q)]
    return 1 / (2 * max(fc, 1e-3))     # Nyquist: one art pixel per two samples
out = {}
for id in ['grass_plain', 'dirt', 'cobble', 'water', 'inn', 'cottage', 'mill', 'tree_oak', 'tree_birch', 'bush_large', 'bench', 'well', 'fence_a', 'barrel', 'signpost', 'stall', 'hero_s_idle', 'hero_w_idle']:
    a = assets[id]; g, al = crop(a); ep = eff_pixel(g, al)
    out[id] = dict(sheet=a['sheet'], scale=a['scale'], effective_source_px=round(ep, 2), rendered_px_per_source_block=round(ep * a['scale'], 2), rendered_size=[round(g.shape[1]*a['scale']), round(g.shape[0]*a['scale'])])
    print(f"{id:14s} {a['sheet'][:12]:12s} source px/art px {ep:5.2f}  scale {a['scale']:.3f}  => one art pixel covers {ep*a['scale']:.2f} screen px")
json.dump(out, open('art/manifests/density.json', 'w'), indent=1)

# ---- second diagnostic: outline weight. The dark outline is the most visible carrier of "pixel size". Measure its thickness in source px and as rendered.
from scipy import ndimage as ndi
print('\noutline weight (dark rim thickness):')
def outline(a):
    im = Image.open(f"art/source/{a['sheet']}.png").convert('RGBA').crop(tuple(a['rect'])); arr = np.array(im); al = arr[:, :, 3] > 200
    ys, xs = np.where(al); arr = arr[ys.min():ys.max()+1, xs.min():xs.max()+1]; al = arr[:, :, 3] > 200
    lum = 0.3*arr[:, :, 0] + 0.59*arr[:, :, 1] + 0.11*arr[:, :, 2]; d = ndi.distance_transform_edt(al)
    t = 0
    for k in range(1, 14):
        band = (d > k-1) & (d <= k)
        if band.sum() and (lum[band] < 80).mean() > 0.5: t = k
        else: break
    return t
ow = {}
for id in ['inn', 'cottage', 'mill', 'tree_oak', 'tree_birch', 'bush_large', 'bench', 'well', 'barrel', 'signpost', 'stall', 'hero_s_idle', 'hero_w_idle']:
    a = assets[id]; t = outline(a); ow[id] = dict(source_px=t, rendered_px=round(t * a['scale'], 2)); print(f"{id:14s} outline {t:2d} source px  x scale {a['scale']:.3f} = {t*a['scale']:.2f} art px")
out['_outline'] = ow
json.dump(out, open('art/manifests/density.json', 'w'), indent=1)
