"""Scultura con superfici implicite: primitive, unioni morbide, estrazione della superficie. Coordinate del gioco: Y in alto, Z davanti."""
import numpy as np
from skimage.measure import marching_cubes
A = lambda *v: np.array(v, float)
ln = lambda v: np.sqrt((v * v).sum(-1))
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
smax = lambda a, b, k: -smin(-a, -b, k)
def U(k, *s):
    r = s[0]
    for q in s[1:]: r = smin(r, q, k)
    return r
sub = lambda a, b, k=.004: smax(a, -b, k)
def ell(p, c, r):
    q = (p - A(*c)); r = A(*r); k0 = ln(q / r); k1 = ln(q / (r * r)); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
sph = lambda p, c, r: ln(p - A(*c)) - r
def cap(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb; a, b = A(*a), A(*b); d = b - a; h = np.clip(((p - a) @ d) / (d @ d + 1e-12), 0, 1); return ln(p - a - h[..., None] * d) - (ra + (rb - ra) * h)
def chain(p, pts, r, k=.004):
    """Catena di capsule rastremate: ciocche, dita, radici. Salta i punti lontani."""
    pts = np.asarray(pts, float); r = np.asarray(r, float); lo, hi = pts.min(0) - r.max() - .03, pts.max(0) + r.max() + .03; m = np.all((p > lo) & (p < hi), -1); out = np.full(p.shape[:-1], .03)
    if m.any():
        q = p[m]; d = np.full(len(q), 9.)
        for i in range(len(pts) - 1): d = smin(d, cap(q, pts[i], pts[i + 1], r[i], r[i + 1]), k)
        out[m] = d
    return out
def box(p, c, h, r=.005):
    q = np.abs(p - A(*c)) - (A(*h) - r); return ln(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def tor(p, c, R, r, ax=1):
    q = p - A(*c); o = [i for i in range(3) if i != ax]; return np.sqrt((np.sqrt(q[..., o[0]] ** 2 + q[..., o[1]] ** 2) - R) ** 2 + q[..., ax] ** 2) - r
def rot(p, c, ax, ang):
    """Ruota lo spazio attorno a c (l'oggetto ruota di -ang)."""
    c = A(*c); q = p - c; s, k = np.sin(ang), np.cos(ang); i, j = [(1, 2), (2, 0), (0, 1)][ax]; o = q.copy(); o[..., i] = k * q[..., i] + s * q[..., j]; o[..., j] = -s * q[..., i] + k * q[..., j]; return o + c
mir = lambda p: np.concatenate([np.abs(p[..., :1]), p[..., 1:]], -1)
def noise3(p, f, seed=0):
    """Rumore di valore liscio."""
    q = p * f + seed * 17.3; i = np.floor(q).astype(np.int64); t = q - i; t = t * t * (3 - 2 * t)
    def h(d): n = (i[..., 0] + d[0]) * 374761393 + (i[..., 1] + d[1]) * 668265263 + (i[..., 2] + d[2]) * 1274126177 + seed * 9973; n = (n ^ (n >> 13)) * 1103515245 & 0x7fffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.
    r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + h((a, b, c)) * (t[..., 0] if a else 1 - t[..., 0]) * (t[..., 1] if b else 1 - t[..., 1]) * (t[..., 2] if c else 1 - t[..., 2])
    return r * 2 - 1
def mesh(f, lo, hi, cell):
    lo, hi = A(*lo), A(*hi); n = np.ceil((hi - lo) / cell).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * cell for i in range(3)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1); V = f(P.reshape(-1, 3)).reshape(n)
    v, t, _, _ = marching_cubes(V, 0., spacing=(cell,) * 3); return v + lo, t[:, ::-1]
def grad(f, v, e=.0015):
    g = np.stack([f(v + np.eye(3)[i] * e) - f(v - np.eye(3)[i] * e) for i in range(3)], -1); return g / np.maximum(ln(g), 1e-9)[..., None]
def ao(f, v, n, ds=(.012, .03, .06)):
    o = 0
    for i, d in enumerate(ds): o = o + np.clip(d - f(v + n * d), 0, d) / d * [.45, .35, .3][i]
    return np.clip(1 - o, .3, 1)
