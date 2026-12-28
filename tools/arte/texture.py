"""Sedici materiali PBR ripetibili, generati con semi fissi. Uso: python3 tools/arte/texture.py
Per ogni materiale: colore relativo (moltiplica la tinta del pezzo), normale XY + ruvidità, maschera (cavità, altezza, metallicità)."""
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
from pathlib import Path
N = 512; OUT = Path(__file__).resolve().parents[2] / 'art/texture'
Y, X = np.mgrid[0:N, 0:N] / N
def perlin(f, seed, fy=None):
    """Rumore di gradiente periodico: fx per fy celle."""
    fy = fy or f; r = np.random.default_rng(seed); a = r.uniform(0, 2 * np.pi, (fy, f)); gx, gy = np.cos(a), np.sin(a)
    x, y = X * f, Y * fy; i, j = x.astype(int), y.astype(int); u, v = x - i, y - j; s = lambda t: t * t * t * (t * (t * 6 - 15) + 10)
    d = lambda di, dj: gx[(j + dj) % fy, (i + di) % f] * (u - di) + gy[(j + dj) % fy, (i + di) % f] * (v - dj)
    su, sv = s(u), s(v); return ((d(0, 0) * (1 - su) + d(1, 0) * su) * (1 - sv) + (d(0, 1) * (1 - su) + d(1, 1) * su) * sv) * 1.5
def fbm(f, seed, o=5, g=.5, fy=None):
    fy = fy or f; t = 0; a = 1; n = 0
    for k in range(o):
        if max(f, fy) * 2 ** k > N // 3: break
        t = t + a * perlin(f * 2 ** k, seed + k * 13, fy * 2 ** k); n += a; a *= g
    return t / n
def nz(a): lo, hi = np.percentile(a, [1, 99]); return np.clip((a - lo) / (hi - lo), 0, 1)
def warp(img, dx, dy): return map_coordinates(img, [(Y + dy) * N, (X + dx) * N], order=1, mode='grid-wrap')
def voronoi(n, seed, dx=0, dy=0, jitter=1., grid=None):
    """Distanza dalla cella, dal bordo e identificativo, periodici."""
    r = np.random.default_rng(seed)
    if grid: gx, gy = grid; P = np.array([[(i + .5 + (j % 2) * .5 + (r.random() - .5) * jitter) / gx, (j + .5 + (r.random() - .5) * jitter) / gy] for j in range(gy) for i in range(gx)]) % 1
    else: P = r.random((n, 2))
    T = np.concatenate([P + [a, b] for a in (-1, 0, 1) for b in (-1, 0, 1)]); q = np.stack([(X + dx) % 1, (Y + dy) % 1], -1).reshape(-1, 2)
    d, i = cKDTree(T).query(q, k=2); m = (T[i[:, 0]] + T[i[:, 1]]) / 2; v = T[i[:, 1]] - T[i[:, 0]]; e = np.abs(((q - m) * v).sum(1)) / np.linalg.norm(v, axis=1)
    return d[:, 0].reshape(N, N), e.reshape(N, N), (i[:, 0] % len(P)).reshape(N, N), len(P)
blur = lambda a, s: gaussian_filter(a, s, mode='wrap')
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def cracks(n, seed, w=.006, amt=.05):
    _, e, _, _ = voronoi(n, seed, fbm(4, seed + 1) * amt, fbm(4, seed + 2) * amt); keep = ss(.35, .6, nz(fbm(3, seed + 5, 3))); return (1 - ss(0, w, e)) * keep
def rnd_cell(idx, n, seed): return np.random.default_rng(seed).random(n)[idx]
M = {}
def mat(name, h, tint, rough, strength, metal=0., ao=1.):
    """h 0..1; tint HxWx3 moltiplicativo (media 1)."""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength * N / 512 * 8; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength * N / 512 * 8; l = np.sqrt(gx ** 2 + gy ** 2 + 1)
    cav = np.clip(1 - (blur(h, 6) - h) * 2.6 * ao - (blur(h, 20) - h) * .9 * ao, .25, 1); t = np.broadcast_to(tint if np.ndim(tint) == 3 else np.repeat(np.asarray(tint)[..., None], 3, 2), (N, N, 3)); t = t * (.55 + .45 * cav[..., None]); t = t / t.mean()
    M[name] = (np.clip(t * .5, 0, 1), np.stack([-gx / l * .5 + .5, -gy / l * .5 + .5, np.clip(np.broadcast_to(rough, (N, N)), .04, 1)], -1), np.stack([cav, h, np.broadcast_to(metal, (N, N))], -1))
rgb = lambda *c: np.array(c)[None, None, :]
mix = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
one = np.ones((N, N, 3))

# 0 pietra tagliata: scalpellature, pori, crepe, macchie
big, mid, fin = nz(fbm(3, 1)), nz(fbm(10, 2)), nz(fbm(48, 3, 3)); chis = nz(perlin(26, 7, 7) + .5 * fbm(20, 8)); pori = ss(.72, .86, nz(fbm(36, 9, 2))); cr = cracks(9, 11)
h = np.clip(.55 + (mid - .5) * .25 + (chis - .5) * .22 + (fin - .5) * .12 - pori * .22 - cr * .5, 0, 1)
t = mix(one * (.82 + .36 * mid[..., None]), one * rgb(1.12, 1.03, .88), ss(.5, .85, big) * .6); t = mix(t, one * rgb(.7, .76, .72), ss(.62, .9, nz(fbm(5, 15))) * .55) * (1 - .45 * cr[..., None]); mat('pietra', h, t, .86 + .1 * fin - .12 * chis, .55)
# 1 roccia: strati deformati e fratture
w = fbm(3, 21) * .16; st = nz(warp(perlin(3, 22, 14) + .5 * perlin(4, 23, 30), w, fbm(4, 24) * .1)); f2 = nz(fbm(6, 25, 6)); cr = np.maximum(cracks(7, 27, .01, .1), cracks(22, 28, .005, .08) * .6); rid = 1 - np.abs(fbm(5, 29, 5)) * 2.4
h = np.clip(st * .38 + f2 * .34 + np.clip(rid, 0, 1) * .28 - cr * .3, 0, 1); t = mix(one * (.72 + .5 * h[..., None]), one * rgb(1.14, 1.02, .86), ss(.55, .9, st) * .5); t = mix(t, one * rgb(.78, .86, .74), ss(.6, .85, nz(fbm(4, 31))) * .5) * (1 - .2 * cr[..., None]); mat('roccia', h, t, .9 - .1 * f2, .95)
# 2 legno: fibra lungo Y, nodi, fessure
kn = np.random.default_rng(41).random((5, 2)); dx = np.zeros((N, N)); knot = np.zeros((N, N))
for a, b in kn: ax = (X - a + .5) % 1 - .5; ay = (Y - b + .5) % 1 - .5; g = np.exp(-(ax ** 2 / .0016 + ay ** 2 / .012)); dx += g * ax * 1.6; knot += np.exp(-(ax ** 2 / .0004 + ay ** 2 / .0011))
fib = nz(warp(fbm(34, 42, 3, .6, 2), dx + fbm(3, 44, 2) * .015, 0)); ring = nz(np.sin((X + dx + fbm(2, 45, 3, .5, 1) * .09) * 2 * np.pi * 9) + fib * .7); crk = ss(.84, .97, nz(warp(fbm(22, 46, 2, .5, 1), dx, 0)))
h = np.clip(.5 + (fib - .5) * .5 + (ring - .5) * .22 - crk * .6 - knot * .2, 0, 1); t = mix(one * rgb(1.12, 1.0, .86) * (.78 + .44 * fib[..., None]), one * rgb(.8, .72, .66), (1 - ring) * .5); t = t * (1 - .5 * crk[..., None]) * (1 - .45 * np.clip(knot, 0, 1)[..., None]); t = mix(t, one * rgb(.9, .95, 1.), ss(.55, .85, nz(fbm(3, 47))) * .35); mat('legno', h, t, .8 + .12 * (1 - fib), .7)
# 3 metallo: martellatura, graffi, ruggine
_, e, ix, n = voronoi(0, 51, fbm(6, 52) * .02, fbm(6, 53) * .02, 1.1, (13, 13)); ham = blur(ss(0, .035, e), 2); r = np.random.default_rng(54); scr = np.zeros((N, N))
for _ in range(90):
    a = r.uniform(0, np.pi); L = r.uniform(20, 110); x0, y0 = r.uniform(0, N, 2); k = np.linspace(0, L, int(L * 2)); scr[(y0 + np.sin(a) * k).astype(int) % N, (x0 + np.cos(a) * k + 2 * np.sin(k / L * 3)).astype(int) % N] = r.uniform(.3, 1)
scr = blur(scr, .6); rug = ss(.62, .84, nz(fbm(5, 55, 6))) ; gran = nz(fbm(60, 56, 2))
h = np.clip(.6 + ham * .2 - scr * .35 + rug * (gran - .4) * .35, 0, 1); t = mix(one * (.86 + .2 * rnd_cell(ix, n, 57)[..., None] + .35 * scr[..., None]), one * rgb(.72, .5, .36), rug * .42); mat('metallo', h, t, .3 + .1 * nz(fbm(7, 58)) + rug * .48 + scr * .1, .3, 1 - rug * .5)
# 4 tessuto: trama e pieghe leggere
a, b = X * 64, Y * 64; wx = np.abs(np.sin(a * np.pi)); wy = np.abs(np.sin(b * np.pi)); chk = ((a.astype(int) + b.astype(int)) % 2) > 0; we = np.where(chk, wx ** .6 * (.6 + .4 * wy), wy ** .6 * (.6 + .4 * wx)); fold = nz(fbm(3, 61, 3, .5, 2)); fz = nz(fbm(40, 62, 3))
h = np.clip(we * .42 + fold * .42 + fz * .16, 0, 1); t = one * (.78 + .22 * we + .22 * fold + .1 * fz)[..., None]; t = mix(t, one * rgb(.8, .78, .74), ss(.6, .9, nz(fbm(5, 64))) * .45); mat('tessuto', h, t, .95 - .08 * we, .42)
# 5 cuoio
_, e, ix, n = voronoi(1500, 71); gr = blur(ss(0, .009, e), .8); cr = cracks(16, 73, .005, .1); h = np.clip(.4 + gr * .4 + (nz(fbm(5, 74)) - .5) * .2 - cr * .3, 0, 1); t = mix(one * (.82 + .25 * nz(fbm(4, 75)) + .12 * gr)[..., None], one * rgb(1.2, 1.05, .85), ss(.6, .9, nz(fbm(7, 76))) * .45); mat('cuoio', h, t, .62 + .2 * (1 - gr) + .1 * nz(fbm(8, 77)), .35)
# 6 intonaco: scrostature e colature
sc = ss(.63, .69, nz(fbm(4, 81, 6))); g = nz(fbm(30, 82, 4)); cr = cracks(8, 83, .004, .1); h = np.clip(.7 + (g - .5) * .18 - sc * (.4 - .2 * nz(fbm(24, 84))) - cr * .3, 0, 1); col = nz(fbm(14, 85, 3, .5, 2)); t = mix(one * (.92 + .14 * g)[..., None], one * rgb(.72, .64, .55), sc * .8); t = mix(t, one * rgb(.76, .75, .68), ss(.55, .95, col) * .5); mat('intonaco', h, t, .93 - .04 * g, .55)
# 7 tegole: file sfalsate di scaglie
gx, gy = 6, 8; row = np.floor(Y * gy); u = (X * gx + (row % 2) * .5) % 1; v = Y * gy % 1; cid = ((np.floor(X * gx + (row % 2) * .5) % gx) + row * gx).astype(int); bot = .82 - .24 * (np.abs(u - .5) * 2) ** 3; in_ = ss(.0, .05, u) * ss(.0, .05, 1 - u) * ss(0, .06, v) ; tone = rnd_cell(cid, gx * gy, 91); g = nz(fbm(24, 92, 4))
h = np.clip((.25 + .65 * v) * in_ + (g - .5) * .14 + (tone - .5) * .12, 0, 1); t = one * (.68 + .5 * tone + .16 * g)[..., None] * (.55 + .45 * in_)[..., None]; t = mix(t, one * rgb(.72, .86, .6), ss(.6, .85, nz(fbm(5, 94))) * .5); mat('tegole', h, t, .88, .9)
# 8 terra: zolle, sassolini
_, e, ix, n = voronoi(300, 101, fbm(8, 102) * .02, fbm(8, 103) * .02); d, _, _, _ = voronoi(170, 104); peb = np.sqrt(np.clip(1 - (d / .016) ** 2, 0, 1)); g = nz(fbm(8, 105, 6)); h = np.clip(g * .55 + ss(0, .014, e) * .12 + peb * .4, 0, 1); t = mix(one * rgb(1.06, 1., .92) * (.72 + .5 * g)[..., None], one * rgb(1.12, 1.12, 1.12), (peb > .15) * .55); t = mix(t, one * rgb(.72, .68, .66), ss(.6, .9, nz(fbm(4, 107))) * .5); mat('terra', h, t, .96 - .12 * peb, .75)
# 9 erba vista dall'alto: ciuffi di lame
r = np.random.default_rng(111); H = np.zeros((N, N)); T = np.zeros((N, N))
for k in range(5200):
    x0, y0 = r.uniform(0, N, 2); a = r.uniform(0, 2 * np.pi); L = r.uniform(9, 26); q = np.linspace(0, 1, int(L * 1.6)); xx = (x0 + np.cos(a) * q * L + np.cos(a + 1.5) * q * q * L * .3); yy = (y0 + np.sin(a) * q * L + np.sin(a + 1.5) * q * q * L * .3); z = .25 + k / 5200 * .5 + q * .22; c = r.uniform(.72, 1.25)
    for ox in (0, 1): ii, jj = yy.astype(int) % N, (xx + ox).astype(int) % N; m = z > H[ii, jj]; H[ii[m], jj[m]] = z[m]; T[ii[m], jj[m]] = (c * (.75 + .4 * q))[m]
H = blur(H, .7); T = blur(np.where(T > 0, T, .5), .5); hue = nz(fbm(5, 113)); t = one * T[..., None] * mix(one * rgb(.94, 1.06, .82), one * rgb(1.16, 1.02, .8), hue); mat('erba', nz(H), t, .93, .5)
# 10 lastricato: conci irregolari con malta
_, e, ix, n = voronoi(0, 121, fbm(5, 122) * .018, fbm(5, 123) * .018, .72, (6, 7)); in_ = ss(.004, .024, e); tone = rnd_cell(ix, n, 124); g = nz(fbm(16, 125, 5)); cr = cracks(10, 126, .004); h = np.clip(in_ * (.62 + .2 * tone + (g - .5) * .22) + (1 - in_) * (.3 + .14 * g) - cr * .2 * in_, 0, 1); t = one * (in_ * (.8 + .4 * tone + .16 * (g - .5)) + (1 - in_) * .74)[..., None]; t = mix(t, one * rgb(1.1, 1.02, .9), ss(.6, .9, rnd_cell(ix, n, 127)) * .5); t = mix(t, one * rgb(.62, .74, .52), (1 - in_) * ss(.45, .7, nz(fbm(4, 128))) * .8); mat('lastricato', h, t, .84 - .16 * in_ * tone, .6)
# 11 fogliame e muschio
d, e, ix, n = voronoi(1100, 131, fbm(12, 132) * .01, fbm(12, 133) * .01); leaf = np.clip(1 - d / .024, 0, 1); tone = rnd_cell(ix, n, 134); g = nz(fbm(7, 135, 4)); h = np.clip(leaf * .6 + g * .4, 0, 1); t = one * (.55 + .5 * leaf + .35 * tone)[..., None] * mix(one * rgb(.95, 1.05, .85), one * rgb(1.15, 1.03, .78), tone); mat('fogliame', h, t, .86, .7)
# 12 pelle
p = nz(fbm(70, 141, 2)); g = nz(fbm(4, 142)); h = np.clip(.5 + (p - .5) * .3, 0, 1); t = mix(one, one * rgb(1.1, .92, .86), ss(.45, .9, g) * .5) * (.96 + .06 * p)[..., None]; mat('pelle', h, t, .58 + .1 * p, .1, 0, .3)
# 13 corteccia
w = fbm(4, 151) * .05; pl = nz(warp(1 - np.abs(fbm(11, 152, 4, .5, 3)) * 2.2, w, 0)); g = nz(fbm(30, 153, 3)); h = np.clip(pl ** 1.6 * .8 + g * .2, 0, 1); t = one * (.55 + .7 * h)[..., None]; t = mix(t, one * rgb(.75, .95, .62), ss(.6, .85, nz(fbm(4, 155))) * .5); mat('corteccia', h, t, .95, 1.1)
# 14 liscio: carta, cera, osso
g = nz(fbm(20, 161, 4)); s = nz(fbm(4, 162)); h = np.clip(.5 + (g - .5) * .25, 0, 1); t = mix(one * (.95 + .08 * g)[..., None], one * rgb(.9, .82, .68), ss(.6, 1, s) * .4); mat('liscio', h, t, .78, .12, 0, .4)
# 15 ghiaia del sentiero
h = np.zeros((N, N)); tone = np.ones((N, N)) * .7
for n0, rr, sd in ((120, .03, 171), (420, .018, 172), (1200, .011, 173)):
    d, _, ix, n = voronoi(n0, sd); rad = rr * (.55 + .6 * rnd_cell(ix, n, sd + 9)); s = np.sqrt(np.clip(1 - (d / rad) ** 2, 0, 1)) * rr / .03; k = s > h; h = np.where(k, s, h); tone = np.where(k, .75 + .5 * rnd_cell(ix, n, sd + 5), tone)
g = nz(fbm(7, 175, 5)); h2 = np.clip(h * .75 + g * .3, 0, 1); t = one * (tone * (.75 + .3 * g))[..., None]; t = mix(t, one * rgb(1.05, .98, .86), (h < .1) * .8); mat('ghiaia', h2, t, .93, .8)

# 16 muratura: corsi di conci squadrati, spigoli sbrecciati
gx, gy = 5, 9; dx_, dy_ = fbm(9, 181) * .006, fbm(9, 182) * .006; YY = (Y + dy_) % 1; row = np.floor(YY * gy); off = np.random.default_rng(183).random(gy)[row.astype(int) % gy]; XX = ((X + dx_) + off) % 1; ed = np.sort(np.random.default_rng(184).uniform(-.05, .05, (gy, gx)), 0); ci = np.floor(XX * gx); u = XX * gx - ci; v = YY * gy - row; cid = (ci % gx + row * gx).astype(int) % (gx * gy); tone = rnd_cell(cid, gx * gy, 185); d = np.minimum(np.minimum(u, 1 - u) / gx, np.minimum(v, 1 - v) / gy); g = nz(fbm(16, 186, 5)); in_ = ss(.004, .017, d + (g - .5) * .010); cr = cracks(10, 187, .004)
h = np.clip(in_ * (.6 + .26 * tone + (g - .5) * .26) + (1 - in_) * .12 * g - cr * .22 * in_, 0, 1); t = one * (in_ * (.74 + .46 * tone + .22 * (g - .5)) + (1 - in_) * .42)[..., None]; t = mix(t, one * rgb(1.13, 1.02, .86), ss(.62, .9, rnd_cell(cid, gx * gy, 188)) * .5); t = mix(t, one * rgb(.6, .72, .5), ss(.55, .8, nz(fbm(4, 189))) * (.35 + .5 * (1 - in_))); mat('muratura', h, t, .88 - .1 * in_ * tone, .95)
# 17 assi: tavole con fessure, venature e chiodi
n = 7; ci = np.floor(X * n); u = X * n - ci; sh = np.random.default_rng(191).random(n)[ci.astype(int)]; v = (Y * 2 + sh * 2) % 1; cid = (ci * 2 + np.floor((Y * 2 + sh * 2) % 2)).astype(int); tone = rnd_cell(cid, n * 2, 192); fib = nz(np.stack([np.roll(warp(fbm(40, 193, 3, .6, 3), fbm(4, 194, 2) * .012, 0), int(k * 97), 0) for k in range(n)])[ci.astype(int), np.arange(N)[:, None], np.arange(N)[None]]); gap = ss(.02, .07, u) * ss(.02, .07, 1 - u) * ss(.004, .014, v) * ss(.004, .014, 1 - v); na = np.maximum(*[np.exp(-(((u - a) / n) ** 2 + ((np.minimum(v, 1 - v) - .035) / 2) ** 2) / 3e-5) for a in (.25, .75)])
h = np.clip(gap * (.55 + .2 * tone + (fib - .5) * .35) - na * .2, 0, 1); t = one * rgb(1.1, 1., .87) * ((.35 + .65 * gap) * (.68 + .4 * tone + .3 * (fib - .5)))[..., None] * (1 - .5 * na)[..., None]; t = mix(t, one * rgb(.6, .56, .52), ss(.6, .9, nz(fbm(4, 195))) * .45); mat('assi', h, t, .74 + .14 * fib, .75)

names = list(M); OUT.mkdir(parents=True, exist_ok=True)
for k, nm in enumerate(('colore', 'normale', 'maschera')):
    im = Image.fromarray((np.concatenate([M[n][k] for n in names]) * 255 + .5).astype('uint8')); im.save(OUT / f'{nm}.webp', quality=88 if k == 0 else 90, method=6); print(nm, (OUT / f'{nm}.webp').stat().st_size // 1024, 'KB')
(OUT / 'ordine.txt').write_text('\n'.join(f'{i} {n}' for i, n in enumerate(names)))
if '--foglio' in sys.argv: # anteprima illuminata
    S = []
    for n in names: c, q, m = M[n]; nx, ny = q[..., 0] * 2 - 1, q[..., 1] * 2 - 1; z = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0, 1)); l = np.clip(-nx * .5 - ny * .5 + z * .7, 0, 1); S.append(np.clip(c * 1.5 * (l * m[..., 0])[..., None], 0, 1))
    a = np.concatenate([np.concatenate(S[i:i + 4], 1) for i in range(0, 16, 4)]); a = np.concatenate([a, np.concatenate(S[16:18] + S[16:18], 1)]); Image.fromarray((a * 255).astype('uint8')).resize((1000, 1250)).save(sys.argv[-1])
