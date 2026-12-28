"""Superfici dell'interfaccia, generate: pergamena e cuoio ripetibili. python3 tools/arte/ui.py"""
import os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
out = os.path.join(os.path.dirname(__file__), '../../src/ui/img'); rng = np.random.default_rng(11)
def noise(n, s): a = G(rng.standard_normal((n, n)), s, mode='wrap'); return a / a.std()
def save(a, name, q): Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).save(os.path.join(out, name), quality=q, method=6)
n = 512
# pergamena: macchie larghe, fibre, pori, qualche venatura
big, mid, fine = noise(n, 60), noise(n, 14), noise(n, .8); fib = G(rng.standard_normal((n, n)), (.5, 9), mode='wrap'); fib /= fib.std()
v = np.abs(noise(n, 26)); vein = np.exp(-(v / .035) ** 2)
h = .013 * big + .007 * mid + .007 * fine + .0025 * fib - .012 * vein; base = np.array([.835, .765, .62]); tint = np.array([.9, 1, 1.25])
p = base + h[..., None] * tint * 1.6; spots = np.clip(noise(n, 7) - 2.6, 0, 1); p -= (spots * .06)[..., None] * tint; save(p, 'pergamena.webp', 78)
# cuoio: grana cellulare con luce radente
n = 384; q = noise(n, 2.1) + .5 * noise(n, 1.1); cell = -np.abs(q); hh = G(cell, .7, mode='wrap') + .5 * noise(n, 30); gx = np.roll(hh, -1, 1) - np.roll(hh, 1, 1); gy = np.roll(hh, -1, 0) - np.roll(hh, 1, 0)
l = .105 + .02 * np.clip(-gx - gy, -2, 2) + .009 * noise(n, 40); scr = np.clip(noise(n, 1.0) - 3, 0, 1) * .05
c = (l + scr)[..., None] * np.array([1.12, 1.0, .9]); save(c, 'cuoio.webp', 72)
