"""Catalogo dell'ambiente: rocce, vegetazione, muratura, edifici, arredi. Uso: python3 tools/arte/ambiente.py"""
import sys, numpy as np, bpy
from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent)); from sdf import *; from pack import pack
ROOT = Path(__file__).resolve().parents[2]; rng = np.random.default_rng; tau = 2 * np.pi
LAY = {n: i for i, n in enumerate('pietra roccia legno metallo tessuto cuoio intonaco tegole terra erba lastricato fogliame pelle corteccia liscio ghiaia'.split())}; LAY |= {'muratura': 16, 'assi': 17, 'luce': 31}
PARTS = {}
hexc = lambda h: (lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))(np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255)
def decimate(v, t, target):
    if len(t) <= target: return v, t
    m = bpy.data.meshes.new('d'); m.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new('d', m); bpy.context.collection.objects.link(o); q = o.modifiers.new('d', 'DECIMATE'); q.ratio = target / len(t); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); V = np.zeros(len(e.vertices) * 3); e.vertices.foreach_get('co', V); T = np.zeros(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('vertices', T); bpy.data.objects.remove(o); bpy.data.meshes.remove(m); return V.reshape(-1, 3), T.reshape(-1, 3)
def put(name, v, t, n, layer, col, k=None, sway=None):
    c = np.broadcast_to(hexc(col) if isinstance(col, str) else col, (len(v), 3)) * (1 if k is None else np.asarray(k)[:, None]); PARTS.setdefault(name, []).append((v, t, n, c, np.full(len(v), LAY[layer]), np.zeros(len(v)) if sway is None else sway))
def S(name, layer, col, f, lo, hi, tris, cell, wear=.25, occ=None, col2=None, sway=None, aod=1.):
    """Superficie scolpita: ombreggiatura delle cavità, spigoli consumati e muschio/umidità scritti nei vertici."""
    v, t = mesh(f, lo, hi, cell); v, t = decimate(v, t, tris); n = grad(f, v, max(.002, cell * .3)); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    if (fn * n[t].mean(1)).sum() < 0: t = t[:, ::-1]
    g = (lambda p: np.minimum(f(p), occ(p))) if occ else f; sc = cell * 1.; o = ao(g, v + n * sc * .3, n, (sc * 2 * aod, sc * 5 * aod, sc * 11 * aod)); cur = f(v - n * sc * 1.6) + sc * 1.6; edge = np.clip(cur / (sc * 1.2), 0, 1)
    k = o * (1 + wear * (edge - .1)) * (1 + .16 * noise3(v, .5 / sc / 8, 3)); c = np.broadcast_to(hexc(col), (len(v), 3))
    if col2: c = c * (1 - (m := (ss(.2, .8, n[:, 1]) * ss(-.25, .35, noise3(v, .35 / sc / 6, 9)))[:, None])) + hexc(col2) * m
    put(name, v, t, n, layer, c, k, sway(v) if sway else None)
ST, SD, SL, WO, WD, MO = '#7b7d78', '#5c5f5b', '#9a9b92', '#6b4d33', '#4a3423', '#5f6d47'
bump = lambda p, f, a, s=0: a * (noise3(p, f, s) + .5 * noise3(p, f * 2.1, s + 1) + .25 * noise3(p, f * 4.3, s + 2))

# --- rocce: strati, spacchi, spigoli netti ---
def rockf(seed, r):
    g = rng(seed); D = g.normal(size=(15, 3)); D /= ln(D)[:, None]; H = g.uniform(.62, 1.0, 15)
    def f(p): q = p / r; d = np.max([(q @ D[i]) - H[i] for i in range(15)], 0); d = smax(d, ln(q) - 1.06, .05); return (d * min(r) + bump(p / min(r), 2.6, .035, seed) * min(r) + .022 * min(r) * np.abs(np.sin(q[..., 1] * 13 + 2 * noise3(q, 2, seed)))) * .8
    return f
for i, r in enumerate(([1, .8, .9], [1.15, .62, .85], [.8, 1.1, .8], [1, .7, 1.05], [.9, .95, .7], [1.2, .5, 1.])):
    r = np.array(r); S(f'roccia{i}', 'roccia', '#ffffff', rockf(i + 3, r), -r * 1.15, r * 1.15, 520, .062)
for i in range(3): # pareti di roccia per dirupi e grotte: un metro, scabre, da affiancare
    r = np.array([.72, 1.5, .66]); S(f'rupe{i}', 'roccia', '#ffffff', rockf(i + 31, r), -r * 1.12, r * 1.12, 460, .085)
# --- conci di muratura ---
for i in range(6):
    g = rng(50 + i); h = (.245 + g.uniform(-.012, .0), .122, .2); S(f'concio{i}', 'pietra', '#ffffff', lambda p, i=i, h=h: box(p, (0, 0, 0), h, .022) + bump(p, 9, .0085, i) + .006 * noise3(p, 3, i + 9), (-.28, -.15, -.24), (.28, .15, .24), 130, .026, .35)
S('cimasa', 'pietra', '#ffffff', lambda p: box(p, (0, 0, 0), (.56, .07, .56), .03) + bump(p, 6, .009, 4), (-.6, -.12, -.6), (.6, .12, .6), 220, .045, .3, col2='#8f9c70')
# --- alberi ---
def join(ds, k): return __import__('functools').reduce(lambda x, y: np.where((x < .0295) & (y < .0295), smin(x, y, k), np.minimum(x, y)), ds)

def limb(P, R): return lambda p: chain(p, P, R, .05)
def tree_(name, seed, h, spread, bark='#7a6a58', bare=False, twist=.25, nb=7):
    g = rng(seed); T = [np.array([0, -.15, 0.])]; d = np.array([0, 1., 0]); 
    for i in range(6): d = d + g.normal(0, twist, 3) * [1, .2, 1]; d /= ln(d); T.append(T[-1] + d * h / 6)
    L = [(T, [.17, .135, .115, .1, .08, .055, .03])]; tips = []
    for i in range(nb):
        k = 2 + i % 4; a = i * 2.4 + g.uniform(-.4, .4); q = T[k]; s = spread * g.uniform(.75, 1.15) * (1.15 - .13 * k); up = g.uniform(.35, .7); P = [q, q + A(np.cos(a) * s * .45, up * s * .45, np.sin(a) * s * .45), q + A(np.cos(a + .25) * s * .85, up * s * .85 + .05, np.sin(a + .25) * s * .85), q + A(np.cos(a + .4) * s * 1.12, up * s * 1.0, np.sin(a + .4) * s * 1.12)]; L.append((P, [.07 - .006 * k, .05, .03, .012])); tips += [P[2], P[3], (P[1] + P[2]) / 2]
        for j in range(2 if not bare else 4): b = a + g.uniform(-1, 1); o = P[1 + j % 2]; e = o + A(np.cos(b) * s * .45, g.uniform(.1, .5) * s, np.sin(b) * s * .45); L.append(([o, (o + e) / 2 + g.normal(0, .04, 3), e], [.03, .02, .007])); tips.append(e)
    for i in range(5): a = i * 1.26 + g.uniform(-.2, .2); L.append(([A(np.cos(a) * .05, .16, np.sin(a) * .05), A(np.cos(a) * .2, .03, np.sin(a) * .2), A(np.cos(a + .3) * .42, -.07, np.sin(a + .3) * .42)], [.075, .055, .02]))
    tips.append(T[-1]); tips.append(T[-2]); M = lambda p: join([chain(p, P, R, .03) for P, R in L], .03) + .006 * np.sin(np.arctan2(p[..., 2], p[..., 0]) * 9 + p[..., 1] * 7) * ss(1.4, .1, p[..., 1])
    lo = np.min([np.min(P, 0) for P, _ in L], 0) - .15; hi = np.max([np.max(P, 0) for P, _ in L], 0) + .15; S(name, 'corteccia', bark, M, lo, hi, 1300 if not bare else 1700, .036, .1, sway=lambda v: ss(.6, h, v[:, 1]) * .25); return np.array(tips), h
def leaves(name, centers, cols, n, size, seed, flat=.0, r=.34, cen=None):
    """Foglie a rombo piegato, con normali verso l'esterno della chioma: luce morbida, sagoma frastagliata."""
    g = rng(seed); V, T, N, C, W = [], [], [], [], []; cen = centers.mean(0) if cen is None else cen; hi = centers[:, 1].max()
    for k in range(n):
        c = centers[k % len(centers)] + g.normal(0, r, 3) * [1, .62, 1]; o = c - cen; o = o / (ln(o) + 1e-6); d = g.normal(0, 1, 3); d[1] -= .4; d /= ln(d); s = np.cross(d, o + g.normal(0, .5, 3)); s /= ln(s) + 1e-6; m = np.cross(d, s) * .22; L = size * g.uniform(.7, 1.35); b = len(V); V += [c, c + (d * .45 + s * .36 + m) * L, c + d * L, c + (d * .45 - s * .36 + m) * L]; nn = o * .8 + A(0, .45, 0); nn /= ln(nn); N += [nn] * 4; T += [[b, b + 1, b + 2], [b, b + 2, b + 3]]; q = hexc(cols[g.integers(len(cols))]) * (.5 + .5 * np.clip((c[1] - cen[1]) * .9 + .6 + .3 * ln((c - cen) * [1, 0, 1]), 0, 1.25)); C += [q * .85, q, q * 1.12, q]; W += [.5, .8, 1, .8]
    put(name, np.array(V), np.array(T), np.array(N), 'fogliame', np.array(C), None, np.array(W) * np.clip(np.array(V)[:, 1] / hi, .2, 1))
RED = ['#8f3a2c', '#a85233', '#73302b', '#b06a35', '#94452b']; GRN = ['#5f7440', '#6f8148', '#4f6438', '#7a8850']; OLD = ['#6d6a3c', '#7f7a44', '#585c36']
for i, (nm, co) in enumerate((('albero_rosso', RED), ('albero_rosso1', RED), ('albero', GRN), ('albero1', GRN), ('albero2', OLD))): tp, h = tree_(nm, 60 + i, 2.35 + .2 * (i % 2), .95 + .1 * (i % 3)); leaves(nm, tp, co, 760, .19, 70 + i, r=.27, cen=A(0, h * .72, 0))
tree_('secco', 66, 2.4, .9, '#6a6258', True, .4, 8); tree_('secco1', 67, 1.9, .8, '#5c554d', True, .55, 7)
def pine(name, seed, h, cols):
    g = rng(seed); S(name, 'corteccia', '#5a4838', lambda p: cap(p, (0, -.1, 0), (0, h * .95, 0), .1, .015) + .006 * noise3(p, 9, 1), (-.15, -.15, -.15), (.15, h, .15), 160, .04); V, T, N, C, W = [], [], [], [], []; k = 0
    for lv in range(13):
        y = .55 + (h - .6) * lv / 12.6; R = (1 - lv / 13.2) ** .9 * .98 * h / 3.1; m = 11 if lv < 9 else 7
        for j in range(m):
            a = j / m * tau + lv * .7 + g.uniform(-.2, .2); L = R * g.uniform(.82, 1.12); d = A(np.cos(a), 0, np.sin(a)); s = A(-np.sin(a), 0, np.cos(a)); b = len(V); w = .2 * h / 3.1 * (1 - lv / 20); drop = -.34 * L
            P = [A(0, y + .1, 0) + d * .03, A(0, y + .03, 0) + d * L * .5 + s * w + A(0, drop * .3 - .05, 0), A(0, y + .06, 0) + d * L * .5 + A(0, drop * .3, 0), A(0, y + .03, 0) + d * L * .5 - s * w + A(0, drop * .3 - .05, 0), A(0, y, 0) + d * L * .88 + s * w * .5 + A(0, drop * .8 - .03, 0), A(0, y, 0) + d * L + A(0, drop, 0), A(0, y, 0) + d * L * .88 - s * w * .5 + A(0, drop * .8 - .03, 0)]; V += P
            q = hexc(cols[g.integers(len(cols))]); C += [q * .35, q * .75, q * .95, q * .75, q * 1.1, q * 1.35, q * 1.1]; nn = d * .55 + A(0, .8, 0); N += [nn / ln(nn)] * 7; W += [0, .3, .3, .3, .8, 1, .8]; T += [[b + i for i in q3] for q3 in ([0, 2, 1], [0, 3, 2], [1, 2, 4], [2, 5, 4], [2, 6, 5], [2, 3, 6])]
    put(name, np.array(V), np.array(T), np.array(N), 'fogliame', np.array(C), None, np.array(W) * .8)
PI = ['#2f4a38', '#385542', '#2a4034', '#40593f']; pine('pino', 80, 3.2, PI); pine('pino1', 81, 2.7, PI); pine('pino2', 82, 3.7, PI)
def cypress(name, seed): 
    g = rng(seed); S(name, 'corteccia', '#6a5a48', lambda p: cap(p, (0, -.1, 0), (0, 1.2, 0), .09, .05), (-.12, -.15, -.12), (.12, 1.3, .12), 90, .04); c = np.array([[np.cos(a) * r, .45 + y * 2.25, np.sin(a) * r] for y in np.linspace(0, 1, 15) for a in np.arange(0, tau, 1.05) for r in [.27 * np.sin(min(y * 3.1 + .55, np.pi - .22 + 0 * y)) ** .7 + .03]]); leaves(name, c, ['#55663c', '#617142', '#475634'], 640, .16, seed, r=.055, cen=A(0, 1.4, 0))
cypress('cipresso', 90); cypress('cipresso1', 91)
def bush(name, seed, cols): g = rng(seed); a = g.uniform(0, tau, 24); r = np.sqrt(g.uniform(0, 1, 24)) * .32; leaves(name, np.stack([np.cos(a) * r, .12 + g.uniform(0, .26, 24), np.sin(a) * r], 1), cols, 210, .13, seed, r=.08, cen=A(0, .05, 0))
bush('cespuglio', 95, GRN); bush('cespuglio1', 96, OLD); bush('cespuglio2', 97, RED)
# --- ciuffi, felci, funghi, radici, sassi, ossa: dettagli sparsi ---
def tuft(name, n, h, w, seed, cols, spread=.16, lean=.5):
    g = rng(seed); V, T, N, C, W = [], [], [], [], []
    for i in range(n):
        a = g.uniform(0, tau); r = np.sqrt(g.uniform()) * spread; o = A(np.cos(a) * r, -.015, np.sin(a) * r); b = g.uniform(0, tau); d = A(np.cos(b), 0, np.sin(b)); s = A(-np.sin(b), 0, np.cos(b)) * w; H = h * g.uniform(.6, 1.2); le = lean * g.uniform(.3, 1) * H; k = len(V); V += [o - s, o + s, o + A(0, H * .55, 0) + d * le * .35 + s * .75, o + A(0, H * .55, 0) + d * le * .35 - s * .75, o + A(0, H, 0) + d * le]; q = hexc(cols[g.integers(len(cols))]); C += [q * .42, q * .42, q * .95, q * .95, q * 1.35]; nn = A(0, 1, 0) + d * .25; N += [nn / ln(nn)] * 5; W += [0, 0, .4, .4, 1]; T += [[k, k + 1, k + 2], [k, k + 2, k + 3], [k + 3, k + 2, k + 4]]
    put(name, np.array(V), np.array(T), np.array(N), 'fogliame', np.array(C), None, np.array(W))
W_ = ['#ffffff', '#e8f0d0', '#d8d0a8']; tuft('erba0', 13, .24, .012, 101, W_); tuft('erba1', 16, .33, .012, 102, W_, .2); tuft('erba2', 9, .17, .016, 103, W_, .13, .8); tuft('canne', 15, 1.15, .014, 104, ['#8a8a5a', '#7a7c4c', '#96925c'], .42, .22)
def fern(name, seed):
    g = rng(seed); V, T, N, C, W = [], [], [], [], []
    for i in range(7):
        a = i * tau / 7 + g.uniform(-.2, .2); d = A(np.cos(a), 0, np.sin(a)); s = A(-np.sin(a), 0, np.cos(a)); L = g.uniform(.28, .4)
        for j in range(6):
            t = (j + .6) / 6; o = d * L * t + A(0, .26 * np.sin(t * 2.5), 0); w = .1 * np.sin(t * 2.6 + .4) * g.uniform(.8, 1.1)
            for q in (1, -1): k = len(V); V += [o, o + s * q * w + d * .05 - A(0, .02, 0), o + d * .055]; N += [A(0, .95, 0) + d * .3] * 3; c = hexc(['#5d7a44', '#6b8a4c'][i % 2]); C += [c * .55, c * 1.1, c * .8]; W += [t * .5] * 3; T.append([k, k + 1, k + 2])
    put(name, np.array(V), np.array(T), np.array(N), 'fogliame', np.array(C), None, np.array(W))
fern('felce', 110)
S('sassi', 'roccia', '#ffffff', lambda p: np.min([rockf(i + 60, np.array([.07, .05, .06]) * k)(p - A(x, .01, z)) for i, (x, z, k) in enumerate(((0, 0, 1.25), (.16, .05, .8), (-.1, .13, .7), (.05, -.16, .55), (-.18, -.06, .5)))], 0), (-.28, -.07, -.26), (.28, .12, .24), 190, .017)
S('radici', 'corteccia', '#5d5244', lambda p: np.min([chain(p, [(np.cos(a) * .02, -.02, np.sin(a) * .02), (np.cos(a) * .25, .05, np.sin(a) * .25 + .05), (np.cos(a + .4) * .5, .025, np.sin(a + .4) * .5), (np.cos(a + .3) * .8, -.05, np.sin(a + .3) * .8)], [.055, .045, .032, .015], .02) for a in (0., 1.4, 2.7, 4.1, 5.2)], 0) + .006 * noise3(p, 20, 2), (-.9, -.1, -.9), (.9, .15, .9), 420, .024)
S('funghi', 'liscio', '#c8b99a', lambda p: np.min([U(.008, cap(p, (x, -.02, z), (x + .01, h, z), .011, .008), smax(ell(p, (x + .01, h, z), (.036 * k, .028 * k, .036 * k)), h - .004 - p[..., 1], .004)) for x, z, h, k in ((0, 0, .09, 1.2), (.06, .03, .06, .9), (-.05, .05, .05, .8), (.02, -.06, .045, .7))], 0), (-.12, -.03, -.12), (.13, .14, .12), 360, .0085)
S('ossa', 'liscio', '#c9bfa6', lambda p: np.min([U(.02, cap(p, (-.2, .02, 0), (.12, .02, .08), .014, .012), sph(p, (-.21, .025, .0), .02), sph(p, (.13, .025, .085), .02)), cap(p, (-.1, .015, -.12), (.15, .015, -.05), .011), sub(ell(p, (.02, .06, -.2), (.062, .062, .075)), ell(mir(p), (.025, .06, -.135), (.018, .017, .03)), .005)], 0), (-.27, -.02, -.3), (.2, .15, .13), 420, .0105)
S('detriti', 'pietra', '#ffffff', lambda p: np.min([box(rot(p, (x, y, z), 1, a), (x, y, z), s, .02) for x, y, z, a, s in ((0, .06, 0, .3, (.16, .08, .11)), (.27, .04, .1, 1.1, (.1, .06, .08)), (-.23, .05, .14, 2., (.12, .06, .09)), (.06, .03, -.24, .7, (.09, .05, .07)), (-.1, .17, .03, .9, (.1, .05, .08)))], 0) + bump(p, 9, .009, 2), (-.42, -.03, -.36), (.42, .27, .3), 460, .023, .35, col2='#8f9c70')
# --- stalagmiti, pilastri di radice ---
stm = lambda p, s, h, r: (np.hypot(p[..., 0] + .02 * np.sin(p[..., 1] * 5 + s), p[..., 2] + .02 * np.cos(p[..., 1] * 4 + s)) - r * np.clip(1 - p[..., 1] / h, 0, 1.2) ** .75 - .014 * np.sin(p[..., 1] * 26 + 2 * noise3(p, 4, s)) - .01) * .7
S('stalagmite', 'roccia', '#ffffff', lambda p: U(.09, stm(p, 1, 1.15, .23), stm(p - A(.3, 0, .1), 2, .62, .15), stm(p - A(-.2, 0, .25), 3, .42, .13), stm(p - A(-.12, 0, -.26), 5, .55, .12)), (-.5, -.1, -.5), (.6, 1.22, .55), 700, .034); S('stalattite', 'roccia', '#ffffff', lambda p: U(.15, stm(p * A(1, -1, 1), 1, 2.8, .4), stm((p - A(.42, 0, .1)) * A(1, -1, 1), 2, 1.7, .26), stm((p - A(-.34, 0, .25)) * A(1, -1, 1), 3, 1.1, .22)), (-.8, -2.9, -.6), (.85, .1, .7), 520, .07)
def rootpillar(p):
    d = 9.
    for i in range(7): a = i * tau / 7; h = 4.4; P = [(np.cos(a) * 1.15, -.15, np.sin(a) * 1.15), (np.cos(a) * .62, .3, np.sin(a) * .62), (np.cos(a + .3) * .33, 1.0, np.sin(a + .3) * .33), (np.cos(a + 1.) * .27, 2.2, np.sin(a + 1.) * .27), (np.cos(a + 1.5) * .5, 3.4, np.sin(a + 1.5) * .5), (np.cos(a + 1.6) * 1.35, h, np.sin(a + 1.6) * 1.35)]; d = smin(d, chain(p, P, [.1, .17, .19, .17, .15, .07], .1), .06)
    return d + .013 * np.sin(np.arctan2(p[..., 2], p[..., 0]) * 16 + p[..., 1] * 9) + bump(p, 5, .012)
S('pilastro_radice', 'corteccia', '#7d8078', rootpillar, (-1.5, -.2, -1.5), (1.5, 4.5, 1.5), 2300, .062, .3, col2='#6f8054')

# --- architettura: muri di conci, travi, tetti ---
def ashlar(p, w, h, d, sx=.42, sy=.24, seed=0, dep=.02):
    """Rilievo dei conci su un parallelepipedo: fughe incise e facce irregolari."""
    b = box(p, (0, h / 2, 0), (w / 2, h / 2, d / 2), .02); row = np.floor(p[..., 1] / sy); u = np.where(np.abs(p[..., 0]) / (w / 2) > np.abs(p[..., 2]) / (d / 2), p[..., 2], p[..., 0]) / sx + .5 * (row % 2) + 40; fu = np.abs(u % 1 - .5) * 2; fv = np.abs(p[..., 1] / sy % 1 - .5) * 2; j = np.maximum(ss(1 - .055 / sx, 1, fu), ss(1 - .05 / sy, 1, fv)); c = np.floor(u) * 12.9 + row * 78.2 + seed; r = np.modf(np.abs(np.sin(c)) * 43758.5)[0]; return b + dep * j - r * .017 + bump(p, 7, .006, seed)
def roofz(p, w, h, d, y, ov=.22, th=.045):
    """Falde lungo X con file di tegole."""
    s = np.hypot(d / 2 + ov, h); nz, ny = h / s, (d / 2 + ov) / s; q = np.abs(p[..., 2]); t = (q * ny - (p[..., 1] - y - h) * nz); dn = q * nz + (p[..., 1] - y - h) * ny; ro = np.floor(t / .17); sc = .022 * (1 - (t / .17) % 1) * 1.6; ux = (p[..., 0] / .2 + .5 * (ro % 2)) % 1; gap = .018 * ss(.42, .5, np.abs(ux - .5)); r = np.modf(np.abs(np.sin(np.floor(p[..., 0] / .2 + .5 * (ro % 2)) * 7.3 + ro * 31.7)) * 9371.)[0]
    return np.maximum(np.maximum(np.maximum(dn - .04 + sc + gap - r * .012 - th, -dn - .11), t - s - .03), np.abs(p[..., 0]) - w / 2 - ov) * .75
def gable(p, w, h, d, y): return np.maximum(np.maximum((np.abs(p[..., 2]) * h + (p[..., 1] - y - h) * d / 2) / np.hypot(h, d / 2), np.abs(p[..., 0]) - w / 2), y - .1 - p[..., 1])
def beam(p, a, b, s=.07): return cap(p, a, b, s) * .9 + .006 * noise3(p, 14, 2)
def planks(name, col, c, w, h, d, n, seed, layer='legno', ax=0, tris=60):
    for i in range(n): g = rng(seed + i); q = [c[0], c[1], c[2]]; q[ax] += -w / 2 + (i + .5) * w / n; sz = [w / n / 2 - .006, h / 2 - g.uniform(0, .015), d / 2]; sz = sz if ax == 0 else [sz[2], sz[1], sz[0]]; S(name, layer, col, lambda p: box(p, q, sz, .008) + .004 * noise3(p * A(1, .25, 1), 30, i), A(*q) - sz - .03, A(*q) + sz + .03, tris, max(.02, min(sz) * .9), .3)
def house(name, seed, blue, wcol='#a3957a', roofc='#8a5540'):
    w, h, d = 3.6, 1.85, 2.5; hole = lambda p: np.minimum(box(p, (-.55, .62, 1.3), (.36, .68, .3), .02), np.minimum(box(p, (.95, 1.05, 1.3), (.25, .29, .3), .02), box(p, (1.8, 1.05, .2), (.3, .29, .25), .02)))
    S(name, 'pietra', '#8d8878', lambda p: ashlar(p, w + .08, .55, d + .08, .46, .27, seed), (-2, -.05, -1.45), (2, .62, 1.45), 1500, .058, .3, col2=MO)
    S(name, 'intonaco', wcol, lambda p: sub(np.minimum(box(p, (0, h / 2, 0), (w / 2, h / 2, d / 2), .02), gable(p, w, 1.25, d, h)) + bump(p, 2.2, .012, seed), hole(p), .01), (-1.95, .45, -1.4), (1.95, 3.2, 1.4), 1200, .06, .15)
    B = [((-1.8, .5, 1.27), (-1.8, 1.9, 1.27)), ((1.8, .5, 1.27), (1.8, 1.9, 1.27)), ((-1.8, .5, -1.27), (-1.8, 1.9, -1.27)), ((1.8, .5, -1.27), (1.8, 1.9, -1.27)), ((-1.85, 1.88, 1.27), (1.85, 1.88, 1.27)), ((-1.85, 1.88, -1.27), (1.85, 1.88, -1.27)), ((1.82, 1.9, -1.2), (1.82, 1.9, 1.2)), ((-1.82, 1.9, -1.2), (-1.82, 1.9, 1.2)), ((.25, .55, 1.27), (.25, 1.85, 1.27)), ((.3, .62, 1.27), (1.75, 1.8 if seed % 2 else .62, 1.27)), ((1.82, .6, -1.1), (1.82, 1.85, -.2)), ((1.82, 1.9, 0), (1.82, 3.0, 0)), ((-1.82, 1.9, 0), (-1.82, 3.0, 0)), ((1.82, 1.95, .95), (1.82, 2.6, .1)), ((1.82, 1.95, -.95), (1.82, 2.6, -.1))]
    S(name, 'legno', '#5a4230', lambda p: np.min([beam(p, a, b) for a, b in B], 0), (-2.05, .4, -1.45), (2.05, 3.15, 1.45), 1500, .05, .3)
    S(name, 'tegole', roofc, lambda p: roofz(p, w, 1.25, d, h) + .025 * np.sin(p[..., 0] * 1.7 + seed), (-2.1, 1.5, -1.6), (2.1, 3.35, 1.6), 3000, .05, .35, col2='#66704a')
    S(name, 'pietra', '#7c7466', lambda p: sub(ashlar(p - A(1.05, 1.6, -.55), .46, 2.05, .46, .24, .15, seed + 3), box(p, (1.05, 3.7, -.55), (.13, .3, .13)), .01), (.75, 1.6, -.85), (1.35, 3.75, -.25), 420, .035, .4)
    planks(name, '#3f6a8c' if blue else ['#6b4a30', '#5a4a3a', '#704f38'][seed % 3], (-.55, .66, 1.2), .66, 1.24, .06, 5, seed); S(name, 'metallo', '#4a4a4c', lambda p: np.min([box(p, (-.55, y, 1.24), (.3, .022, .014), .005) for y in (.35, 1.0)] + [tor(p, (-.33, .68, 1.255), .035, .008, 2)], 0), (-.9, .3, 1.2), (-.2, 1.05, 1.29), 160, .014)
    for c, ax in (((.95, 1.05, 1.2), 0), ((1.72, 1.05, .2), 2)): 
        sz = lambda a, b, t: (a, b, t) if ax == 0 else (t, b, a); S(name, 'luce', '#ffb75a', lambda p: box(p, c, sz(.22, .26, .012), .004), A(*c) - .3, A(*c) + .3, 12, .06, 0); S(name, 'legno', '#4a3423', lambda p: np.min([box(p, c, sz(.012, .27, .025), .004), box(p, c, sz(.24, .012, .025), .004), np.maximum(box(p, c, sz(.285, .325, .05), .01), -box(p, c, sz(.225, .265, .2), .005))], 0), A(*c) - .36, A(*c) + .36, 220, .024)
        for q in (1, -1): o = A(*c) + (A(q * .4, 0, .11) if ax == 0 else A(.13, 0, q * .4)); S(name, 'legno', '#3f6a8c' if blue else '#6d5a40', lambda p: box(p, o, sz(.115, .28, .016), .006), o - .33, o + .33, 40, .028, .4)
house('casa_azzurra', 1, True); house('casa0', 2, False); house('casa1', 3, False, '#ab9f88', '#6d5148'); house('casa2', 4, False, '#94876e', '#7f5a3c')
def tower(p): return sub(ashlar(p, 2.3, 4.6, 2.3, .5, .3, 5), np.min([box(p, (0, y, 1.15), (.13, .33, .25), .02) for y in (1.6, 3.2)] + [box(p, (0, .55, 1.15), (.38, .75, .2), .1)], 0), .01)
S('torre', 'pietra', '#a39884', tower, (-1.3, -.05, -1.3), (1.3, 4.7, 1.3), 3000, .062, .35, col2='#8a9070'); S('torre', 'pietra', '#94897a', lambda p: np.minimum(box(p, (0, 4.66, 0), (1.3, .09, 1.3), .03), np.min([ashlar(p - A(x * .95, 4.7, z * .95), .4, 1.2, .4, .3, .2, 3) for x in (1, -1) for z in (1, -1)] + [box(p, (0, 5.92, 0), (1.27, .1, 1.27), .03)], 0)) + bump(p, 6, .006), (-1.42, 4.5, -1.42), (1.42, 6.1, 1.42), 1300, .055, .35)
def spire(p, r, h, y, n=8): a = np.arctan2(p[..., 2], p[..., 0]); s = tau / n; q = np.hypot(p[..., 0], p[..., 2]) * np.cos((a % s) - s / 2); t = (p[..., 1] - y) / h; ro = (t * h / .16) % 1; return np.maximum((q - r * (1 - np.clip(t, 0, 1)) * (1 + .12 * (1 - np.clip(t, 0, 1)) ** 6) - .02 * (1 - ro)) * .75, np.maximum(y - p[..., 1], p[..., 1] - y - h))
S('torre', 'tegole', '#8a5540', lambda p: spire(p, 1.85, 1.55, 6.0, 4), (-2.2, 5.95, -2.2), (2.2, 7.6, 2.2), 1000, .06, .35, col2='#66704a'); planks('torre', '#5a4230', (0, .58, 1.06), .72, 1.35, .07, 5, 3)
S('chiesa', 'pietra', '#a89c84', lambda p: sub(np.minimum(ashlar(p, 4.0, 3.0, 5.0, .5, .3, 9), np.maximum((np.abs(p[..., 0]) * 1.7 + (p[..., 1] - 4.7) * 2.) / 2.62, np.maximum(np.abs(p[..., 2]) - 2.5, 2.9 - p[..., 1]))), np.min([box(p, (x, 1.7, z), (.35, .5, .22), .18) for x in (2., -2.) for z in (-1.4, 0.)] + [box(p, (.65, .7, 2.5), (.42, .85, .25), .3), np.maximum(np.hypot(p[..., 0] - .65, p[..., 1] - 2.7) - .42, np.abs(p[..., 2] - 2.5) - .22)], 0), .01), (-2.15, -.05, -2.65), (2.15, 4.8, 2.65), 4200, .075, .3, col2='#8a9070')
S('chiesa', 'tegole', '#7a5344', lambda p: roofz(p[..., [2, 1, 0]], 5.0, 1.75, 4.0, 3.0), (-2.4, 2.5, -2.9), (2.4, 5.0, 2.9), 2600, .062, .35, col2='#66704a'); S('chiesa', 'pietra', '#a89c84', lambda p: sub(ashlar(p - A(-1.2, 0, 1.9), 1.7, 5.2, 1.7, .44, .28, 14), np.min([box(p, (-1.2, 4.45, 1.9), (.32, .45, 1.2), .2), box(p, (-1.2, 4.45, 1.9), (1.2, .45, .32), .2)], 0), .01), (-2.2, 0, .95), (-.2, 5.3, 2.9), 2200, .062, .35); S('chiesa', 'tegole', '#7a5344', lambda p: spire(p - A(-1.2, 0, 1.9), 1.35, 1.7, 5.15, 4), (-2.9, 5.1, .2), (.5, 6.95, 3.6), 700, .055, .3)
S('chiesa', 'metallo', '#8a744a', lambda p: np.min([box(p, (-1.2, 7.1, 1.9), (.03, .33, .03), .01), box(p, (-1.2, 7.2, 1.9), (.16, .03, .03), .01), tor(p, (-1.2, 7.2, 1.9), .11, .016, 2)], 0), (-1.45, 6.7, 1.8), (-.95, 7.5, 2.), 260, .02)
bellf = lambda p, s, y=0: (lambda q, r: np.maximum(np.maximum(np.abs(r - np.interp(q[..., 1], [0, .06, .14, .3, .46, .56, .62], [.46, .41, .35, .29, .25, .17, .02])) - .022, -q[..., 1]), q[..., 1] - .625) * s)((p - A(0, y, 0)) / s, np.hypot(p[..., 0], p[..., 2]) / s)
S('chiesa', 'metallo', '#8a6d3c', lambda p: bellf(p - A(-1.2, 0, 1.9), .8, 4.2), (-1.7, 4.15, 1.4), (-.7, 4.8, 2.4), 420, .035); planks('chiesa', '#5a4230', (.65, .7, 2.36), .8, 1.65, .07, 5, 8)
for x, s in ((1.86, 1), (-1.86, -1)):
    for z in (-1.4, 0.): S('chiesa', 'luce', '#c98a4a', lambda p: box(p, (x, 1.7, z), (.02, .5, .34), .01), (x - .1, 1.1, z - .45), (x + .1, 2.3, z + .45), 24, .05, 0); S('chiesa', 'metallo', '#3a3a3c', lambda p: np.min([box(p, (x + s * .03, 1.7, z), (.012, .52, .012), .003)] + [box(p, (x + s * .03, 1.35 + i * .23, z), (.012, .012, .34), .003) for i in range(4)], 0), (x - .1, 1.1, z - .45), (x + .1, 2.3, z + .45), 140, .025)
# colonna con base e capitello scolpito, colonna spezzata, arco
def col(p, h, r=.27, broken=False):
    a = np.arctan2(p[..., 2], p[..., 0]); q = np.hypot(p[..., 0], p[..., 2]); rr = r * (1 + .05 * np.sin(np.clip(p[..., 1] / h, 0, 1) * np.pi)) - .012 * np.abs(np.sin(a * 6)) ** 6; sh = np.maximum(q - rr, np.maximum(-p[..., 1], p[..., 1] - h)); top = h + 0.; d = U(.012, sh, box(p, (0, .1, 0), (r * 1.62, .1, r * 1.62), .02), np.maximum(q - r * 1.38 + .5 * np.maximum(p[..., 1] - .26, 0), np.maximum(.15 - p[..., 1], p[..., 1] - .36)))
    if broken: return np.maximum(d, (p[..., 1] - h * .92 + .5 * p[..., 0] + .28 * p[..., 2] + .1 * noise3(p, 5, 3)) * .8) + bump(p, 6, .008)
    return U(.012, d, np.maximum(q - r * 1.02 - .42 * np.maximum(p[..., 1] - h + .4, 0) - .02 * np.abs(np.sin(a * 4)), np.maximum(h - .4 - p[..., 1], p[..., 1] - h - .02)), box(p, (0, h + .07, 0), (r * 1.7, .08, r * 1.7), .02)) + bump(p, 6, .006)
S('colonna', 'pietra', '#ffffff', lambda p: col(p, 3.6), (-.52, -.03, -.52), (.52, 3.82, .52), 1100, .042, .35); S('colonna_rotta', 'pietra', '#ffffff', lambda p: col(p, 1.7, .27, True), (-.52, -.03, -.52), (.52, 2.0, .52), 800, .04, .35, col2='#8f9c70')
def arch(p, broken=False):
    s = np.minimum(ashlar(p - A(.95, 0, 0), .5, 2.0, .5, .3, .24, 4), ashlar(p + A(.95, 0, 0), .5, 1.15 if broken else 2.0, .5, .3, .24, 8)); r = np.hypot(p[..., 0], p[..., 1] - 2.0); a = np.arctan2(p[..., 1] - 2.0, p[..., 0]); j = .025 * ss(.86, 1, np.abs((a / np.pi * 9) % 1 - .5) * 2); v = np.maximum(np.maximum(np.abs(r - .95) - .25 + j, np.abs(p[..., 2]) - .25 + j), 1.98 - p[..., 1])
    if broken: v = np.maximum(v, (a - 1.75 + .2 * noise3(p, 4, 1)) * .7)
    return np.minimum(s, v) + bump(p, 7, .008)
S('arco_rotto', 'pietra', '#858780', lambda p: arch(p, True), (-1.3, -.03, -.35), (1.3, 3.3, .35), 1300, .045, .4, col2=MO); S('arco', 'pietra', '#ffffff', arch, (-1.3, -.03, -.35), (1.3, 3.3, .35), 1500, .045, .4)
S('muretto', 'pietra', '#ffffff', lambda p: np.maximum(ashlar(p, 1.7, .9, .4, .36, .2, 6), (p[..., 1] - .72 - .18 * np.sin(p[..., 0] * 3 + 1) - .1 * noise3(p, 5, 2)) * .8), (-.95, -.03, -.3), (.95, 1.05, .3), 700, .038, .4, col2='#8f9c70')
# statua velata, precettore di cera su trono, sarcofago, lastra incisa
def veiled(p, seat=False):
    y0 = 0.; a = np.arctan2(p[..., 0], p[..., 2]); fo = .017 * np.sin(a * 9 + 3 * noise3(p, 2, 1) + p[..., 1] * 3); d = U(.09, ell(p, (0, 1.37, .02), (.115, .15, .125)), ell(p, (0, 1.05, -.02), (.25, .22, .17)), cap(p, (0, .95, 0), (0, .12, .05 if not seat else .1), .2, .33)); 
    if seat: d = U(.08, d, cap(mir(p), (.13, .62, .05), (.14, .55, .42), .13, .12), cap(mir(p), (.14, .55, .42), (.15, .06, .46), .13, .15))
    d = d + fo * ss(1.35, .9, p[..., 1]); d = sub(d, ell(p, (0, 1.36, .15), (.075, .1, .075)), .02); d = smin(d, ell(p, (0, 1.355, .07), (.066, .088, .07)), .008); d = sub(d, ell(mir(p), (.026, 1.375, .14), (.018, .014, .02)), .008); h = U(.02, cap(mir(p), (.24, 1.05, 0), (.22, .8, .16), .07, .06), cap(mir(p), (.22, .8, .16), (.05, .82, .27), .06, .035)); return smin(d, h, .02)
S('statua', 'pietra', '#ffffff', lambda p: np.minimum(veiled(p - A(0, .5, 0)), box(p, (0, .25, 0), (.42, .25, .42), .03) - .03 * np.maximum(np.abs(p[..., 1] - .25) - .17, 0) * 6) + bump(p, 7, .005), (-.55, -.03, -.55), (.55, 2.1, .55), 1900, .03, .4, col2='#8f9c70')
S('precettore', 'pietra', '#6a675f', lambda p: np.min([ashlar(p, 1.1, .5, .95, .4, .25, 3), box(p, (0, 1.0, -.42), (.52, .95, .1), .03), np.maximum(np.hypot(p[..., 0], p[..., 1] - 1.9) - .52, np.abs(p[..., 2] + .42) - .1), box(mir(p), (.48, .68, -.02), (.08, .2, .4), .03)], 0) + bump(p, 7, .006), (-.65, -.03, -.6), (.65, 2.5, .55), 900, .045, .4); S('precettore', 'tessuto', '#3a3236', lambda p: smax(veiled(p, True), ell(p, (0, 1.355, .09), (.064, .086, .08)) * -1, .003), (-.5, .02, -.35), (.5, 1.6, .7), 1500, .031, .3); S('precettore', 'liscio', '#d5cdbb', lambda p: smax(veiled(p, True) - .001, ell(p, (0, 1.355, .11), (.07, .09, .085)), .003), (-.1, 1.22, .02), (.1, 1.48, .22), 420, .013, .1)
def slab(p): r = np.maximum(np.abs(p[..., 0]) - .475, np.where(p[..., 1] > 1.6, np.hypot(p[..., 0], p[..., 1] - 1.6) - .475, .1 - p[..., 1])); d = smax(r, np.abs(p[..., 2] + .05 * (p[..., 1] - 1)) - .085, .02); fr = smax(np.abs(r + .07) - .012, -(p[..., 2] + .05 * (p[..., 1] - 1) - .068), .004); li = np.min([np.maximum(np.maximum(np.abs(p[..., 1] - 1.58 + i * .15) - .012, np.abs(p[..., 0] - .02 * ((i * 7) % 3 - 1)) - .3 + .05 * ((i * 5) % 4)), -(p[..., 2] + .05 * (p[..., 1] - 1) - .066)) for i in range(8)], 0); return np.minimum(sub(sub(d, fr, .006), li, .004), box(p, (0, .1, 0), (.6, .1, .22), .03)) + bump(p, 8, .005)
S('lastra', 'pietra', '#ffffff', slab, (-.66, -.03, -.28), (.66, 2.12, .28), 1500, .023, .45, col2='#8f9c70')
S('sarcofago', 'pietra', '#ffffff', lambda p: U(.01, ashlar(p, .95, .55, 2.0, .9, .9, 1, .01), box(p, (0, .6, 0), (.53, .06, 1.05), .02), U(.05, cap(p, (0, .72, -.75), (0, .7, .5), .15, .1), sph(p, (0, .75, .78), .12))) + bump(p, 8, .005), (-.6, -.03, -1.15), (.6, .95, 1.15), 1200, .038, .4)
# --- arredi ---
stave = lambda p, r, h, b=.05: np.maximum(np.hypot(p[..., 0], p[..., 2]) - (r + b * (1 - ((p[..., 1] / h) * 2 - 1) ** 2)) + .006 * ss(.8, 1, np.abs((np.arctan2(p[..., 2], p[..., 0]) / tau * 14) % 1 - .5) * 2), np.maximum(-p[..., 1], p[..., 1] - h))
def barrel(name, off=(0, 0, 0), k=1.): 
    o = A(*off); q = lambda p: (p - o) / k; bb = (o + A(-.32, -.02, -.32) * k, o + A(.32, .68, .32) * k); S(name, 'legno', '#7a5a3c', lambda p: sub(stave(q(p), .2, .62), np.maximum(np.hypot(q(p)[..., 0], q(p)[..., 2]) - .185, .585 - q(p)[..., 1]), .005) * k, *bb, 420, .026 * k, .3); S(name, 'metallo', '#55524e', lambda p: np.max([np.abs(np.hypot(q(p)[..., 0], q(p)[..., 2]) - np.interp(q(p)[..., 1], [0, .31, .62], [.208, .258, .208])) - .007, np.min([np.abs(q(p)[..., 1] - y) - .02 for y in (.08, .2, .42, .54)], 0)], 0) * k, *bb, 380, .02 * k)
barrel('barile'); barrel('botti', (0, 0, 0)); barrel('botti', (.55, 0, .12), .95); barrel('botti', (.2, 0, .55), .85)
def crate(name, c, s, ry, seed): 
    q = lambda p: rot(p, c, 1, ry); lo, hi = A(*c) - max(s) * 1.5, A(*c) + max(s) * 1.5; S(name, 'legno', '#8a6a48', lambda p: box(q(p), c, (s[0] - .02, s[1] - .015, s[2] - .02), .008) + .01 * ss(.86, 1, np.abs(((q(p)[..., 1] - c[1]) / .13) % 1 - .5) * 2), lo, hi, 360, .026, .3); e = [(1, 1), (1, -1), (-1, 1), (-1, -1)]; S(name, 'legno', '#6b4d33', lambda p: np.min([box(q(p), A(*c) + A(a * s[0], 0, b * s[2]), (.03, s[1], .03), .008) for a, b in e] + [box(q(p), A(*c) + A(0, a * s[1], b * s[2]), (s[0], .026, .026), .008) for a, b in e] + [box(q(p), A(*c) + A(a * s[0], b * s[1], 0), (.026, .026, s[2]), .008) for a, b in e], 0), lo, hi, 420, .023, .35)
crate('casse', (0, .235, 0), (.3, .225, .23), .2, 1); crate('casse', (.58, .18, .25), (.2, .17, .19), -.4, 2); barrel('casse', (-.52, 0, .28), .72); crate('cassa', (0, .235, 0), (.3, .225, .23), 0, 3)
S('sacchi', 'tessuto', '#a08a62', lambda p: np.min([U(.03, ell(p, (x, .19 * k, z), (.17 * k, .22 * k, .15 * k)), cap(p, (x, .36 * k, z), (x + .02, .46 * k, z), .03, .05)) for x, z, k in ((0, 0, 1.), (.3, .1, .85), (.1, .29, .75))], 0) + .008 * noise3(p, 12, 2) + .004 * np.sin(p[..., 0] * 60 + p[..., 1] * 30), (-.24, -.03, -.22), (.52, .56, .5), 700, .025)
def candelabra(name, col_='#8a6a38'): 
    S(name, 'metallo', col_, lambda p: np.min([U(.03, cap(p, (0, .05, 0), (0, 1.36, 0), .02, .016), *[sph(p, (0, y, 0), .036) for y in (.35, .75, 1.12)]), np.min([chain(p, [(0, .16, 0), (np.cos(a) * .15, .15, np.sin(a) * .15), (np.cos(a) * .27, .02, np.sin(a) * .27)], [.022, .02, .026], .01) for a in (0, 2.09, 4.19)], 0), np.min([chain(p, [(0, 1.08, 0), (np.cos(a) * .17, 1.05, np.sin(a) * .17), (np.cos(a) * .28, 1.18, np.sin(a) * .28), (np.cos(a) * .28, 1.28, np.sin(a) * .28)], [.014, .013, .012, .012], .01) for a in np.arange(6) * tau / 6], 0), np.min([np.maximum(np.hypot(p[..., 0] - x, p[..., 2] - z) - .058, np.abs(p[..., 1] - y) - .01) for x, y, z in [(np.cos(a) * .28, 1.285, np.sin(a) * .28) for a in np.arange(6) * tau / 6] + [(0, 1.37, 0)]], 0)], 0), (-.4, -.01, -.4), (.4, 1.42, .4), 1500, .015, .4)
    for i in range(7): a = i * tau / 6; x, z, y, h = (np.cos(a) * .28, np.sin(a) * .28, 1.29, .1 + .05 * ((i * 5) % 3)) if i < 6 else (0, 0, 1.375, .24); candle_(name, x, y, z, h)
def candle_(name, x, y, z, h, r=.026): S(name, 'liscio', '#e8dcbc', lambda p: U(.008, cap(p, (x, y, z), (x, y + h - r * .4, z), r * 1.02, r * .92), *[cap(p, (x + np.cos(b) * r, y + h * k, z + np.sin(b) * r), (x + np.cos(b) * r * 1.12, y + h * k * .45, z + np.sin(b) * r * 1.12), .005, .009) for b, k in ((.3, .9), (2.2, .75), (4., .85))]), (x - .05, y - .03, z - .05), (x + .05, y + h + .03, z + .05), 110, .009, .1)
candelabra('candelabro')
g_ = rng(5)
for i in range(9): a = i * 2.4; r = .035 * i + .02; candle_('candele', np.cos(a) * r * .8, 0, np.sin(a) * r * .8, .08 + g_.uniform(0, .22) * (1.2 - r), .028)
S('candele', 'liscio', '#d8c8a0', lambda p: ell(p, (0, .0, 0), (.33, .022, .31)) + .01 * noise3(p, 9, 2), (-.38, -.03, -.36), (.38, .05, .36), 160, .02)
S('campana', 'metallo', '#ffffff', lambda p: U(.012, bellf(p, 1.15), tor(p, (0, .062, 0), .485, .02), tor(p, (0, .38, 0), .325, .012), tor(p, (0, .58, 0), .27, .012), np.min([tor(p, (0, .79, z), .055, .02, 2) for z in (0,)] + [box(p, (0, .74, 0), (.1, .03, .05), .02)], 0)), (-.58, -.03, -.58), (.58, .9, .58), 1700, .026, .35); S('campana', 'metallo', '#6a5a48', lambda p: U(.02, cap(p, (0, .55, 0), (0, .06, 0), .018), sph(p, (0, .03, 0), .065)), (-.1, -.06, -.1), (.1, .6, .1), 160, .02)
def shelf(name): 
    S(name, 'legno', '#5d4430', lambda p: np.min([box(mir(p), (.68, 1.1, 0), (.035, 1.1, .2), .01), box(p, (0, 1.1, -.18), (.68, 1.1, .015), .005), box(p, (0, 2.22, .01), (.76, .05, .25), .02)] + [box(p, (0, y, 0), (.67, .022, .19), .005) for y in (.08, .5, .92, 1.34, 1.76)], 0), (-.85, -.02, -.3), (.85, 2.32, .32), 700, .034, .35); g = rng(12)
    for y in (.1, .52, .94, 1.36, 1.78):
        x = -.62
        while x < .58:
            w = g.uniform(.028, .062); h = g.uniform(.22, .34); le = g.uniform(-.08, .08) * (g.random() < .25)
            if g.random() < .1: x += w * 1.6; continue
            c = ['#6b2f2a', '#3f4a3a', '#5a4630', '#2f3a50', '#7a6a48', '#4a3040', '#80704f'][g.integers(7)]; o = A(x + w / 2, y + h / 2, .02 + g.uniform(-.02, .03)); V, T, N = cube(o, (w / 2 * .94, h / 2, .13), le); put(name, V, T, N, 'cuoio', c, np.full(len(V), g.uniform(.75, 1.15))); x += w + .004
def cube(c, s, rz=0.):
    V, T, N = [], [], []
    for ax in range(3):
        for q in (1, -1):
            n = np.zeros(3); n[ax] = q; u = np.zeros(3); u[(ax + 1) % 3] = 1; w = np.cross(n, u); b = len(V); V += [(n + u * a + w * e) * s for a, e in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; N += [n] * 4; T += [[b, b + 1, b + 2], [b, b + 2, b + 3]]
    V = np.array(V); N = np.array(N); T = np.array(T); k, sn = np.cos(rz), np.sin(rz); R = np.array([[k, -sn, 0], [sn, k, 0], [0, 0, 1]]); V = V @ R.T + c; N = N @ R.T; f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); T[(f * N[T[:, 0]]).sum(1) < 0] = T[(f * N[T[:, 0]]).sum(1) < 0][:, ::-1]; return V, T, N
shelf('scaffale')
wheel = lambda p, c, r: (lambda q: np.min([np.sqrt((np.hypot(q[..., 1], q[..., 2]) - r) ** 2 + (q[..., 0] * .8) ** 2) - .032, np.maximum(np.hypot(q[..., 1], q[..., 2]) - .07, np.abs(q[..., 0]) - .07)] + [cap(q, (0, 0, 0), (0, np.cos(a) * r, np.sin(a) * r), .021, .017) for a in np.arange(8) * tau / 8], 0))(p - A(*c))
S('carro', 'legno', '#7a5a3c', lambda p: np.min([box(p, (0, .57, 0), (.52, .035, .95), .01), box(mir(p), (.55, .78, 0), (.028, .2, .95), .01) + .008 * ss(.85, 1, np.abs((p[..., 1] / .13) % 1 - .5) * 2), box(p, (0, .78, -.95), (.52, .2, .028), .01), cap(mir(p), (.3, .5, .9), (.24, .32, 2.0), .035, .028), cap(p, (-.7, .42, .1), (.7, .42, .1), .035)], 0) + .004 * noise3(p, 20, 1), (-.85, -.03, -1.05), (.85, 1.05, 2.1), 1100, .036, .35); S('carro', 'legno', '#5a4230', lambda p: np.minimum(wheel(p, (.66, .42, .1), .4), wheel(p, (-.66, .42, .1), .4)), (-.8, -.03, -.4), (.8, .9, .6), 1500, .026, .3)
S('tenda', 'tessuto', '#a08f6c', lambda p: (lambda y: np.maximum(np.abs((np.abs(p[..., 2]) * .98 + (p[..., 1] - 1.12 + .1 * np.sin(np.clip((p[..., 0] + .9) / 1.8, 0, 1) * np.pi)) * .72) / 1.21) - .014 + .0 * y, np.maximum(np.abs(p[..., 0]) - .92, -.0 - p[..., 1])))(0) + .016 * np.sin(p[..., 0] * 9 + p[..., 1] * 3) * ss(1.1, .2, p[..., 1]), (-1., -.02, -.95), (1., 1.2, .95), 1200, .036, .2); S('tenda', 'legno', '#5a4230', lambda p: np.min([cap(mir(p), (.9, 0, .1), (.9, 1.22, -.02), .026), cap(mir(p), (.9, 0, -.1), (.9, 1.22, .02), .026), cap(p, (-1., 1.13, 0), (1., 1.13, 0), .022)], 0), (-1.1, -.03, -.2), (1.1, 1.3, .2), 300, .025); S('tenda', 'tessuto', '#6d3036', lambda p: ell(p, (.2, .05, .1), (.62, .055, .28)) + .012 * noise3(p, 9, 2), (-.5, -.03, -.25), (.9, .14, .45), 260, .035)
S('ponte_assi', 'legno', '#7a5f44', lambda p: box(p, (0, 0, 0), (.22, .05, .95), .015) + .008 * noise3(p, 10, 1), (-.3, -.1, -1.05), (.3, .1, 1.05), 160, .035, .4)

S('arto', 'pelle', '#ffffff', lambda p: cap(p, (0, -.02, 0), (0, .36, 0), .115, .108) - .012 * np.sin(np.clip(p[..., 1] / .34, 0, 1) * np.pi) + .005 * np.sin(np.arctan2(p[..., 2], p[..., 0]) * 5 + p[..., 1] * 13) + .003 * noise3(p, 22, 2), (-.16, -.16, -.16), (.16, .5, .16), 320, .02, .3)
S('mano_grande', 'pelle', '#ffffff', lambda p: join([cap(p, (0, -.03, 0), (0, .05, 0), .062, .058), ell(p, (0, .11, .005), (.085, .1, .042))] + [chain(p, [(x * .7, .15, 0), (x, .24, .01), (x * 1.25, .33, .05), (x * 1.3, .385, .115)], [.024, .021, .017, .009], .01) for x in (-.075, -.025, .025, .072)] + [chain(p, [(.06, .06, .01), (.13, .12, .04), (.16, .2, .085)], [.028, .022, .01], .01)], .02) + .002 * noise3(p, 40, 2), (-.18, -.12, -.09), (.24, .43, .17), 760, .0135, .35)
S('pozza_oscura', 'liscio', '#ffffff', lambda p: np.min([ell(p, (0, 0, 0), (.42, .06, .42))] + [chain(p, [(0, .02, 0), (np.cos(a) * .4, .05, np.sin(a) * .4), (np.cos(a + .3) * .72, .0, np.sin(a + .3) * .72)], [.09, .05, .015], .02) for a in np.arange(8) * .785], 0), (-.8, -.08, -.8), (.8, .14, .8), 420, .034)
# --- animali e barca ---
def legs(p, xs, zs, h, r0, r1): return np.min([chain(p, [(x * s, h, z), (x * s * 1.02, h * .5, z - .015), (x * s, .03, z)], [r0, r1 * 1.15, r1], .02) for s in (1, -1) for x, z in zip(xs, zs)], 0)
S('pecora', 'fogliame', '#d8d0bd', lambda p: U(.05, ell(p, (0, .42, 0), (.2, .19, .32)), ell(p, (0, .52, .22), (.12, .12, .13))) - .014 * np.abs(np.sin(p[..., 0] * 38 + 2 * np.sin(p[..., 1] * 20)) * np.sin(p[..., 1] * 36 + p[..., 2] * 9) * np.sin(p[..., 2] * 37)), (-.27, .15, -.4), (.27, .72, .42), 900, .021); S('pecora', 'pelle', '#4a403a', lambda p: legs(p, (.1, .1), (.17, -.2), .3, .04, .022), (-.18, -.01, -.3), (.18, .36, .3), 320, .015)
S('pecora_testa', 'pelle', '#4a403a', lambda p: U(.025, ell(p, (0, .0, .06), (.055, .062, .085)), ell(p, (0, -.03, .135), (.034, .034, .05)), ell(rot(mir(p), (.09, .02, .01), 2, .5), (.095, .02, .01), (.05, .014, .024))), (-.17, -.1, -.08), (.17, .1, .21), 320, .0115); S('pecora_testa', 'fogliame', '#d8d0bd', lambda p: ell(p, (0, .05, .0), (.06, .05, .07)) - .008 * np.abs(np.sin(p[..., 0] * 60) * np.sin(p[..., 2] * 60)), (-.09, -.03, -.1), (.09, .13, .1), 160, .014)
S('mulo', 'pelle', '#8a8278', lambda p: U(.08, ell(p, (0, .86, -.02), (.21, .23, .46)), ell(p, (0, .92, .36), (.15, .2, .17)), ell(p, (0, .92, -.38), (.19, .2, .18)), cap(p, (0, .98, .4), (0, 1.28, .66), .125, .085), smin(legs(p, (.13, .13), (.36, -.4), .76, .085, .035), legs(p, (.13, .13), (.36, -.4), .3, .04, .036), .03), chain(p, [(0, 1.0, -.55), (0, .82, -.66), (0, .5, -.66)], [.03, .025, .035], .02)), (-.3, -.02, -.75), (.3, 1.45, .8), 1500, .034, .2, sway=None); S('mulo', 'tessuto', '#7a3c34', lambda p: np.maximum(np.abs(ell(p, (0, .86, -.02), (.225, .25, .49))) - .014, np.maximum(np.abs(p[..., 2] + .05) - .24, .8 - p[..., 1])), (-.3, .75, -.35), (.3, 1.2, .25), 360, .025)
S('mulo_testa', 'pelle', '#8a8278', lambda p: U(.03, ell(p, (0, .02, .03), (.075, .09, .11)), cap(p, (0, -.01, .08), (0, -.07, .25), .066, .05), ell(rot(mir(p), (.05, .1, -.02), 2, .25), (.05, .2, -.02), (.024, .12, .016))), (-.16, -.16, -.12), (.16, .36, .33), 560, .017)
def hull(p): z = p[..., 2]; w = .44 * np.clip(1 - np.abs(z / 1.62) ** 2.6, 0, 1) ** .6 + .012; y0 = .0 + .16 * np.abs(z / 1.6) ** 3; d = np.maximum(np.abs(p[..., 0]) - w * (.55 + .45 * ss(-.05, .38, p[..., 1])), np.maximum(y0 - .04 - p[..., 1], p[..., 1] - .36 - y0)); return d * .7
S('barca', 'legno', '#ffffff', lambda p: np.min([smax(np.maximum(hull(p), -(hull(p) + .035)), -99 + p[..., 0] * 0, .01) + .006 * ss(.8, 1, np.abs((p[..., 1] / .1) % 1 - .5) * 2), np.maximum(hull(p), np.abs(p[..., 1] - .07) - .02), *[np.maximum(hull(p), box(p, (0, .28, z), (.5, .02, .1), .005)) for z in (-.75, .1, .85)]], 0), (-.52, -.08, -1.7), (.52, .58, 1.7), 1300, .021, .4)
S('mulino', 'intonaco', '#b5a88e', lambda p: sub(np.maximum((np.hypot(p[..., 0], p[..., 2]) - 1.45 + .13 * p[..., 1]) * .95, np.maximum(-p[..., 1], p[..., 1] - 3.45)) + bump(p, 2, .02, 3), np.min([box(p, (0, .62, 1.3), (.36, .68, .4), .02), box(p, (0, 2.25, 1.1), (.2, .28, .4), .02), box(p, (1.2, 1.7, 0), (.4, .26, .2), .02)], 0), .01), (-1.6, -.03, -1.6), (1.6, 3.6, 1.6), 1500, .068, .2); S('mulino', 'pietra', '#8d8878', lambda p: np.maximum(np.hypot(p[..., 0], p[..., 2]) - 1.5 - .03 * np.sin(np.arctan2(p[..., 2], p[..., 0]) * 21 + np.floor(p[..., 1] / .2) * 2.) * 1. + .1 * p[..., 1], np.maximum(-p[..., 1], p[..., 1] - .42)) + bump(p, 6, .02, 2), (-1.7, -.03, -1.7), (1.7, .5, 1.7), 700, .062, .35, col2=MO); S('mulino', 'tegole', '#8a5540', lambda p: spire(p, 1.32, 1.35, 3.4, 10), (-1.6, 3.35, -1.6), (1.6, 4.85, 1.6), 1300, .055, .35, col2='#66704a')
planks('mulino', '#6b4a30', (0, .62, 1.16), .66, 1.24, .06, 5, 3); S('mulino', 'luce', '#ffb75a', lambda p: box(p, (0, 2.25, 1.02), (.17, .25, .02), .004), (-.25, 1.95, .95), (.25, 2.55, 1.1), 12, .013, 0); S('mulino', 'legno', '#4a3423', lambda p: np.min([box(p, (0, 2.25, 1.05), (.012, .26, .03), .004), box(p, (0, 2.25, 1.05), (.18, .012, .03), .004), np.maximum(box(p, (0, 2.25, 1.08), (.24, .32, .06), .01), -box(p, (0, 2.25, 1.08), (.18, .26, .2), .005))], 0), (-.3, 1.9, .98), (.3, 2.6, 1.18), 240, .015)
for i in range(4): a = i * np.pi / 2; q = lambda p, a=a: rot(p, (0, 0, 0), 2, a); S('pale', 'legno', '#5a4230', lambda p: np.min([cap(q(p), (0, 0, 0), (0, 2.25, 0), .055, .035)] + [box(q(p), (.27, .55 + j * .28, 0), (.27, .018, .016), .004) for j in range(7)] + [box(q(p), (.54, 1.4, 0), (.018, .86, .016), .004)], 0), (-2.4, -2.4, -.1), (2.4, 2.4, .1), 380, .021, .3); S('pale', 'tessuto', '#cdbf9e', lambda p: box(q(p), (.29, 1.4, .025), (.25, .83, .012), .004) + .02 * np.sin(q(p)[..., 1] * 11) * 0, (-2.4, -2.4, -.03), (2.4, 2.4, .08), 60, .016, .2)
def willow(): 
    g = rng(40); tp, h = tree_('salice', 40, 2.6, .8, '#6a5a48', False, .2, 8); c = []
    for i in range(46): a = i * 2.4; d = .45 + g.uniform(0, 1.15); y0 = 2.75 - .3 * d; c += [[np.cos(a) * d * (.8 + .2 * t), y0 - t * (1.1 + g.uniform(0, .5)) + .25 * np.sin(t * 3), np.sin(a) * d * (.8 + .2 * t)] for t in np.linspace(0, 1, 9)]
    leaves('salice', np.array(c), ['#7f8f56', '#8d9a5c', '#6d7f4a'], 1150, .15, 41, r=.045, cen=A(0, 1.9, 0))
willow()

# questi li fornisce ora tools/arte/natura.py: le versioni scolpite restano solo in art/modelli/ambiente.glb
NATURA = set('albero_rosso albero_rosso1 albero albero1 albero2 secco secco1 pino pino1 pino2 cipresso cipresso1 salice cespuglio cespuglio1 cespuglio2 erba0 erba1 erba2 felce funghi sassi roccia0 roccia1 roccia2 roccia3 roccia4 roccia5'.split())
# e questi tools/arte/edifici.py
EDIFICI = set('casa_azzurra casa0 casa1 casa2 torre barile botti casse cassa sacchi candelabro candele scaffale carro'.split())
def export():
    out = {}; bpy.ops.wm.read_factory_settings(use_empty=True); tot = 0
    for name, ps in PARTS.items():
        o = 0; V, T, N, C, Q, W = [], [], [], [], [], []
        for v, t, n, c, q, w in ps: V.append(v); T.append(t + o); N.append(n / np.maximum(ln(n), 1e-9)[:, None]); C.append(c); Q.append(q); W.append(w); o += len(v)
        V, T, N, C, Q, W = map(np.concatenate, (V, T, N, C, Q, W)); tot += len(T); out[name] = dict(V=V, N=N, C=np.sqrt(np.clip(C / 1.4, 0, 1)), Q=Q, T=T) | (dict(S=W) if W.any() else {}); m = bpy.data.meshes.new(name); m.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], T.tolist()); m.shade_smooth(); m.normals_split_custom_set_from_vertices(np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1).tolist()); a = m.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel()); a = m.attributes.new('_SLOT', 'FLOAT', 'POINT'); a.data.foreach_set('value', Q.astype(np.float32)); bpy.context.collection.objects.link(bpy.data.objects.new(name, m))
    pack('ambiente', {k: v for k, v in out.items() if k not in NATURA | EDIFICI}); print('triangoli', tot); f = ROOT / 'art/modelli/ambiente.glb'; bpy.ops.export_scene.gltf(filepath=str(f), export_format='GLB', export_attributes=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE', export_animations=False, export_texcoords=False, export_yup=True); print(f.stat().st_size // 1024, 'KB', {k: len(v['T']) for k, v in out.items()})
if __name__ == '__main__': export()
