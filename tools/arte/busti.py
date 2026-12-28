"""Finitura pittorica dei ritratti: contrasto, grana di tela, bordo bruciato. Uso interno di tools/busti.mjs."""
import sys, os, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]; W, H = 400, 500
rng = np.random.default_rng(3); y, x = np.mgrid[0:H, 0:W]; r = np.hypot((x / W - .5) * 1.25, (y / H - .42) * 1.05)
vig = np.clip(1.12 - np.clip(r - .22, 0, 1) * 1.45, .12, 1.1)[..., None]
g = np.asarray(Image.fromarray((rng.random((H, W)) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(.7)), float) / 255 - .5
weave = (np.sin(x * 2.1) * np.sin(y * 2.1)) * .012
for f in sorted(os.listdir(src)):
    im = Image.open(os.path.join(src, f)).convert('RGB').resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 70, 2)); a = np.asarray(im, float) / 255
    # pennellate larghe nelle ombre, dettaglio nelle luci
    soft = np.asarray(im.filter(ImageFilter.MedianFilter(5)), float) / 255; l = a.mean(-1, keepdims=True); m = np.clip((l - .12) / .3, 0, 1); a = soft * (1 - m) + a * m
    a = a * vig; l = a.mean(-1, keepdims=True); a = l + (a - l) * .9; a = a + (np.array([.05, .035, .01]) * l) + (g * .07 + weave)[..., None] * (.4 + l)
    Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).save(os.path.join(out, 'busto-' + f[:-4] + '.webp'), quality=82, method=6)
print(len(os.listdir(src)), 'ritratti')
