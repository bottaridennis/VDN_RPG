"""Moduli dei personaggi: volti, capelli, abiti, armature, armi, sullo scheletro del gioco. Uso: python3 tools/arte/personaggi.py [anteprima.png]"""
import sys, math, numpy as np, bpy, bmesh
from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent)); from sdf import *
ROOT = Path(__file__).resolve().parents[2]; rng = np.random.default_rng
HIP, SH, ARM, FORE, LEG, NECK = .68, 1.11, .27, .235, .325, 1.19; SX, LX = .19, .088
BONES = {'hips': (None, (0, HIP, 0)), 'torso': ('hips', (0, .76, 0)), 'head': ('torso', (0, NECK, 0)), 'cape1': ('torso', (0, 1.12, -.1)), 'cape2': ('cape1', (0, .82, -.1)), 'cape3': ('cape2', (0, .52, -.1))}
for s, k in ((1, 'L'), (-1, 'R')): BONES |= {'arm' + k: ('torso', (s * SX, SH, 0)), 'fore' + k: ('arm' + k, (s * SX, SH - ARM, 0)), 'hand' + k: ('fore' + k, (s * SX, SH - ARM - FORE, 0)), 'leg' + k: ('hips', (s * LX, HIP - .02, 0)), 'shin' + k: ('leg' + k, (s * LX, HIP - .02 - LEG, 0)), 'foot' + k: ('shin' + k, (s * LX, .045, 0))}
SLOTS = ['pelle', 'capelli', 'barba', 'occhio', 'iride', 'busto', 'finitura', 'braccia', 'mani', 'gambe', 'stivali', 'cintura', 'veste', 'sopravveste', 'mantello', 'bordo', 'cappuccio', 'scialle', 'acciaio', 'ottone', 'scuro', 'legno', 'cuoio', 'chiaro', 'luce', 'camicia']
MODS = {}  # nome -> [(v, t, n, tint, slot, pesi)]
def W_torso(v): h = ss(.84, .74, v[:, 1]); return {'hips': h, 'torso': 1 - h}
def W_head(v): t = ss(1.215, 1.165, v[:, 1]); return {'torso': t, 'head': 1 - t}
def W_arm(v):
    y = v[:, 1]; s = np.where(v[:, 0] > 0, 'L', 'R'); f = ss(SH - ARM + .035, SH - ARM - .035, y); h = ss(SH - ARM - FORE + .02, SH - ARM - FORE - .02, y); t = ss(SH - .02, SH + .07, y) * .45; d = {}
    for k in 'LR': m = (s == k); d |= {'torso' + k: t * m, 'arm' + k: (1 - f) * (1 - t) * m, 'fore' + k: f * (1 - h) * m, 'hand' + k: h * m}
    d['torso'] = d.pop('torsoL') + d.pop('torsoR'); return d
def W_leg(v):
    y = v[:, 1]; s = v[:, 0] > 0; K = HIP - .02 - LEG; f = ss(K + .04, K - .04, y); h = ss(.075, .035, y); t = ss(HIP - .07, HIP + .05, y); d = {'hips': t}
    for k, m in (('L', s), ('R', ~s)): d |= {'leg' + k: (1 - f) * (1 - t) * m, 'shin' + k: f * (1 - h) * m, 'foot' + k: h * m}
    return d
def W_skirt(v):
    y = v[:, 1]; t = ss(.42, .74, y); s = ss(-.09, .09, v[:, 0]); a = (1 - t) * .8; return {'hips': 1 - a, 'legL': a * s, 'legR': a * (1 - s)}
def W_cape(v):
    y = v[:, 1]; b = ss(-.03, -.085, v[:, 2]); a = ss(1.1, .98, y) * b; c = ss(.92, .7, y); d = ss(.6, .4, y); return {'torso': 1 - a, 'cape1': a * (1 - c), 'cape2': a * c * (1 - d), 'cape3': a * c * d}
only = lambda b: lambda v: {b: np.ones(len(v))}
def put(mod, slot, v, t, n, w, tint=None, a=None):
    c = np.ones((len(v), 3)) if tint is None else tint(v) if callable(tint) else np.broadcast_to(np.asarray(tint, float), (len(v), 3)); c = c * (1 if a is None else a)[..., None] if a is not None else c
    MODS.setdefault(mod, []).append((v, t, n, np.clip(c, 0, 1.6), slot, w(v)))
def decimate(v, t, target):
    if len(t) <= target: return v, t
    m = bpy.data.meshes.new('d'); m.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new('d', m); bpy.context.collection.objects.link(o); q = o.modifiers.new('d', 'DECIMATE'); q.ratio = target / len(t); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); V = np.zeros(len(e.vertices) * 3); e.vertices.foreach_get('co', V); T = np.zeros(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('vertices', T); bpy.data.objects.remove(o); bpy.data.meshes.remove(m); return V.reshape(-1, 3), T.reshape(-1, 3)
def S(mod, slot, f, lo, hi, tris, w, cell=.007, tint=None, occ=None):
    """Scolpisce f, riduce i triangoli e conserva le normali della superficie originale."""
    v, t = mesh(f, lo, hi, cell); v, t = decimate(v, t, tris); n = grad(f, v); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    if (fn * n[t].mean(1)).sum() < 0: t = t[:, ::-1]
    g = (lambda p: np.minimum(f(p), occ(p))) if occ else f; put(mod, slot, v, t, n, w, tint, ao(g, v + n * .002, n))
def S2(mod, slot, f, lo, hi, tris, w, **k):
    """Simmetrico: lato sinistro e destro."""
    S(mod, slot, f, lo, hi, tris, w, **k); v, t, n, c, s, _ = MODS[mod][-1]; r = A(-1, 1, 1); put(mod, slot, v * r, t[:, ::-1], n * r, w, c)
def grid(mod, slot, fn, nu, nv, w, closed=False, tint=None, mask=None, slot2=None, thick=.007):
    """Superficie parametrica a due facce con spessore; `mask(u,v)` assegna le facce al secondo colore."""
    u = np.linspace(0, 1, nu + 1); v = np.linspace(0, 1, nv + 1); Uu, Vv = np.meshgrid(u, v, indexing='ij'); _f = fn; fn = lambda a, b: _f(a, np.clip(b, 1e-6, 1)); P = fn(Uu, Vv); e = 1e-3; du = fn(Uu + e, Vv) - fn(Uu - e, Vv); dv = fn(Uu, Vv + e) - fn(Uu, Vv - e); N = np.cross(du, dv); N /= np.maximum(ln(N), 1e-9)[..., None]
    if (N * (P - P.mean((0, 1)) * A(1, 0, 1) - A(0, 1, 0) * P)).sum() < 0: N = -N
    lap = (np.roll(P, 1, 0) + np.roll(P, -1, 0)) / 2 - P if closed else np.pad((P[2:] + P[:-2]) / 2 - P[1:-1], ((1, 1), (0, 0), (0, 0))); cav = np.clip(1 - np.clip((lap * N).sum(-1) * 26, -.25, .6), .45, 1.25)
    idx = np.arange((nu + 1) * (nv + 1)).reshape(nu + 1, nv + 1); a, b, c, d = idx[:-1, :-1].ravel(), idx[1:, :-1].ravel(), idx[1:, 1:].ravel(), idx[:-1, 1:].ravel(); T = np.stack([np.stack([a, b, c], 1), np.stack([a, c, d], 1)], 1); mu = ((Uu[:-1, :-1] + Uu[1:, 1:]) / 2).ravel(); mv = ((Vv[:-1, :-1] + Vv[1:, 1:]) / 2).ravel(); M = mask(mu, mv) if mask else np.zeros(len(a), bool)
    V, Nn = P.reshape(-1, 3), N.reshape(-1, 3); fnr = np.cross(V[T[:, 0, 1]] - V[T[:, 0, 0]], V[T[:, 0, 2]] - V[T[:, 0, 0]]); 
    if (fnr * Nn[a]).sum() < 0: T = T[:, :, ::-1]
    for side in (1, -1):
        for sel, sl in ((~M, slot), (M, slot2)):
            if not sel.any(): continue
            t = T[sel].reshape(-1, 3); t = t if side > 0 else t[:, ::-1]; q, inv = np.unique(t, return_inverse=True); co = (tint(V[q]) if tint else np.ones((len(q), 3))) * (cav.ravel()[q] if side > 0 else np.full(len(q), .5))[:, None]; put(mod, sl, V[q] + Nn[q] * (thick / 2 * side), inv.reshape(-1, 3), Nn[q] * side, w, co)
def wear(sc=22, a=.22): return lambda v: (1 + a * noise3(v, sc, 3) + a * .6 * noise3(v, sc * 3, 5))[..., None] * np.ones(3)

# --- teste ---
FACE = dict(w=1., jaw=1., chin=1., nose=1., nosew=1., brow=0., eye=1., lip=1., age=0., ear=1., cheek=1., stub=0., fem=0., open=.8)
FACES = {'uomo': {}, 'donna': dict(w=.94, jaw=.84, chin=.86, nose=.86, nosew=.8, eye=1.14, lip=1.3, fem=1, ear=.85, cheek=1.05), 'vecchio': dict(w=.98, jaw=.95, nose=1.18, nosew=1.12, age=1, eye=.9, brow=.3, lip=.8, ear=1.15), 'vecchia': dict(w=.94, jaw=.86, chin=.9, nose=1., nosew=.9, age=.9, eye=.95, lip=.9, fem=1), 'bimba': dict(w=1.04, jaw=.8, chin=.72, nose=.66, nosew=.8, eye=1.35, lip=1., fem=1, cheek=1.15),
  'aldren': dict(w=1.03, jaw=1.08, chin=1.08, nose=1.12, nosew=1.1, brow=.9, eye=.86, age=.55, stub=1, lip=.8, open=.72), 'myros': dict(w=1., jaw=1.05, chin=1.05, nose=.98, brow=.2, eye=1., lip=.95), 'vala': dict(w=.92, jaw=.84, chin=.86, nose=.88, nosew=.78, eye=1.18, lip=1.35, fem=1, ear=.8, cheek=1.12, brow=.35), 'jhoren': dict(w=.94, jaw=.84, chin=.88, nose=1.06, nosew=.95, eye=1.32, lip=1., ear=1.45, cheek=.9, brow=-1.)}
EY, EZ, EX = .124, .0745, .0315
def skull(F):
    w, j = F['w'], F['jaw']
    def f(p):
        q = p - A(0, NECK, 0); m = mir(q); d = U(.035, ell(q, (0, .157, -.013), (.077 * w, .083, .094)), ell(q, (0, .098, .022), (.0585 * w * (.45 + .55 * j), .078, .066)), ell(q, (0, .05, .052), (.034 * j, .026 * F['chin'], .03)))
        d = smin(d, sph(m, (.043 * w, .101, .05), .025 * F['cheek']), .028); d = smin(d, cap(m, (.052 * w * j, .062, .004), (.02, .04, .05), .018, .017), .03)  # zigomi, mandibola
        d = smin(d, cap(m, (0, .1455, .0865), (.047 * w, .1475 - .003 * F['brow'], .067), .0105 - .003 * F['fem'], .009), .016); return d  # arcata
    return f
def head(name):
    F = FACE | FACES[name]; sk = skull(F); nl = .0975 + .0085 * F['nose']; ex = EX * (.97 + .03 * F['w']); re = .0142 * (F['eye'] ** .5)
    def f(p):
        q = p - A(0, NECK, 0); m = mir(q); d = sk(p); d = sub(d, ell(m, (ex + .001, EY + .001, .0985), (.0215, .0135 * F['eye'] ** .5, .0215)), .013)
        lid = smax(sph(m, (ex, EY, EZ), re + .0034), -(np.abs(m[..., 1] - EY + .0008 + (m[..., 0] - ex) * -.10) - .0056 * F['eye'] * F['open'] * np.sqrt(np.clip(1 - ((m[..., 0] - ex) / .0165) ** 2, 0, 1)) + .0), .0018); d = smin(d, lid, .006)
        n = U(.007, cap(q, (0, .142, .0855), (0, .101, nl), .0062 * F['nosew'], .0088 * F['nosew']), sph(q, (0, .0975, nl - .001), .0098 * F['nosew']), sph(m, (.0105 * F['nosew'], .0955, nl - .012), .0072 * F['nosew'])); d = smin(d, n, .011); d = sub(d, ell(m, (.0062 * F['nosew'], .0888, nl - .009), (.0033, .004, .005)), .003)
        d = smin(d, ell(q, (0, .0745, .0862), (.021, .0052 * F['lip'], .0105)), .006); d = smin(d, ell(q, (0, .0655, .0852), (.0175, .0058 * F['lip'], .0105)), .006); d = sub(d, ell(q, (0, .0702, .0985), (.0235, .0013, .009)), .003); d = sub(d, ell(q, (0, .0855, .101), (.0035, .009, .006)), .008)
        e = ell(rot(m, (.077 * F['w'], .118, -.006), 1, -.35), (.078 * F['w'], .118, -.007), (.0085, .0265 * F['ear'], .0165 * F['ear'])); e = sub(e, ell(rot(m, (.077 * F['w'], .118, -.006), 1, -.35), (.088 * F['w'], .12, -.003), (.0075, .018 * F['ear'], .0095 * F['ear'])), .003); d = smin(d, e, .007)
        d = smin(d, cap(q, (0, -.075, -.018), (0, .06, -.012), .047 - .009 * F['fem'], .0435 - .008 * F['fem']), .022); d = smin(d, cap(m, (.012, -.045, .02), (.05, .07, -.018), .008, .01), .02)
        if F['age']: d = d + F['age'] * (.0016 * np.exp(-((q[..., 1] - .185) % .0125 - .006) ** 2 / 6e-6) * ss(.17, .178, q[..., 1]) * ss(.07, .08, q[..., 2]) + .0022 * np.exp(-((np.abs(q[..., 0]) - .026 - (.095 - q[..., 1]) * .35) / .0028) ** 2) * ss(.06, .07, q[..., 1]) * ss(.104, .092, q[..., 1]) * ss(.05, .07, q[..., 2]))
        return d
    def tint(v):
        q = v - A(0, NECK, 0); m = mir(q); c = np.ones((len(v), 3)); g = lambda x, y, z, r: np.exp(-(((m - A(x, y, z)) / r) ** 2).sum(-1))[:, None]; L = np.exp(-((q[:, 0] / .0215) ** 4 + ((q[:, 1] - .070) / .0088) ** 4))[:, None] * (q[:, 2:] > .07)
        c = c * (1 - g(.044, .098, .07, .028) * A(-.06, .13, .14)) * (1 - g(0, .1, .108, .016) * A(-.05, .1, .1)); c = c * (1 - L * (A(.12, .42, .38) if F['fem'] else A(.14, .32, .3))); c = c * (1 - g(ex, EY - .002, .09, .019) * (.2 + .18 * F['age'])); 
        if F['stub']: c = c * (1 - F['stub'] * .42 * (ss(.098, .078, q[:, 1]) * ss(-.02, .02, q[:, 2]) * ss(.0, .03, q[:, 1]))[:, None])
        br = np.exp(-(((m[:, 1] - (.1505 + F['brow'] * -.0035 + (m[:, 0] - ex) * (.12 * F['brow'] + .06) - 9 * (m[:, 0] - ex) ** 2)) / (.0042 - .001 * F['fem'])) ** 2)) * ss(.008, .013, m[:, 0]) * ss(.053, .046, m[:, 0]) * (q[:, 2] > .05); return c * (1 - .86 * br[:, None])
    S('testa_' + name, 'pelle', f, (-.105, NECK - .07, -.12), (.105, NECK + .25, .14), 5200, W_head, cell=.0036, tint=tint)
    e = lambda p: sph(mir(p - A(0, NECK, 0)), (ex, EY, EZ), re); m = 'testa_' + name
    def eye(v): q = v - A(0, NECK, 0); r = np.hypot(np.abs(q[:, 0]) - ex, q[:, 1] - EY); c = np.ones((len(v), 3)) * (.55 + .45 * ss(EY + .009, EY + .002, q[:, 1]))[:, None]; return c
    S2(m, 'occhio', lambda p: sph(p - A(0, NECK, 0), (ex, EY, EZ), re), (ex - .02, NECK + EY - .02, EZ - .02), (ex + .02, NECK + EY + .02, EZ + .02), 130, W_head, cell=.004, tint=eye)
    for r, sl, z in ((.0072 * F['eye'] ** .3, 'iride', .0007), (.0036, 'scuro', .0011)): S2(m, sl, lambda p, r=r, z=z: smax(sph(p - A(0, NECK, 0), (ex, EY, EZ), re + z), np.hypot(p[..., 0] - ex, p[..., 1] - NECK - EY) - r, .0008) if True else 0, (ex - .012, NECK + EY - .012, EZ + .006), (ex + .012, NECK + EY + .012, EZ + .022), 70, W_head, cell=.0016)
for n in FACES: head(n)

# --- capelli e barbe: ciocche ---
def onskull(d, off=.0, c=A(0, .15, -.012), r=A(.079, .087, .096)): d = np.asarray(d, float); d = d / ln(d); return A(0, NECK, 0) + c + d * (r + off)
def cap_hair(q, line=.176, side=.105, th=.008):
    p = q - A(0, NECK, 0); d = ell(p, (0, .157, -.014), (.0785 + th, .085 + th, .096 + th)); z = p[..., 2]; y = p[..., 1]; hl = np.where(z > .03, side + (line - side) * ss(.03, .062, z), np.where(z > -.02, side, side - .055 * ss(-.02, -.07, z))); return smax(d, hl - y, .008)
def locks(mod, L, base, lo, hi, tris, k=.006, slot='capelli', tint=None, cell=.0055, w=W_head):
    def f(p):
        d = base(p) if base else np.full(p.shape[:-1], .05)
        for pts, r in L: d = smin(d, chain(p, pts, r), k)
        return d + .0011 * np.sin(p[..., 0] * 520 + 3 * np.sin(p[..., 1] * 40)) * 1.
    S(mod, slot, f, lo, hi, tris, w, cell=cell, tint=tint or (lambda v: (1 + .3 * noise3(v * A(1, .25, 1), 95, 4))[..., None] * np.ones(3)))
HB = ((-.14, NECK - .02, -.15), (.14, NECK + .32, .15))
def crown(seed, n, lift, length, flow, r0=.013, front=.3):
    r = rng(seed); L = []
    for i in range(n):
        th = r.uniform(0, 2 * np.pi); ph = np.sqrt(r.uniform(0, 1)) * 1.45; d = A(np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)); 
        if d[2] > .72 and d[1] < front: continue
        if d[1] < -.05 or (abs(d[0]) > .75 and d[1] < .12): continue
        p = onskull(d, -.002); g = flow(d, r); g = g / ln(g); l = length * r.uniform(.7, 1.3); P = [p, p + g * l * .5 + d * lift * r.uniform(.6, 1.3), p + g * l + d * lift * .55 * r.uniform(.2, 1.4) + A(0, -.18, 0) * l]; L.append((P, [r0 * r.uniform(.8, 1.2), r0 * .82, r0 * .22]))
    return L
back = lambda d, r: A(d[0] * .7 + r.normal(0, .2), -.35 + d[1] * .1, -.9 + r.normal(0, .15)) + 0
locks('capelli_corti', crown(1, 70, .006, .045, lambda d, r: A(d[0] * .6 + .35, -.2, .5 if d[2] > .2 else -.7) + r.normal(0, .15, 3)), cap_hair, *HB, 2400)
locks('capelli_myros', crown(2, 74, .008, .046, lambda d, r: A(.75 + d[0] * .3, .1 if d[2] > .3 else -.6, .45 if d[2] > .2 else -.45) + r.normal(0, .08, 3), .0125), lambda p: cap_hair(p, .179, .1, .007), *HB, 2400)
locks('capelli_aldren', crown(3, 84, .011, .05, lambda d, r: A(d[0] * .6 + r.normal(0, .35), .15, -.75 if d[2] < .45 else -.45) + r.normal(0, .2, 3), .0115), lambda p: cap_hair(p, .186, .098, .006), *HB, 2600, tint=lambda v: ((1 + .3 * noise3(v, 60, 4)) + 1.1 * ss(NECK + .15, NECK + .1, v[:, 1]) * ss(.04, .06, np.abs(v[:, 0])))[..., None] * np.ones(3))
locks('capelli_spettinati', crown(5, 105, .022, .062, lambda d, r: d * .5 + r.normal(0, .6, 3) + A(0, -.1, .1), .0135), lambda p: cap_hair(p, .178, .1, .011), *HB, 3000)
fr = [([onskull((x, .82, .6), .004), onskull((x * 1.15 + .1, .5, .86), .012), onskull((x * 1.25 + .2, .28 + .1 * ((i * 7) % 3), .97), .008)], [.0145, .012, .003]) for i, x in enumerate(np.linspace(-.5, .42, 9))]
locks('capelli_jhoren', crown(6, 125, .02, .066, lambda d, r: A(d[0] * .8, -.1, d[2] * .7) + r.normal(0, .45, 3), .014) + fr, lambda p: cap_hair(p, .18, .096, .012), *HB, 3400)
def longhair(seed, n, L0, wave, side, spread=1., z0=0.):
    r = rng(seed); out = []
    for i in range(n):
        a = (i / (n - 1) - .5) * 2; th = a * 2.25; d = A(np.sin(th), .28 + .5 * np.cos(a * 1.3) * r.uniform(.5, 1), -np.cos(th) * 1.); d[2] = min(d[2], .42); p = onskull(d, .002); fr = d[2] > 0; ln_ = L0 * r.uniform(.8, 1.12) * (.92 if fr else 1); ph = r.uniform(0, 6.3); P = []; R = []
        for k in range(8):
            t = k / 7; sw = wave * np.sin(t * 7.5 + ph) * t; x = p[0] * (1 + .30 * spread * np.sin(min(t * 2, 1) * 1.57)) + side * t ** 1.6 * .11 + sw * .8; z = min(p[2] - .012 * t, p[2]) - (.028 * ss(0, .5, t) if p[2] < .02 else 0) + sw * .5 - side * .06 * t ** 2 + z0 * t; P.append([x, p[1] - ln_ * t ** 1.08, z]); R.append(.0165 * (1 - .75 * t ** 2) * r.uniform(.9, 1.1))
        out.append((P, R))
    return out
W_long = lambda v: (lambda a: {'head': 1 - a, 'torso': a})(ss(NECK + .06, NECK - .12, v[:, 1]) * .8)
part = crown(8, 40, .004, .055, lambda d, r: A(np.sign(d[0] + .25) * .9, -.5, .1 if d[2] > 0 else -.5) + r.normal(0, .06, 3), .014)
frv = [([onskull((s * .1 - .15, .9, .5), .004), onskull((s * .62 - .05, .55, .72), .009), onskull((s * .97, .05, .45), .008), onskull((s * .98, -.55, .32), .014), onskull((s * .95, -1.3, .3), .02)], [.013, .0155, .015, .012, .004]) for s in (1, -1)]
locks('capelli_vala', longhair(7, 26, .40, .021, -1.1, 1.35) + part + frv, lambda p: cap_hair(p, .181, .085, .011), (-.27, NECK - .3, -.27), (.2, NECK + .3, .15), 4200, w=W_long, cell=.0062)
locks('capelli_lunghi', longhair(9, 24, .32, .01, .1, .8) + part + frv, lambda p: cap_hair(p, .18, .085, .01), (-.2, NECK - .24, -.2), (.2, NECK + .3, .15), 3400, w=W_long, cell=.0062)
bun = [([A(0, NECK + .19, -.105) + A(np.cos(a) * .025, np.sin(a) * .025, 0), A(np.cos(a + 1.2) * .036, NECK + .19 + np.sin(a + 1.2) * .036, -.128), A(np.cos(a + 2.4) * .02, NECK + .19 + np.sin(a + 2.4) * .02, -.15)], [.015, .017, .01]) for a in np.arange(0, 6.28, .9)]
locks('capelli_raccolti', crown(10, 60, .003, .06, lambda d, r: A(-d[0] * .25, .25, -1) + r.normal(0, .05, 3), .013) + bun, lambda p: cap_hair(p, .182, .09, .007), (-.13, NECK, -.19), (.13, NECK + .28, .14), 2600)
def beard(name, n, L0, seed, tris, dens=.0085):
    r = rng(seed); L = []; sk = skull(FACE)
    for i in range(n):
        a = r.uniform(-1, 1); up = r.uniform(0, 1); x = np.sin(a * 1.35) * .056; y = .035 + up * (.034 + .045 * abs(a) ** 2); z = np.cos(a * 1.35) * .083 - .012 + .012 * (1 - up)
        if y > .062 and abs(x) < .021: y = r.uniform(.03, .055)
        p = A(x, NECK + y, z); l = L0 * r.uniform(.6, 1.2) * (1 - .55 * abs(a)); L.append(([p, p + A(x * .12, -.6 * l, .22 * l), p + A(-x * .25, -l, .12 * l)], [dens, dens * .85, dens * .25]))
    for s in (1, -1):
        for k in range(5): p = A(s * (.003 + k * .005), NECK + .0815 - k * .0016, .1015 - k * .0032); L.append(([p, p + A(s * .008, -.005 - k * .001, .001)], [.0042, .0022]))
    locks(name, L, None, (-.09, NECK - .02 - L0, -.03), (.09, NECK + .13, .14), tris, slot='barba', cell=.0045, k=.004)
beard('barba_corta', 105, .017, 21, 1500, .0068); beard('barba_piena', 95, .04, 22, 1500, .0095); beard('barba_lunga', 100, .13, 23, 1900, .011)

# --- busti ---
def body(fem=0, off=0.):
    def f(p):
        m = mir(p); sw = .135 - .024 * fem; d = U(.055, ell(p, (0, .99, -.004), (.13 - .018 * fem, .15, .097 - .008 * fem)), cap(p, (-sw, 1.092, -.012), (sw, 1.092, -.012), .05 - .008 * fem), ell(p, (0, .835, .002), (.112 - .018 * fem, .11, .083 - .01 * fem)), ell(p, (0, .70, -.006), (.128 + .004 * fem, .085, .1)))
        d = smin(d, cap(p, (0, 1.1, -.018), (0, 1.2, -.018), .066 - .012 * fem, .046 - .008 * fem), .04)
        d = smin(d, ell(m, (.05, 1.005, .07), (.045, .043, .04)) if fem else ell(m, (.058, 1.03, .062), (.058, .046, .032)), .03); return d - off
    return f
TB = ((-.235, .60, -.17), (.235, 1.26, .19))
def folds(p, a=.0045, k=0): return a * (np.sin(p[..., 1] * 62 + np.abs(p[..., 0]) * 34 + 2.4 * np.sin(p[..., 0] * 17 + k)) * ss(1.03, .84, p[..., 1]) + .8 * np.sin(p[..., 0] * 48 + p[..., 1] * 15 + k) * ss(.86, 1.0, p[..., 1]))
b0, b1 = body(0, .006), body(1, .006); collar = lambda p, r=.056, y=1.178: tor(p, (0, y, -.014), r, .0125)
clip = lambda f, lo, hi, k=.006: lambda p: smax(smax(f(p), lo - p[..., 1], k), p[..., 1] - hi, k)
S('busto_camicia', 'busto', lambda p: smin(clip(b0, .70, 1.185)(p) - .004 + folds(p), collar(p), .01), *TB, 2600, W_torso)
S('busto_camicia', 'finitura', lambda p: np.maximum(np.maximum(b0(p) - .0085 + folds(p), np.abs(p[..., 0]) - .0125), np.maximum(-p[..., 2], .8 - p[..., 1])), *TB, 260, W_torso, cell=.006)
S('busto_donna', 'busto', lambda p: smin(clip(b1, .70, 1.16)(p) - .003 + folds(p, .0035, 2), collar(p, .05, 1.155), .01), *TB, 2600, W_torso)
S('busto_donna', 'finitura', lambda p: np.maximum(np.maximum(b1(p) - .0075 + folds(p, .0035, 2), np.abs(p[..., 0]) - .014 - .02 * ss(1.03, 1.13, p[..., 1])), np.maximum(-p[..., 2], .8 - p[..., 1])), *TB, 260, W_torso, cell=.006)
def plate(p, w=0):
    d = b0(p) - .014 - .013 * np.exp(-(p[..., 0] / .022) ** 2) * ss(0, .05, p[..., 2]) * ss(1.15, 1.05, p[..., 1]); d = d + .0012 * w * noise3(p, 34, 2); m = mir(p); d = smax(smax(d, .80 + .02 * np.exp(-(p[..., 0] / .1) ** 2) * 0 - p[..., 1], .008), p[..., 1] - 1.135 + .35 * np.maximum(np.abs(p[..., 0]) - .05, 0) * 0, .008); return sub(d, ell(m, (.215, 1.055, 0), (.075, .11, .11)), .008)
for nm, w in (('corazza', 0), ('corazza_usata', 1)):
    S(nm, 'busto', lambda p: plate(p, w), *TB, 2600, W_torso, tint=wear(18, .3 if w else .06))
    S(nm, 'finitura', lambda p: smax(plate(p, w) - .0055, np.minimum(np.minimum(np.abs(p[..., 1] - .811) - .0085, np.abs(p[..., 1] - 1.122) - .009), np.abs(ell(mir(p), (.215, 1.055, 0), (.075, .11, .11)) - .008) - .0075), .003), *TB, 1500, W_torso, cell=.0062, tint=wear(24, .2))
    S(nm, 'scuro', lambda p: clip(b0, .70, 1.17)(p) + folds(p, .003), *TB, 900, W_torso, cell=.009)
    S(nm, 'finitura', lambda p: smax(np.abs(ell(p, (0, 1.16, -.012), (.072 + .0, .075, .073)) ) - .0045, np.abs(p[..., 1] - 1.165) - .026, .004), (-.1, 1.12, -.11), (.1, 1.21, .1), 700, W_torso, cell=.005)
    for i in range(3):
        y = .815 - i * .036; r = .128 + i * .011
        grid(nm, 'busto', lambda u, v, y=y, r=r: np.stack([np.sin(u * 6.2832) * (r + v * .017), y - v * .047 + .012 * np.cos(u * 12.566) * v, np.cos(u * 6.2832) * (r + v * .017) * .80], -1), 32, 2, W_skirt if i > 1 else W_torso, True, wear(20, .3 if w else .05), thick=.009)
    for s in (1, -1):
        grid(nm, 'busto', lambda u, v, s=s: (lambda a, k: np.stack([s * (.083 + np.sin(a) * .078 * k), .725 - v * (.15 + .02 * np.cos(a * 2)), .092 + np.cos(a) * .035 * k + v * .02], -1))((u - .5) * 2.6, 1 - .3 * v ** 3), 10, 7, W_skirt, False, wear(20, .3 if w else .05), lambda u, v: (v > .86) | (u < .1) | (u > .9), 'finitura', .01)
def jacket(p):
    d = b0(p) - .016 + folds(p, .006, 3); m = np.abs(p[..., 0]); d = smax(d, .60 - p[..., 1], .01); return smax(sub(d, np.maximum(m - .030 - .05 * ss(.98, 1.15, p[..., 1]) - .02 * ss(.8, .66, p[..., 1]), -p[..., 2] + .02), .008), p[..., 1] - 1.17, .006)
S('busto_giacca', 'camicia', lambda p: smin(clip(b0, .72, 1.185)(p) + folds(p, .003, 1), collar(p), .01), *TB, 1500, W_torso); S('busto_giacca', 'busto', jacket, (-.24, .57, -.18), (.24, 1.24, .2), 3400, W_torso, tint=wear(16, .16))
S('busto_giacca', 'finitura', lambda p: smax(clip(b0, .765, 1.07)(p) - .0075 + folds(p, .003, 1), np.minimum(np.abs(p[..., 0]) - .062, -p[..., 2] + 99) , .004) if 1 else 0, (-.08, .74, .02), (.08, 1.1, .16), 500, W_torso, cell=.006)
S2('busto_giacca', 'busto', lambda p: smax(np.abs(ell(p, (0, 1.17, -.01), (.082, .05, .08))) - .007, np.maximum(p[..., 1] - 1.2, np.maximum(1.145 - p[..., 1], .02 - p[..., 0])), .004), (.0, 1.13, -.11), (.11, 1.215, .1), 500, W_torso, cell=.0055)
for i in range(4): S('busto_giacca', 'ottone', lambda p, i=i: ell(p, (.044 + .003 * i, .80 + i * .055, .098 + .012 * np.sin(i)), (.006, .006, .004)), (.03, .78, .07), (.07, 1.0, .13), 40, W_torso, cell=.003)
# cintura, borsa
S('cintura', 'cintura', lambda p: smax(b0(p) - .021, np.abs(p[..., 1] - .785 + .12 * p[..., 0] * 0) - .0165, .004), (-.17, .75, -.15), (.17, .82, .15), 700, W_torso, cell=.006); S('cintura_donna', 'cintura', lambda p: smax(b1(p) - .015, np.abs(p[..., 1] - .8) - .0165, .004), (-.17, .765, -.15), (.17, .835, .15), 700, W_torso, cell=.006)
for nm, z, y in (('cintura', .122, .785), ('cintura_donna', .104, .8)): S(nm, 'ottone', lambda p: sub(box(p, (0, y, z), (.024, .02, .007), .005), box(p, (0, y, z), (.0145, .011, .03), .003), .002), (-.03, y - .025, z - .012), (.03, y + .025, z + .012), 220, W_torso, cell=.0032)
S('cintura_doppia', 'cintura', lambda p: smax(b0(p) - .034, np.abs(p[..., 1] - .755 + .20 * p[..., 0]) - .013, .004), (-.19, .69, -.17), (.19, .82, .17), 700, W_torso, cell=.006)
S('borsa', 'cuoio', lambda p: U(.012, ell(p, (-.148, .72, .05), (.03, .042, .042)), box(p, (-.158, .738, .05), (.022, .02, .042), .012)), (-.2, .66, -.01), (-.1, .78, .11), 420, only('hips'), cell=.0055, tint=wear())

# --- braccia (sinistra, poi specchiata) ---
AX = (SX, 0, 0); up = lambda p, r0, r1, y0=SH + .005, y1=SH - ARM: cap(p, (SX - .012, y0, -.004), (SX, y1, 0), r0, r1); lo_ = lambda p, r0, r1, y1=SH - ARM - FORE + .005: cap(p, (SX, SH - ARM, 0), (SX, y1, .002), r0, r1)
AB = ((SX - .11, SH - ARM - FORE - .03, -.12), (SX + .12, SH + .1, .13)); af = lambda p, a=.004: a * (np.sin(p[..., 1] * 95 + p[..., 0] * 40 + 3 * np.sin(p[..., 2] * 30)) * (np.exp(-((p[..., 1] - (SH - ARM)) / .07) ** 2) + .35) + .6 * np.sin(p[..., 1] * 50 - p[..., 2] * 60))
S2('manica', 'braccia', lambda p: clip(lambda q: U(.03, up(q, .061, .049), lo_(q, .047, .036)) + af(q), SH - ARM - FORE + .002, 9)(p), *AB, 1300, W_arm); S2('manica', 'finitura', lambda p: smax(lo_(p, .049, .0415) - .004, np.abs(p[..., 1] - (SH - ARM - FORE + .014)) - .013, .004), *AB, 220, W_arm, cell=.0065)
def wide(p): r = .046 + .062 * ss(SH - ARM + .02, SH - ARM - FORE, p[..., 1]) ** 1.4; q = np.sqrt((p[..., 0] - SX) ** 2 + ((p[..., 2] + .016 * ss(SH - ARM, SH - ARM - FORE, p[..., 1])) / 1.12) ** 2) - r - .006 * np.sin(np.arctan2(p[..., 2], p[..., 0] - SX) * 7) * ss(SH - ARM, SH - ARM - FORE, p[..., 1]); return smin(q * .85, up(p, .055, .046), .03) + af(p, .003)
def hollow(f, y): return lambda p: sub(smax(f(p), y - p[..., 1], .004), np.maximum(f(p) + .012, p[..., 1] - y - .05), .003)
S2('manica_larga', 'braccia', lambda p: smax(hollow(wide, SH - ARM - FORE - .012)(p), p[..., 1] - 1.2, .01), *AB, 1700, W_arm); S2('manica_larga', 'bordo', lambda p: smax(np.abs(wide(p) - .0015) - .005, np.abs(p[..., 1] - (SH - ARM - FORE + .004)) - .0165, .003), *AB, 420, W_arm, cell=.0065)
S2('manica_larga', 'camicia', lambda p: lo_(p, .036, .031), *AB, 200, W_arm, cell=.01)
def pauldron(mod, w):
    for i, (y0, y1, g) in enumerate(((SH - .005, SH + .2, .004), (SH - .036, SH + .002, .0), (SH - .066, SH - .03, -.005))): S2(mod, 'busto', lambda p, y0=y0, y1=y1, g=g, i=i: smax(smax(ell(p, (SX + .012, SH - .012 - .01 * i, 0), (.079 + g, .084 + .03 * i, .09 + g)) + (.001 * noise3(p, 30, 7) if w else 0), y0 - p[..., 1] - .16 * (p[..., 0] - SX) , .006), p[..., 1] - y1, .006), *AB, 480, W_arm, cell=.0062, tint=wear(20, .3 if w else .05))
    S2(mod, 'finitura', lambda p: smax(ell(p, (SX + .012, SH - .012, 0), (.086, .091, .097)), np.abs(p[..., 1] + .16 * (p[..., 0] - SX) - SH + .003) - .0055, .003), *AB, 300, W_arm, cell=.0062)
def vamb(p, w=0): y = p[..., 1]; t = ss(SH - ARM - .02, SH - ARM - FORE + .01, y); r = .0545 - .012 * t + .008 * ss(SH - ARM - .045, SH - ARM - .02, y) + .004 * np.exp(-((y - SH + ARM + FORE - .02) / .012) ** 2); return smax(smax(np.hypot(p[..., 0] - SX, (p[..., 2]) / 1.04) - r - .004 * np.exp(-(p[..., 2] - .05) ** 2 / .0006) * 0, y - (SH - ARM - .022), .005), SH - ARM - FORE + .004 - y, .005)
def couter(p): return U(.008, ell(p, (SX, SH - ARM, -.004), (.054, .05, .058)), ell(p, (SX + .036, SH - ARM, -.012), (.014, .043, .046)), cap(p, (SX, SH - ARM, -.05), (SX, SH - ARM, -.066), .016, .004))
for mod, w in (('braccio_piastre', 0), ('braccio_usato', 1)):
    pauldron(mod, w); S2(mod, 'scuro' if w else 'braccia', lambda p: clip(lambda q: up(q, .056, .048) + (af(q) if w else 0), SH - ARM, SH + .02)(p), *AB, 500, W_arm, cell=.0075, tint=None if w else wear(20, .05)); S2(mod, 'busto', couter, *AB, 600, W_arm, cell=.0062, tint=wear(24, .3 if w else .05)); S2(mod, 'busto', vamb, *AB, 620, W_arm, cell=.0062, tint=wear(24, .32 if w else .05)); S2(mod, 'finitura', lambda p: smax(vamb(p) - .004, np.minimum(np.abs(p[..., 1] - (SH - ARM - .03)) - .006, np.abs(p[..., 1] - (SH - ARM - FORE + .014)) - .007), .002), *AB, 420, W_arm, cell=.006)
S2('bracciale', 'cuoio', lambda p: vamb(p) + .003, *AB, 420, W_arm, cell=.0065, tint=wear()); S2('fascia', 'finitura', lambda p: smax(up(p, .063, .056), np.abs(p[..., 1] - .985) - .03, .005), *AB, 260, W_arm, cell=.007)
HY = SH - ARM - FORE
def hand(p):
    q = p - A(SX, HY, .004); d = U(.012, ell(q, (0, -.036, .004), (.0185, .036, .031)), cap(q, (0, .03, 0), (0, -.01, 0), .0215, .0195))
    for i in range(4): z = .028 - i * .0165; r = .0088 - .0009 * (i == 3); l = [.92, 1, .95, .8][i]; d = smin(d, chain(q, [(0.002, -.06, z * .92), (-.004, -.06 - .026 * l, z), (-.022, -.06 - .036 * l, z), (-.034, -.06 - .024 * l, z)], [r * 1.08, r, r * .92, r * .8], .003), .005)
    return smin(d, chain(q, [(-.004, -.012, .026), (-.014, -.032, .044), (-.026, -.052, .041)], [.0115, .0105, .008], .003), .008)
HBx = ((SX - .06, HY - .13, -.05), (SX + .045, HY + .04, .07)); S2('mani', 'mani', hand, *HBx, 900, W_arm, cell=.0042, tint=lambda v: (1 - .12 * ss(HY - .06, HY - .1, v[:, 1]))[:, None] * A(1, .95, .94)); S2('guanti', 'mani', lambda p: hand(p) - .003, *HBx, 800, W_arm, cell=.0045); S2('guanti', 'cuoio', lambda p: smax(cap(p, (SX, HY + .05, 0), (SX, HY, 0), .047, .031), np.abs(p[..., 1] - HY - .03) - .022, .004), (SX - .06, HY, -.06), (SX + .06, HY + .07, .06), 240, W_arm, cell=.006)

# --- gambe ---
KN = HIP - .02 - LEG; LB = ((LX - .1, -.005, -.12), (LX + .1, .74, .19)); th = lambda p, a, b: cap(p, (LX, HIP - .01, -.003), (LX, KN, .004), a, b); sh = lambda p, a, b: U(.03, cap(p, (LX, KN, .004), (LX, .06, -.006), a, b), ell(p, (LX, KN - .1, -.02), (a * .92, .085, a * .95)))
lf = lambda p, a=.0045: a * (np.sin(p[..., 1] * 88 + p[..., 2] * 45 + 2 * np.sin(p[..., 0] * 40)) * (np.exp(-((p[..., 1] - KN) / .06) ** 2) + .3) + .5 * np.sin(p[..., 1] * 42 + p[..., 0] * 70))
S2('calzoni', 'gambe', lambda p: clip(lambda q: U(.03, th(q, .082, .058), sh(q, .055, .044)) + lf(q), .14, .72)(p), *LB, 1200, W_leg, cell=.0078)
def foot(p, k=0.): d = U(.022, ell(p, (LX, .036, -.022), (.034, .036, .04)), ell(p, (LX + .003, .026, .062), (.038, .029, .064)), cap(p, (LX, .06, -.01), (LX + .002, .042, .045), .036, .027), cap(p, (LX, .14, -.008), (LX, .05, -.01), .042, .036)); return smax(d - k, .002 - p[..., 1], .004)
sole = lambda p: smax(foot(p, .005), p[..., 1] - .014, .002)
S2('stivali', 'stivali', lambda p: clip(lambda q: smin(foot(q), sh(q, .058, .047) + lf(q, .003), .02), 0, .27)(p), *LB, 1200, W_leg, cell=.0072, tint=wear(20, .2)); S2('stivali', 'finitura', lambda p: smax(sh(p, .0635, .053), np.abs(p[..., 1] - .262) - .0145, .005), *LB, 260, W_leg, cell=.0075); S2('stivali', 'scuro', sole, *LB, 220, W_leg, cell=.006)
S2('scarpe', 'stivali', lambda p: clip(foot, 0, .105)(p), *LB, 700, W_leg, cell=.0065, tint=wear(20, .2)); S2('scarpe', 'scuro', sole, *LB, 200, W_leg, cell=.006)
knee = lambda p: U(.008, ell(p, (LX, KN + .003, .016), (.057, .056, .057)), ell(p, (LX + .045, KN, .004), (.013, .046, .044)), ell(p, (LX, KN + .002, .066), (.012, .045, .014)))
greave = lambda p: smax(smax(sh(p, .0585, .047) - .004 - .006 * np.exp(-((p[..., 0] - LX) / .012) ** 2) * (p[..., 2] > 0), p[..., 1] - KN + .05, .006), .085 - p[..., 1], .006)
def sab(p): return foot(p, .005) - .0035 * np.maximum(0, np.sin((p[..., 2] + .02) * 150)) * ss(.0, .03, p[..., 2]) * ss(.02, .04, p[..., 1])
for mod, w in (('schinieri', 0), ('schinieri_usati', 1)):
    S2(mod, 'gambe', lambda p: clip(lambda q: th(q, .08, .058) + (lf(q) if w else 0), KN - .02, .72)(p), *LB, 700, W_leg, cell=.0085)
    if not w: S2(mod, 'busto', lambda p: smax(smax(th(p, .084, .063), p[..., 1] - .60, .006), KN + .035 - p[..., 1], .006), *LB, 500, W_leg, cell=.0075, tint=wear(20, .05))
    S2(mod, 'busto', knee, *LB, 560, W_leg, cell=.0068, tint=wear(22, .32 if w else .05)); S2(mod, 'busto', greave, *LB, 620, W_leg, cell=.0072, tint=wear(22, .32 if w else .05)); S2(mod, 'finitura', lambda p: smax(greave(p) - .004, np.minimum(np.abs(p[..., 1] - KN + .06) - .008, np.abs(p[..., 1] - .097) - .008), .003), *LB, 380, W_leg, cell=.007)
    if w: S2(mod, 'stivali', lambda p: clip(lambda q: foot(q) + .002 * noise3(q, 40, 1), 0, .13)(p), *LB, 700, W_leg, cell=.0065, tint=wear(20, .2)); S2(mod, 'scuro', sole, *LB, 200, W_leg, cell=.006)
    else: S2(mod, 'busto', sab, *LB, 900, W_leg, cell=.006, tint=wear(22, .05))

# --- vesti e mantelli ---
tau = 2 * np.pi
def skirt(y0, y1, r0, r1, n, amp, k=0., zf=.86, open_=0.):
    def f(u, v):
        a = u * tau; r = r0 + (r1 - r0) * v ** .85; fo = np.sin(a * n + 1.1 * np.sin(a * 2 + k) + k) ; fo = np.sign(fo) * np.abs(fo) ** .75; r = r + amp * v ** 1.1 * fo + amp * .5 * v * np.sin(a * 3 + k * 2); return np.stack([np.sin(a) * r, y0 + (y1 - y0) * v + .008 * np.sin(a * n * 2 + k) * v ** 3, np.cos(a) * r * zf + .01 * v], -1)
    return f
fr_ = lambda u: np.minimum(u, 1 - u)
def vine(u, v, k=1.): x = fr_(u) * 34; return (v > .915) | ((x < 1.5) & (x > .95)) | ((np.abs(np.sin(u * tau * 9) * .035 + .865 - v) < .009) & (v > .8)) | ((((u * 18) % 1 - .5) ** 2 * 1.2 + ((v - .845) * 9) ** 2 < .035)) | ((np.abs(x - .45 - .28 * np.sin(v * 46)) < .11) & (v > .1))
grid('gonna_lunga', 'veste', skirt(.80, .055, .112, .285, 11, .02, .5), 108, 34, W_skirt, True, mask=lambda u, v: (v > .94) | (fr_(u) < .012), slot2='bordo')
grid('gonna_vala', 'veste', skirt(.815, .075, .104, .30, 10, .026, 1.3), 150, 44, W_skirt, True, mask=vine, slot2='bordo')
grid('gonna_corta', 'busto', skirt(.80, .52, .128, .185, 9, .013, 2.), 72, 9, W_skirt, True, mask=lambda u, v: v > .9, slot2='finitura')
grid('gonna_piastre', 'sopravveste', skirt(.79, .52, .108, .168, 9, .011, 2.), 72, 9, W_skirt, True, mask=lambda u, v: v > .93, slot2='sopravveste')
grid('sopravveste', 'sopravveste', skirt(.80, .40, .134, .20, 8, .016, .8), 80, 13, W_skirt, True, mask=lambda u, v: (v > .93), slot2='bordo')
S('sopravveste', 'sopravveste', lambda p: smax(plate(p) - .0075 + folds(p, .003), np.maximum(np.abs(p[..., 0]) - .088, np.maximum(.79 - p[..., 1], p[..., 1] - 1.11)), .006), *TB, 1100, W_torso)
S('croce', 'finitura', lambda p: smax(plate(p) - .0115 + folds(p, .003), np.minimum(np.maximum(np.abs(p[..., 0]) - .014, np.abs(p[..., 1] - .98) - .085), np.maximum(np.abs(p[..., 0]) - .055, np.abs(p[..., 1] - 1.01) - .014)) if 1 else 0, .003) * 1., (-.1, .86, .03), (.1, 1.1, .2), 420, W_torso, cell=.006)
S('grembiule', 'chiaro', lambda p: smax(b0(p) - .0125 + folds(p, .003), np.maximum(np.abs(p[..., 0]) - .085, np.maximum(-p[..., 2], np.maximum(.78 - p[..., 1], p[..., 1] - 1.06))), .004), *TB, 500, W_torso); grid('grembiule', 'chiaro', lambda u, v: skirt(.80, .3, .125, .235, 11, .012, .5)((u - .5) * .36, v), 24, 14, W_skirt)
def cloak(front, y1, r1, amp, k, torn=0.):
    """Mantello sulle spalle: `front` quanto si chiude davanti (0..1)."""
    def f(u, v):
        s = (u - .5) * 2; ang = np.pi + s * (np.pi * (.60 + .36 * front) - .42 * ss(.25, .8, v) * (1 - .1 * front)); t = v; y = 1.165 - .06 * np.sin(np.clip(t / .16, 0, 1) * 1.57) - (1.105 - y1) * np.clip((t - .1) / .9, 0, 1); r = .066 + .148 * np.sin(np.clip(t / .2, 0, 1) * 1.57) + (r1 - .214) * ss(.2, 1, t) * 1.; zf = .62 + .12 * ss(.1, 1, t); fo = np.sin(ang * 9 + 1.4 * np.sin(ang * 2 + k) + k); r = r + amp * ss(.12, .9, t) * np.sign(fo) * np.abs(fo) ** .8 + .006 * np.sin(ang * 5 + t * 6)
        if torn: y = y + torn * ss(.86, 1, t) * (.5 + .5 * np.sin(ang * 31) * np.sin(ang * 13 + 2)) * .16
        return np.stack([np.sin(ang) * r, y, np.cos(ang) * r * zf - .012 - .02 * ss(.3, 1, t)], -1)
    return f
edge = lambda u, v: (v > .965) | (u < .02) | (u > .98); ornate = lambda u, v: (v > .95) | (u < .022) | (u > .978) | ((np.abs(.905 + .02 * np.sin(u * 95) - v) < .0075))
grid('mantello', 'mantello', cloak(.12, .14, .30, .022, .4), 78, 30, W_cape, mask=edge, slot2='bordo'); grid('mantello_lacero', 'mantello', cloak(.3, .13, .31, .026, 1.1, 1.), 96, 34, W_cape, tint=wear(12, .2)); grid('mantello_vala', 'mantello', cloak(.1, .16, .34, .028, 2.), 110, 38, W_cape, mask=ornate, slot2='bordo')
def mantle(y1, r1, amp, k, gap=0.):
    def f(u, v): a = np.pi + (u - .5) * (tau - gap * ss(.1, 1, v)); r = .062 + (r1 - .062) * np.sin(np.clip(v * 1.2, 0, 1) * 1.57); y = 1.19 - (1.19 - y1) * (.25 * v + .75 * v ** 2.1); fo = np.sin(a * 8 + 1.2 * np.sin(a * 3 + k)); r = r + amp * v * fo; return np.stack([np.sin(a) * r * (1 + .06 * v), y - .012 * v * np.cos(a * 2 + k), np.cos(a) * r * .70 - .008], -1)
    return f
grid('mantella_corta', 'cappuccio', mantle(1.07, .2, .007, .6, 1.9), 60, 10, W_torso, tint=wear(12, .15)); grid('mantella', 'cappuccio', mantle(1.0, .243, .008, .6), 72, 12, W_torso, True, tint=wear(12, .15)); grid('mantella_vala', 'mantello', mantle(1.0, .236, .007, 1.4, .8), 96, 16, W_torso, mask=lambda u, v: (v > .93) | (u < .02) | (u > .98) | (np.abs(.845 + .03 * np.sin(u * 82) - v) < .016), slot2='bordo')
S('mantella_vala', 'ottone', lambda p: U(.004, ell(p, (0, 1.145, .062), (.017, .015, .009)), ell(p, (.016, 1.142, .058), (.011, .006, .006)), ell(p, (-.016, 1.142, .058), (.011, .006, .006))), (-.04, 1.12, .04), (.04, 1.17, .08), 160, W_torso, cell=.0035)
def cowl(p): m = mir(p); return U(.022, tor(p * A(1, 1, 1.12), (0, 1.175, -.028), .072, .0225), ell(p, (0, 1.145, -.085), (.075, .05, .042)), cap(m, (.03, 1.165, .048), (.07, 1.185, 0), .017, .024)) + .003 * np.sin(p[..., 1] * 130 + np.arctan2(p[..., 2], p[..., 0]) * 4)
S('cappuccio_giu', 'cappuccio', cowl, (-.13, 1.06, -.16), (.13, 1.24, .1), 1200, W_torso, cell=.0062, tint=wear(14, .15)); S('cappuccio_mantello', 'mantello', cowl, (-.13, 1.06, -.16), (.13, 1.24, .1), 1200, W_torso, cell=.0062)
def shawl(p): return smax(np.abs(b0(p) - .018 + folds(p, .004)) - .009, np.maximum(1.0 + .5 * np.abs(p[..., 0]) * (p[..., 2] > 0) - .09 * (p[..., 2] > 0) * (np.abs(p[..., 0]) < .05) - p[..., 1], p[..., 1] - 1.17), .008)
S('scialle', 'scialle', shawl, (-.24, .88, -.18), (.24, 1.22, .19), 1300, W_torso)

# --- copricapi, occhiali, zaino ---
G = lambda p: p - A(0, NECK, 0)
def helm(p): q = G(p); d = ell(q, (0, .15, -.006), (.099, .118, .113)); d = d - .006 * np.exp(-(q[..., 0] / .009) ** 2) * (q[..., 1] > .12); d = smax(d, .03 - q[..., 1] + .05 * ss(0, .08, q[..., 2]) , .004); face = np.maximum(np.minimum(np.abs(q[..., 0]) - .0135, np.maximum(np.abs(q[..., 1] - .128) - .0165, np.abs(q[..., 0]) - .058)), np.maximum(-q[..., 2], np.maximum(q[..., 1] - .1445, -9 - q[..., 1]))); return sub(sub(d, face, .003), ell(q, (0, .148, -.006), (.09, .11, .104)), .002)
S('elmo', 'acciaio', helm, (-.115, NECK, -.135), (.115, NECK + .29, .125), 2200, W_head, cell=.0052, tint=wear(20, .22)); S('elmo', 'ottone', lambda p: smax(ell(G(p), (0, .15, -.006), (.1035, .1225, .1175)), np.abs(G(p)[..., 1] - .162) - .006, .002), (-.115, NECK + .1, -.135), (.115, NECK + .2, .125), 420, W_head, cell=.0055)
def great(p): q = G(p); a = np.arctan2(q[..., 0], q[..., 2]); r = .101 + .006 * np.cos(a * 2); d = np.maximum(np.hypot(q[..., 0], q[..., 2] * .9) - r - .010 * np.exp(-(q[..., 0] / .012) ** 2) * (q[..., 2] > 0), np.maximum(-.012 - q[..., 1], q[..., 1] - .2)); d = smin(d, ell(q, (0, .2, 0), (.099, .06, .108)), .008); d = sub(d, box(mir(q), (.036, .137, .12), (.027, .0045, .04), .002), .002)
d_ = None
def great(p):
    q = G(p); d = np.maximum(np.hypot(q[..., 0], q[..., 2] * .9) - .101 - .010 * np.exp(-(q[..., 0] / .012) ** 2) * (q[..., 2] > 0), np.maximum(-.012 - q[..., 1], q[..., 1] - .2)); d = smin(d, ell(q, (0, .2, 0), (.099, .06, .108)), .008); d = sub(d, box(mir(q), (.036, .137, .12), (.027, .0045, .04), .002), .002)
    for i in range(3): d = sub(d, sph(mir(q), (.03 + .0 * i, .09 - i * .02, .112), .004), .001)
    return d + .0012 * noise3(p, 30, 2)
S('elmo_chiuso', 'busto', great, (-.12, NECK - .03, -.13), (.12, NECK + .28, .14), 2200, W_head, cell=.0052, tint=wear(18, .3)); S('elmo_chiuso', 'finitura', lambda p: np.minimum(np.maximum(great(p) - .004, np.abs(G(p)[..., 1] - .165) - .007), np.maximum(great(p) - .004, np.maximum(np.abs(G(p)[..., 0]) - .008, -G(p)[..., 2]))), (-.12, NECK - .03, -.13), (.12, NECK + .28, .15), 700, W_head, cell=.0055)
def mask_(p): q = G(p); d = ell(q, (0, .125, .0), (.098, .145, .112)); d = d - .008 * np.exp(-(q[..., 0] / .010) ** 2) * (q[..., 2] > 0) * ss(.05, .1, q[..., 1]); return smax(d, -.01 - q[..., 1], .006)
S('maschera', 'busto', mask_, (-.12, NECK - .03, -.13), (.12, NECK + .29, .14), 1500, W_head, cell=.006, tint=wear(18, .25)); S('maschera', 'scuro', lambda p: ell(G(p), (0, .078, .1), (.022, .026, .022)), (-.04, NECK + .04, .07), (.04, NECK + .12, .14), 220, W_head, cell=.005); S('maschera', 'ottone', lambda p: np.min([box(G(p), (0, .062 + i * .008, .121), (.018, .0014, .004), .001) for i in range(5)], 0), (-.03, NECK + .05, .11), (.03, NECK + .11, .13), 260, W_head, cell=.0028)
def hat(p): q = rot(G(p), (0, .2, 0), 0, -.1); r = np.hypot(q[..., 0], q[..., 2]); brim = np.abs(q[..., 1] - .186 + .55 * np.maximum(r - .1, 0) ** 1.4 - .012 * np.sin(np.arctan2(q[..., 2], q[..., 0]) * 2 + .5)) - .006; brim = smax(brim * .8, r - .195, .006); crown_ = smax(ell(q, (0, .2, -.004), (.102, .095, .108)), .18 - q[..., 1], .006); return smin(crown_, brim, .012) + .003 * noise3(p, 28, 3)
S('cappello', 'cuoio', hat, (-.21, NECK + .08, -.21), (.21, NECK + .33, .21), 1700, W_head, cell=.0068, tint=wear(16, .22)); S('cappello', 'scuro', lambda p: smax(hat(p) - .004, np.maximum(np.abs(rot(G(p), (0, .2, 0), 0, -.1)[..., 1] - .206) - .009, np.hypot(p[..., 0], p[..., 2]) - .115), .002), (-.13, NECK + .16, -.13), (.13, NECK + .25, .13), 300, W_head, cell=.006)
def tube(mod, slot, pts, r, w, n=6, tint=None):
    pts = np.asarray(pts, float); d = np.gradient(pts, axis=0); d /= ln(d)[:, None]; ref = A(.31, .93, .17); a = np.cross(d, ref); a /= ln(a)[:, None]; b = np.cross(d, a); th_ = np.arange(n) / n * tau; r = np.broadcast_to(r, (len(pts),)); N = np.cos(th_)[None, :, None] * a[:, None] + np.sin(th_)[None, :, None] * b[:, None]; V = pts[:, None] + N * r[:, None, None]; m = len(pts); i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing='ij'); k = (j + 1) % n; q = [i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j]; q = [x.ravel() for x in q]; put(mod, slot, V.reshape(-1, 3), np.concatenate([np.stack([q[0], q[2], q[1]], 1), np.stack([q[0], q[3], q[2]], 1)]), N.reshape(-1, 3), w, tint)
for mod, sl in (('occhiali', 'scuro'), ('lenti', 'ottone')):
    for s in (1, -1): a = np.linspace(0, tau, 21); tube(mod, sl, np.stack([s * .0315 + np.cos(a) * .0205, NECK + .1225 + np.sin(a) * .0205, np.full(21, .1035) - .006 * np.abs(np.cos(a)) * (np.cos(a) * s > 0)], 1), .0017, W_head, 5); tube(mod, sl, [(s * .052, NECK + .126, .098), (s * .073, NECK + .13, .06), (s * .083, NECK + .13, .0), (s * .083, NECK + .118, -.012)], .0016, W_head, 4)
    tube(mod, sl, [(-.011, NECK + .125, .105), (0, NECK + .1285, .109), (.011, NECK + .125, .105)], .0017, W_head, 5)
S('benda', 'scuro', lambda p: np.minimum(ell(G(p), (-.0315, .124, .0915), (.021, .0185, .009)), smax(np.abs(skull(FACE)(p) - .011) - .002, np.abs(G(p)[..., 1] - .14 - .5 * G(p)[..., 0]) - .0045, .001)), (-.1, NECK + .06, -.12), (.1, NECK + .23, .12), 420, W_head, cell=.005)
def pack(p): d = U(.014, box(p, (0, .96, -.205), (.135, .165, .075), .045), box(p, (0, 1.09, -.21), (.14, .055, .085), .035), box(mir(p), (.14, .9, -.2), (.03, .06, .05), .022)); return d + .005 * noise3(p, 15, 2) + .003 * np.sin(p[..., 1] * 60 + p[..., 0] * 20)
S('zaino', 'cuoio', pack, (-.2, .76, -.32), (.2, 1.18, -.09), 2200, W_torso, cell=.0085, tint=wear(12, .22)); S('zaino', 'finitura', lambda p: smax(np.hypot(p[..., 1] - 1.185, p[..., 2] + .2) - .062 - .004 * np.sin(np.arctan2(p[..., 1] - 1.185, p[..., 2] + .2) * 2 - np.hypot(p[..., 1] - 1.185, p[..., 2] + .2) * 260), np.abs(p[..., 0]) - .205, .014) + .003 * noise3(p, 22, 4), (-.23, 1.1, -.29), (.23, 1.27, -.11), 1200, W_torso, cell=.0085, tint=wear(14, .2)); S2('zaino', 'cintura', lambda p: smax(b0(p) - .03, np.maximum(np.abs(p[..., 0] - .098 + .1 * (p[..., 1] - 1.)) - .0145, .84 - p[..., 1]), .004), (.06, .82, -.16), (.14, 1.2, .18), 420, W_torso, cell=.007)
for x in (.09, -.09): S('zaino', 'cintura', lambda p, x=x: smax(np.hypot(p[..., 1] - 1.185, p[..., 2] + .2) - .07, np.abs(p[..., 0] - x) - .009, .002), (x - .015, 1.1, -.29), (x + .015, 1.27, -.11), 160, W_torso, cell=.0062)

# --- armi e oggetti (origine nell'impugnatura, asse Y) ---
w0 = only('hips')
def blade(L, W0, th=.0075): return lambda p: (lambda y, w: smax(np.abs(p[..., 0]) / np.maximum(w, 1e-3) * th + np.abs(p[..., 2]) - th, np.maximum(.1 - y, y - L), .001) * .75)(p[..., 1], W0 * (1 - .28 * (p[..., 1] - .1) / L) * np.sqrt(np.clip((L - p[..., 1]) / .09, 0, 1)))
for nm, L, W0, gw in (('spada', .80, .0235, .1), ('spadone', 1.0, .027, .125), ('pugnale', .30, .014, .038)):
    z = .1 if nm != 'pugnale' else .1; S(nm, 'acciaio', lambda p: sub(blade(L, W0)(p), box(p, (0, .1 + L * .28, .0095), (.0035, L * .28, .004), .001), .001), (-.035, .08, -.012), (.035, L + .01, .012), 520, w0, cell=.0042 if nm != 'spadone' else .0046, tint=wear(30, .12))
    S(nm, 'ottone', lambda p: U(.006, cap(mir(p), (0, .09, 0), (gw, .098 + (.012 if nm != 'spadone' else -.02), 0), .0115, .008), sph(mir(p), (gw, .1 + (.012 if nm != 'spadone' else -.02), 0), .0105)), (-.15, .05, -.02), (.15, .13, .02), 420, w0, cell=.0048); S(nm, 'cuoio', lambda p: cap(p, (0, .08, 0), (0, -.075, 0), .0135, .0125) + .0016 * np.sin(p[..., 1] * 480), (-.02, -.09, -.02), (.02, .095, .02), 260, w0, cell=.004); S(nm, 'ottone', lambda p: U(.004, ell(p, (0, -.093, 0), (.021, .02, .014)), sph(p, (0, -.112, 0), .007)), (-.03, -.125, -.02), (.03, -.065, .02), 200, w0, cell=.004)
def staff(p):
    P = [(0, -.72, 0), (.012, -.45, .006), (-.010, -.15, -.004), (.010, .15, .006), (-.006, .45, 0), (.012, .62, .004)]; d = chain(p, P, [.012, .0155, .0175, .019, .021, .0235], .01); a = np.linspace(0, 1, 15); C = [(.055 * np.cos(-2.6 + 0) * 0 + .012 + (-.085 * (1 - .62 * t)) * (np.sin(t * 7.6)) - .03 * t * 0 + .0, .72 + .10 * 0 - .095 * (1 - .62 * t) * np.cos(t * 7.6) + .015, .004 * np.sin(t * 9)) for t in a]; d = smin(d, chain(p, [(.012, .62, .004)] + C, [.0235] + list(.0215 - .011 * a), .008), .008)
    for t, l in ((.12, .05), (.3, .055), (.45, .045), (.62, .035)): c = np.array(C[int(t * 14)]); o = c - A(.012, .735, 0); o = o / ln(o); d = smin(d, cap(p, c, c + o * l + A(0, .012, 0), .012, .002), .008)
    return d + .0026 * np.sin(np.arctan2(p[..., 2], p[..., 0]) * 5 + p[..., 1] * 26) + .002 * noise3(p, 45, 3)
S('bastone', 'legno', staff, (-.16, -.75, -.05), (.16, .93, .05), 2200, w0, cell=.0058, tint=wear(30, .28)); S('bastone', 'luce', lambda p: ell(p, (.018, .742, 0), (.015, .02, .015)), (-.01, .71, -.02), (.05, .77, .02), 120, w0, cell=.005)
S('bastone_pastore', 'legno', lambda p: chain(p, [(0, -.7, 0), (.015, -.2, 0), (-.01, .3, 0), (.0, .6, 0), (.03, .72, 0), (.09, .75, 0), (.135, .70, 0), (.13, .64, 0)], [.013, .016, .016, .017, .017, .016, .014, .010], .01) + .0018 * noise3(p, 40, 3), (-.05, -.73, -.04), (.17, .79, .04), 900, w0, cell=.0065, tint=wear(30, .25))
S('mazza', 'legno', lambda p: cap(p, (0, -.12, 0), (0, .36, 0), .013, .012), (-.02, -.14, -.02), (.02, .38, .02), 160, w0, cell=.006); S('mazza', 'acciaio', lambda p: U(.004, cap(p, (0, .34, 0), (0, .47, 0), .021, .016), *[ell(rot(p, (0, 0, 0), 1, i * 1.047), (.03, .405, 0), (.028, .05, .006)) for i in range(6)]), (-.07, .32, -.07), (.07, .5, .07), 900, w0, cell=.005, tint=wear())
S('lancia', 'legno', lambda p: cap(p, (0, -.68, 0), (0, 1.08, 0), .0135, .012) + .001 * noise3(p, 40, 1), (-.02, -.7, -.02), (.02, 1.1, .02), 260, w0, cell=.0085, tint=wear(20, .2)); S('lancia', 'acciaio', lambda p: np.minimum(smax(np.abs(p[..., 0]) / 3.6 + np.abs(p[..., 2]) - .0085 * np.sqrt(np.clip((1.34 - p[..., 1]) / .2, 0, 1)) * ss(1.09, 1.15, p[..., 1]), np.maximum(1.09 - p[..., 1], p[..., 1] - 1.34), .001) * .7, cap(p, (0, 1.02, 0), (0, 1.13, 0), .019, .009)), (-.045, .99, -.025), (.045, 1.35, .025), 520, w0, cell=.0045, tint=wear())
S('arco', 'legno', lambda p: chain(p, [(0, -.6, -.1), (0, -.55, -.12), (0, -.3, .02), (0, 0, .055), (0, .3, .02), (0, .55, -.12), (0, .6, -.1)], [.006, .008, .013, .0165, .013, .008, .006], .02), (-.03, -.62, -.15), (.03, .62, .09), 700, w0, cell=.0065, tint=wear(30, .2)); tube('arco', 'chiaro', [(0, -.55, -.118), (0, 0, -.118), (0, .55, -.118)], .0015, w0, 4)
S('libro', 'cuoio', lambda p: sub(box(p, (0, 0, 0), (.085, .115, .022), .006), box(p, (.012, 0, 0), (.085, .108, .0145), .002), .001), (-.1, -.13, -.03), (.1, .13, .03), 420, w0, cell=.006, tint=wear()); S('libro', 'chiaro', lambda p: box(p, (0, 0, 0), (.078, .107, .0148), .002), (-.1, -.13, -.03), (.1, .13, .03), 160, w0, cell=.007)

# --- esportazione: una rete per modulo con pezzi per colore, più una versione leggera ---
def export():
    bpy.ops.wm.read_factory_settings(use_empty=True); arm = bpy.data.armatures.new('scheletro'); rig = bpy.data.objects.new('scheletro', arm); bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); Z = lambda q: (q[0], -q[2], q[1])
    for n, (par, at) in BONES.items(): b = arm.edit_bones.new(n); b.head = Z(at); b.tail = Z((at[0], at[1] + .08, at[2])); b.roll = 0; b.parent = arm.edit_bones[par] if par else None
    bpy.ops.object.mode_set(mode='OBJECT'); tot = 0; packed = {}
    for name, parts in MODS.items():
        for lod in (0, 1):
            Vs, Ts, Ns, Cs, Ss, Ws = [], [], [], [], [], {b: [] for b in BONES}; o = 0
            for v, t, n, c, sl, w in parts:
                if lod and len(t) > 60:
                    v2, t2 = decimate(v, t, max(24, int(len(t) * .24))); from scipy.spatial import cKDTree; i = cKDTree(v).query(v2)[1]; v, t, n, c, w = v2, t2, n[i], c[i], {k: q[i] for k, q in w.items()}
                Vs.append(v); Ts.append(t + o); Ns.append(n); Cs.append(np.concatenate([c / 1.6, np.ones((len(v), 1))], 1)); Ss.append(np.full(len(v), SLOTS.index(sl), np.float32)); o += len(v)
                for b in BONES: Ws[b].append(np.broadcast_to(w.get(b, 0.), (len(v),)))
            V, T, N, C, Q = map(np.concatenate, (Vs, Ts, Ns, Cs, Ss)); tot += len(T) * (lod == 0); m = bpy.data.meshes.new(name + ('_b' if lod else '')); m.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], T.tolist()); m.shade_smooth(); m.normals_split_custom_set_from_vertices(np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1).tolist()); a = m.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.astype(np.float32).ravel()); a = m.attributes.new('_SLOT', 'FLOAT', 'POINT'); a.data.foreach_set('value', Q)
            ob = bpy.data.objects.new(m.name, m); bpy.context.collection.objects.link(ob); ob.parent = rig; ob.modifiers.new('a', 'ARMATURE').object = rig; W = np.stack([np.concatenate(Ws[b]) for b in BONES], 1); W = W / W.sum(1, keepdims=True); top = np.argsort(-W, 1)[:, :4]; tw = np.take_along_axis(W, top, 1); tw /= tw.sum(1, keepdims=True); packed[name + ('_b' if lod else '')] = dict(V=V, N=N, C=C[:, :3], Q=Q, T=T, J=top, W=tw)
            for k, b in enumerate(BONES):
                g = ob.vertex_groups.new(name=b); idx = np.nonzero(W[:, k] > .004)[0]
                for i in idx: g.add([int(i)], float(W[i, k]), 'REPLACE')
    from pack import pack; pack('personaggi', packed, dict(ossa=[[n, p, list(a)] for n, (p, a) in BONES.items()], slot=SLOTS), ROOT / 'art/modelli/moduli.bin'); print('moduli', len(MODS), 'triangoli', tot); out = ROOT / 'art/modelli/personaggi.glb'; bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_attributes=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='NONE', export_animations=False, export_texcoords=False, export_yup=True, export_skins=True); print(out.stat().st_size // 1024, 'KB')
if __name__ == '__main__': export()
