"""Case, torre, recinti e arredi montati con i moduli del «Medieval Village MegaKit» e del «Fantasy Props MegaKit» di Quaternius (CC0), riportati alla scala, al peso e ai colori del gioco.
Uso: python3 -I tools/arte/edifici.py <cartella glTF del villaggio> <cartella glTF degli oggetti> [filtro]   →  src/assets/arte/edifici.bin, art/texture/ed_colore.webp, art/texture/ed_rilievo.webp"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np; from PIL import Image; from functools import lru_cache
from gltf import Gltf, quat; from pacchetti import riduci, lin; from pack import pack
ROOT = Path(__file__).resolve().parents[2]; A = np.array; L = 512; LUM = A([.2126, .7152, .0722])
norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); hexl = lambda h: lin(A([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.); enc = lambda c: np.sqrt(np.clip(c / 1.4, 0, 1)); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055)
# strati di pittura 80+n: (file del colore, normale, rugosità, saturazione, luce, contrasto)
STRATI = [('T_WoodTrim', 'v', .5, 1.32, .95), ('T_Plaster', 'v', .55, 1.22, 1.2), ('T_RockTrim', 'v', .45, 1.3, 1.1), ('T_UnevenBrick', 'v', .4, 1.36, 1.1), ('T_RoundTiles', 'v', .22, 1.9, 1.05), ('T_Brick', 'v', .45, 1.05, 1.1), ('T_MetalOrnaments', 'v', .3, .6, 1.1), ('T_Trim_Furniture', 'o', .52, .85, 1.1), ('T_Trim_Metal', 'o', .35, .6, 1.1), ('T_Trim_Props', 'o', .6, 1., 1.05), ('T_Trim_Cloth', 'o', .5, 1., 1.05)]
LEGNO, INTONACO, BLOCCHI, SASSI, TEGOLE, MATTONI, FERRO, MOBILI, METALLO, OGGETTI, STOFFA = range(80, 91); EDERA, LISCIO, LUCE = 72, 14, 31
MAT = {'MI_WoodTrim': LEGNO, 'MI_WoodTrim_Wear': LEGNO, 'MI_Plaster': INTONACO, 'MI_RockTrim': BLOCCHI, 'MI_UnevenBrick': SASSI, 'MI_RoundTiles': TEGOLE, 'MI_Brick': MATTONI, 'MI_RedBrick': MATTONI, 'MI_MetalOrnaments': FERRO, 'MI_WindowGlass': LISCIO, 'MI_Vine': EDERA, 'MI_Trim_Furniture': MOBILI, 'MI_Trim_Metal': METALLO, 'MI_Trim_Metal_Vertex': METALLO, 'MI_Trim_Props': OGGETTI, 'MI_Trim_Props_Vertex': OGGETTI, 'MI_Page_Empty': OGGETTI, 'MI_Trim_Cloth': STOFFA, 'MI_Banner': STOFFA}
def texture(D):
    C, R = [], []; ap = lambda f, m='RGB': np.asarray(Image.open(f).convert(m).resize((L, L), Image.LANCZOS)).astype(float) / 255
    for n, d, sat, luce, con in STRATI:
        d = D[d]; c = lin(ap(d / f'{n}_BaseColor.png'))
        if n == 'T_RoundTiles': v = np.clip((c[..., 1] - np.maximum(c[..., 0], c[..., 2])) * 6, 0, 1)[..., None]; c = c * (1 - v) + v * hexl('#4c5a34') * .8
        l = (c @ LUM)[..., None]; c = l + (c - l) * sat; m = l.mean(); c = np.clip(c * (np.maximum(l, 1e-3) / m) ** (con - 1) * luce, 0, 1); C.append(srgb(c))
        nf = d / ('T_Brick_Normal.png' if n == 'T_Brick' else f'{n}_Normal.png'); k = ap(nf) if nf.exists() else np.dstack([np.full((L, L), .5)] * 3); rf = d / f'{n}_Roughness.png'; r = ap(rf)[..., 1] if rf.exists() else ap(d / f'{n}_ORM.png')[..., 1]; R.append(np.dstack([k[..., 0], 1 - k[..., 1], np.clip(r * .85 + .15, .3, 1)]))
    for n, S, q in (('ed_colore', C, 84), ('ed_rilievo', R, 80)): f = ROOT / f'art/texture/{n}.webp'; Image.fromarray(np.round(np.clip(np.concatenate(S), 0, 1) * 255).astype('u1')).save(f, quality=q, method=6); print(n, f.stat().st_size // 1024, 'KB')

# --- moduli ---
D = {}
def _vicino(V, Q): from scipy.spatial import cKDTree; return cKDTree(V).query(Q)[1]
@lru_cache(None)
def pezzo(n, quanti=None):
    """Tutte le parti di un modello: [(materiale, V, N, UV, colore, T)], con le trasformazioni dei nodi già applicate."""
    f = next(p for p in (D['v'] / f'{n}.gltf', D['o'] / f'{n}.gltf') if p.exists()); g = Gltf(f); out = []; W = {}
    def mondo(i):
        if i not in W: q = g.nodes[i]; M = np.eye(4); M[:3, :3] = quat(q.get('rotation', [0, 0, 0, 1])) * A(q.get('scale', [1, 1, 1])); M[:3, 3] = q.get('translation', [0, 0, 0]); W[i] = mondo(g.par[i]) @ M if i in g.par else M
        return W[i]
    P = [(mondo(i), p) for i, q in enumerate(g.nodes) if 'mesh' in q for p in g.j['meshes'][q['mesh']]['primitives']]; tot = sum(g.j['accessors'][p['indices']]['count'] // 3 for _, p in P)
    for M, p in P:
        a = p['attributes']; V = g.acc(a['POSITION']).astype(float) @ M[:3, :3].T + M[:3, 3]; N = norm(g.acc(a['NORMAL']).astype(float) @ np.linalg.inv(M[:3, :3])); U = g.acc(a['TEXCOORD_0']).astype(float); T = g.acc(p['indices']).reshape(-1, 3).astype(int); C = g.acc(a['COLOR_0']).astype(float)[:, :3] if 'COLOR_0' in a else np.ones((len(V), 3)); C = C / 65535 if C.max() > 2 else C; C = np.where((C[:, 1:2] > .95) & (C[:, :1] < .3), 1., C)
        if quanti and tot > quanti: q = riduci(dict(V=V, N=N, U=U, T=T), max(8, round(len(T) * quanti / tot))); i = _vicino(V, q['V']); V, N, U, T, C = q['V'], norm(q['N']), q['U'], q['T'], C[i]
        out.append((g.j['materials'][p['material']]['name'][3:], V, N, U, C, T))
    return out
RY = lambda a: (lambda c, s: A([[c, 0, s], [0, 1, 0], [-s, 0, c]]))(np.cos(np.radians(a)), np.sin(np.radians(a)))
class Opera:
    """Un oggetto montato: pezzi con posizione (metri del pacchetto), rotazione, scala e tinta per materiale."""
    def __init__(s, tinte=None): s.M = []; s.ops = []; s.t = tinte or {}
    def add(s, n, *a, **o): s.ops.append((n, a, o)); return s
    def monta(s): [s.metti(n, *a, **o) for n, a, o in s.ops]; return s
    def metti(s, n, at=(0, 0, 0), giro=0, k=1., q=None, tinte=None, incl=None, luce=None, solo=None, senza=None):
        t = s.t | (tinte or {}); k = A(np.broadcast_to(k, 3), float); R = RY(giro) @ (incl if incl is not None else np.eye(3))
        for m, V, N, U, C, T in pezzo(n, q):
            if (solo and m not in solo) or (senza and m in senza): continue
            st = MAT['MI_' + m]; C = np.repeat(C.mean(1, keepdims=True), 3, 1) if 'grigio' in t else C; c = (C ** .72 if m == 'Trim_Props_Vertex' else C) * hexl(t.get(m, '#ffffff'))
            if m == 'WindowGlass': st = LUCE if luce else LISCIO; c = np.ones_like(C) * hexl(luce or '#1f262e')
            s.M.append(dict(V=(V * k) @ R.T + A(at, float), N=norm(N / k) @ R.T, U=U, C=c, T=T[:, ::-1] if k.prod() < 0 else T, Q=np.full(len(V), st)))
def fendi(m, lato):
    """Divide gli spigoli lunghi, perché l'ombra cotta nei vertici abbia dove posarsi."""
    V, N, U, C, Q, T = (m[k] for k in 'VNUCQT')
    for _ in range(4):
        e = np.linalg.norm(V[T] - V[np.roll(T, -1, 1)], axis=2); j = e.argmax(1); big = e.max(1) > lato
        if not big.any(): break
        k = np.arange(len(T)); a, b, c = T[k, j], T[k, (j + 1) % 3], T[k, (j + 2) % 3]; ed = np.sort(np.c_[a, b], 1); lungo = {tuple(x) for x in ed[big]}; key, inv = np.unique(ed[big], axis=0, return_inverse=True); inv = inv.ravel(); o = len(V); mid = lambda X: (X[key[:, 0]] + X[key[:, 1]]) / 2; V, U, C = np.r_[V, mid(V)], np.r_[U, mid(U)], np.r_[C, mid(C)]; N = np.r_[N, norm(mid(N))]; Q = np.r_[Q, Q[key[:, 0]]]; i = o + inv; nuovi = np.r_[np.c_[a[big], i, c[big]], np.c_[i, b[big], c[big]]]; T = np.r_[T[~big], nuovi]
    return dict(V=V, N=N, U=U, C=C, Q=Q, T=T)
MURI = (INTONACO, SASSI, MATTONI)
def cuoci(o, k, lato=1.05, raggi=40, piede=True, seme=1, sporco=.0, tieni=.03):
    """Fonde i pezzi, elimina le facce che da fuori non si vedono mai, cuoce l'occlusione nei colori e porta alla scala del gioco."""
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    M = [fendi(m, lato * (1 if m['Q'][0] in MURI else 2.2 if m['Q'][0] in (LEGNO, TEGOLE) else 9)) if lato else m for m in o.M]; off = np.cumsum([0] + [len(m['V']) for m in M]); d = {q: np.concatenate([m[q] for m in M]) for q in 'VNUCQ'}; T = np.concatenate([m['T'] + off[i] for i, m in enumerate(M)]); V, N, Q = d['V'], d['N'], d['Q']; r = np.random.default_rng(seme)
    y0 = V[:, 1].min(); R = max(np.ptp(V, 0)) * 2; g = [(-R, 0, -R), (R, 0, -R), (R, 0, R), (-R, 0, R)] if piede else []; opachi = T[Q[T[:, 0]] != EDERA]; B = BVHTree.FromPolygons([tuple(v) for v in V.tolist()] + g, [tuple(t) for t in opachi.tolist()] + ([(len(V), len(V) + 1, len(V) + 2), (len(V), len(V) + 2, len(V) + 3)] if piede else [])); cast = B.ray_cast
    i = np.arange(raggi) + .5; ph = np.arccos(1 - i / raggi); th = np.pi * (1 + 5 ** .5) * i; H = np.c_[np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)]
    def cielo(P, n, dist):
        """Quota (pesata col coseno) di emisfero libera."""
        out = np.empty(len(P)); t = np.where(np.abs(n[:, 1:2]) < .9, A([[0, 1., 0]]), A([[1., 0, 0]])); x = norm(np.cross(t, n)); z = np.cross(x, n); W = H[:, 1]; S = W.sum()
        for q in range(len(P)):
            D3 = H[:, :1] * x[q] + H[:, 1:2] * n[q] + H[:, 2:] * z[q]; o3 = Vector(P[q] + n[q] * .012); f = 0.
            for w, dd in zip(W, D3.tolist()):
                h = cast(o3, dd, dist)[3]; f += w * (1. if h is None else min(1., h / dist) ** .7 * .55)
            out[q] = f / S
        return out
    c = V[T].mean(1); fn = norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])); vis = np.zeros(len(T), bool); lib = lambda P, n: np.array([any(cast(Vector(p + m * .012), dd, 60)[0] is None for dd in (H[:: max(1, raggi // 24)] @ np.stack([x, m, z])).tolist()) for p, m, x, z in zip(P, n, *(lambda t: (lambda x: (x, np.cross(x, n)))(norm(np.cross(t, n))))(np.where(np.abs(n[:, 1:2]) < .9, A([[0, 1., 0]]), A([[1., 0, 0]]))))])
    vis = lib(c, fn)
    for j in range(3): m = ~vis; vis[m] = lib(c[m] * .3 + V[T[m, j]] * .7, fn[m])
    vis |= np.isin(Q[T[:, 0]], (EDERA, LISCIO)); T = T[vis]; u, T = np.unique(T, return_inverse=True); T = T.reshape(-1, 3); d = {q: v[u] for q, v in d.items()}; V, N, Q = d['V'], d['N'], d['Q']
    ao = cielo(V, N, 1.6); ao = np.clip(.3 + .82 * ao, 0, 1.08); h = V[:, 1]; f = 1 - .3 * np.exp(-np.clip(h, 0, None) / .35) * sporco - .1 * sporco * (np.sin(V[:, 0] * 1.7 + V[:, 2] * 2.3 + seme) * np.sin(h * 1.1 + V[:, 0] * .7) * .5 + .5); C = d['C'] * np.where(Q == LUCE, 1., ao * f)[:, None]
    P = np.where((Q >= 64)[:, None], np.c_[d['U'], np.zeros(len(V))], V * k); return dict(V=V * k, N=norm(N / k) if np.ndim(k) else N, C=enc(C), Q=Q, T=T, P=P)

# --- case ---
class Casa(Opera):
    """Muri su una griglia di 2 m; piani alti 3 m; facciata verso +Z. Un carattere per modulo: - muro, # graticcio, W/w finestra larga con imposte aperte/chiuse, o finestra ad arco, T/t feritoia, D porta ad arco, P porta dritta, d vano senza anta."""
    def __init__(s, nx, nz, tinte): super().__init__(tinte); s.nx, s.nz = nx, nz; s.n = 0
    def posto(s, l, i, y=0., d=(0, 0, 0)): a = l * 90; n, h = (s.nx, s.nz) if l % 2 == 0 else (s.nz, s.nx); return RY(a) @ (A([2 * i - n + 1, 3. * y, h], float) + A(d, float)), a
    def modulo(s, l, i, y, c, mat='Plaster', luce=None):
        t = lambda n, d=(0, 0, 0), **k: s.add(n, s.posto(l, i, y, d)[0], l * 90, **k); W = f'Wall_{mat}_'
        if c == '-': t(W + 'Straight')
        elif c == '#': t(W + ('WoodGrid' if mat == 'Plaster' else 'Straight'))
        elif c in 'Ww': t(W + 'Window_Wide_Flat'); t('Window_Wide_Flat1', luce=luce); t('WindowShutters_Wide_Flat_' + ('Open' if c == 'W' else 'Closed'))
        elif c == 'o': t(W + 'Window_Wide_Round'); t('Window_Wide_Round1', luce=luce, q=220)
        elif c in 'Tt': t(W + 'Window_Thin_Round'); t('Window_Thin_Round1', luce=luce, q=220); c == 'T' and t('WindowShutters_Thin_Round_Open')
        elif c in 'Dd': t(W + 'Door_Round'); t('DoorFrame_Round_WoodDark', q=220); c == 'D' and t('Door_4_Round', (-.51, 0, -.06), q=420)
        elif c in 'Pp': t(W + 'Door_Flat'); t('DoorFrame_Flat_WoodDark'); c == 'P' and t('Door_8_Flat', (-.51, 0, -.06), q=420)
        return s
    def piano(s, facce, mat='Plaster', luci=(), luce='#ffae58', angoli=True):
        y = s.n
        for l, f in enumerate(facce):
            for i, c in enumerate(f): s.modulo(l, i, y, c, mat, luce if (l, i) in luci else None)
        if angoli:
            for sx, sz, a in ((1, -1, 0), (1, 1, 270), (-1, 1, 180), (-1, -1, 90)): p = A([sx * s.nx, 3. * y, sz * s.nz]); s.add('Corner_Exterior_Wood', p) if mat == 'Plaster' else s.add('Corner_Exterior_Brick', p, a, q=300)
        s.n += 1; return s
    def tetto(s, lungo='x', alto=.72, q=1900):
        """Due falde col colmo lungo l'asse dato, e i timpani: il tetto da 6 m del pacchetto ridotto di un terzo, così le tegole restano fitte."""
        l, a = (s.nx, 90) if lungo == 'x' else (s.nz, 0); y = 3. * s.n; r = 2 / 3; s.add('Roof_RoundTiles_6x8' if l == 3 else 'Roof_RoundTiles_6x6', (0, y, 0), a, (r, r * alto, .76 if l == 3 else .7), q=q)
        for g in (0, 180): s.add('Roof_Front_Brick6', A([0, y, 0]) + RY(a + g) @ A([0, 0, l]), a + g, (r, r * alto, r))
        s.alto = alto; return s
    def abbaino(s, x, lato=0, k=.5, luce='#ffae58'): s.add('Roof_Dormer_RoundTile', A([0, 3. * s.n, 0]) + RY(lato * 90) @ A([x, .86 * s.alto, .98]), lato * 90 - 90, k, q=620, luce=luce); return s
    def edera(s, *L):
        """Rampicanti: (modello, lato, modulo, quota in metri, scala)."""
        s.ed = Opera(dict(Vine='#5c6b3c')); [s.ed.add(n, s.posto(l, i, 0, (dx, y, .1))[0], l * 90, k) for n, l, i, dx, y, k in L]; return s
K = .72; scala = lambda o: .62 if o.n == 3 else .68 if max(o.nx, o.nz) == 3 else K
TETTO = ['#a5806a', '#8c9098', '#a08c6c', '#9c7262']; MURO = ['#cfc4ae', '#b9b2a4', '#c7b79a', '#a9a79e']
def tinte(t, m, legno='#8a7a6c', anta='#8a7462'): return dict(RoundTiles=TETTO[t], Plaster=MURO[m], WoodTrim=legno, WoodTrim_Wear=anta, UnevenBrick='#b8b4aa', RockTrim='#aaa69c', Brick='#a8a49a')
def case():
    o = {}
    c = o['casa0'] = Casa(3, 2, tinte(0, 0)).piano(['WDw', '-t', 'tow', 't-'], 'UnevenBrick', {(0, 0), (1, 1), (2, 1)}).tetto('x').abbaino(-1.35).abbaino(1.35, luce=None); c.add('Prop_Chimney2', (-2.1, 1.7, -.9), 90, (.7, 1.15, .7))
    c = o['casa1'] = Casa(2, 2, tinte(1, 1)).piano(['Dt', '-t', '--', 't-'], 'UnevenBrick', {(1, 1)}).piano(['oo', '#W', 'W#', '##'], 'Plaster', {(0, 0), (0, 1), (2, 0)}).tetto('z', .8); c.add('Prop_Chimney2', (1.1, 4.6, -.9), 0, (.65, 1.2, .65)); c.edera(('Prop_Vine1', 0, 1, .35, 3.1, 1.1), ('Prop_Vine5', 1, 0, .1, 3.2, 1.05), ('Prop_Vine2', 1, 1, -.4, 2.6, 1.))
    c = o['casa2'] = Casa(3, 2, tinte(2, 2)).piano(['oP#', 'W#', '#w#', '#W'], 'Plaster', {(0, 0), (3, 1)}).tetto('x', .76).abbaino(1.5); c.add('Prop_Chimney', (1.9, 1.5, -.8), 0, (.7, 1.1, .7), q=300); c.add('Roof_Wooden_2x1', c.posto(0, 1, 0, (0, 2.5, .1))[0], 0, (1, .7, .75))
    c = o['casa3'] = Casa(3, 2, tinte(3, 0)).piano(['tDt', '-t', 't-t', 't-'], 'UnevenBrick', {(0, 2), (2, 0)}).piano(['WoW', '#o', 'W#W', 'o#'], 'Plaster', {(0, 1), (1, 1), (0, 0)}).tetto('x', .68).abbaino(0., luce=None); c.add('Prop_Chimney2', (-2.1, 4.7, .3), 90, (.7, 1.2, .7)); c.edera(('Prop_Vine6', 0, 1, 1.0, 2.7, .8), ('Prop_Vine1', 1, 1, .1, 3.4, 1.2))
    c = o['casa4'] = Casa(2, 3, tinte(1, 3)).piano(['Do', '#W#', '-#', 'W#o'], 'Plaster', {(0, 1), (3, 2)}).tetto('z', .84).abbaino(.6, 1); c.add('Prop_Chimney', (-1.0, 1.7, -1.7), 0, (.7, 1.1, .7), q=300); c.edera(('Prop_Vine2', 0, 0, -.75, 2.7, .9))
    c = o['casa5'] = Casa(2, 2, tinte(2, 1)).piano(['tD', 't-', '--', '-t'], 'UnevenBrick', {(0, 0)}).tetto('x', .78); c.add('Prop_Chimney2', (-1.2, 1.7, -.8), 90, (.65, 1.1, .65)); c.add('Roof_Wooden_2x1', c.posto(1, 0, 0, (0, 2.2, .1))[0], 90, (1, .8, .8)); c.add('Prop_Crate', (2.75, 0, .95), 12, .8); c.add('Barrel', (2.75, 0, .1), 0, 1., q=300); c.edera(('Prop_Vine5', 3, 0, .2, 2.6, 1.), ('Prop_Vine4', 0, 0, -.4, 2.7, 1.))
    c = o['casa_dera'] = Casa(3, 2, tinte(3, 2)).piano(['Wdo', '-W', 'w#t', '#-'], 'Plaster', {(0, 0), (0, 2)}).tetto('x', .74).abbaino(-1.4); c.add('Prop_Chimney2', (2.0, 1.7, -.9), 90, (.7, 1.15, .7)); c.edera(('Prop_Vine6', 0, 2, .2, 2.5, .7), ('Prop_Vine1', 1, 0, .3, 2.7, 1.))
    c = o['torre'] = Casa(2, 2, dict(tinte(0, 1), UnevenBrick='#e6dcc6', RockTrim='#d6cebc')).piano(['dt', '-t', '--', 't-'], 'UnevenBrick').piano(['t-', '--', '-t', '-t'], 'UnevenBrick').piano(['dd', 'dd', 'dd', 'dd'], 'UnevenBrick'); c.add('Floor_WoodDark', (0, 6.06, 0), 0, (2, 1, 2)); c.add('Roof_Tower_RoundTiles', (0, 9., 0), 0, (1, .72, 1), q=2100); c.edera(('Prop_Vine5', 0, 1, .2, 4.2, 1.1), ('Prop_Vine1', 1, 0, .2, 3.6, 1.2), ('Prop_Vine6', 1, 1, -.4, 2.2, .9))
    return o
def anta():
    """Porta di Dera, senza tinta: il colore lo dà il gioco (azzurra nel ricordo, verde nel presente)."""
    c = Casa(3, 2, {}); c.add('Door_4_Round', c.posto(0, 1, 0, (-.51, 0, -.06))[0], 0, q=420); return c

# --- arredi ---
FIAMME = ('Candle_1', 'Candle_2', 'CandleStick_Stand', 'CandleStick_Triple', 'Chandelier')
GIU = np.diag([1., -1, -1])
class Arredo(Opera):
    def __init__(s, k, **t): super().__init__(dict(Trim_Furniture='#c9b7a4', Trim_Metal='#c4c0ba') | t); s.k = k; s.f = []
    def metti(s, n, at=(0, 0, 0), giro=0, k=1., q=None, **o):
        if n in FIAMME:
            from pacchetti import isole
            for m, V, N, U, C, T in pezzo(n):
                if 'Props' not in m: continue
                i = np.unique(np.round(V, 4), axis=0, return_inverse=True)[1].ravel(); I = isole(i[T], i.max() + 1)[i]; c = [(V[I == j][:, [0, 2]].mean(0), V[I == j][:, 1].max()) for j in np.unique(I)]; g = []
                for p, y in sorted(c, key=lambda e: -e[1]):
                    if all(np.hypot(*(p - r)) > .06 for r, _ in g): g.append((p, y))
                s.f += [((A([p[0], y, p[1]]) * k) @ RY(giro).T + A(at, float)) * s.k for p, y in g]
        super().metti(n, at, giro, k, q, **o)
def libri(s, y, z, x0, x1, r, k=1.):
    """Riempie un ripiano di gruppi di libri, con qualche vuoto."""
    x = x0
    while x < x1 - .25:
        if x1 - x > 1.12 and r.random() < .5: s.add(f'BookGroup_Medium_{r.integers(1, 4)}', (x + .54, y, z), 0, k); x += 1.1
        elif r.random() < .74: s.add(f'BookGroup_Small_{r.integers(1, 4)}', (x + .15, y, z), 0, k); x += .29
        elif r.random() < .5: s.add(['Book_Stack_1', 'Book_Stack_2'][r.integers(2)], (x + .16, y, z), r.integers(0, 360), k); x += .34
        else: x += .2
def arredi():
    o = {}
    for i in range(4):
        r = np.random.default_rng(20 + i); s = o[f'scaffale{i}'] = Arredo(A([1.1, .92, 1.15])); s.lato = .045; s.add('Bookcase_2', q=760)
        for j, y in enumerate((.15, .77, 1.15, 1.53, 1.92)):
            if i == 3 and j == 2: s.add('Potion_4', (-.4, y, .02), q=160); s.add('Bottle_1', (-.15, y, 0), q=120); s.add('Scroll_1', (.12, y, .04), 20, q=140); s.add('Scroll_2', (.34, y, .02), -14, q=140); s.add('SmallBottles_1', (.52, y, 0), q=160); continue
            if i == 2 and j == 3: s.add('Vase_4', (-.38, y, 0), k=.62, q=200); libri(s, y, .02, -.1, .66, r); continue
            libri(s, y, .02, -.66, .66, r)
    s = o['botti'] = Arredo(.72); s.add('Barrel', (0, 0, 0), 20); s.add('Barrel', (.82, 0, .1), 75); s.add('Barrel', (.42, 0, .8), 130); s.add('Barrel', (1.35, .35, .95), 0, 1., q=500, incl=A([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)); s.add('Bucket_Wooden_1', (-.35, 0, .72), 40, q=300)
    s = o['botte_supporto'] = Arredo(.76); s.add('Barrel_Holder', q=1100); s.add('Mug', (.75, 0, .5), 30)
    C = lambda s, *L: [s.add('Crate_Wooden', p, g, k * .88, q=560) for p, g, k in L]
    s = o['casse0'] = Arredo(.72); C(s, ((-.5, .06, 0), 6, .9), ((.55, .05, .12), -14, .74), ((-.42, .98, -.05), 24, .6)); s.add('Bag', (.35, 0, .85), 20, .8, q=420)
    s = o['casse1'] = Arredo(.72); C(s, ((0, .06, -.1), -8, .95), ((.95, .05, .1), 20, .7)); s.add('Prop_Crate', (-.95, 0, .3), 12, .7); s.add('FarmCrate_Empty', (0, 1.03, -.1), 25, q=520); s.add('Rope_1', (.55, 0, .85), q=420)
    s = o['casse2'] = Arredo(.72); C(s, ((.1, .06, 0), 10, .9)); s.add('Crate_Metal', (-.85, 0, .05), -12, .85, q=700); s.add('Barrel', (.95, 0, -.05), q=500); s.add('Pouch_Large', (.1, .98, .1), 30, 1.3, q=260)
    s = o['sacchi'] = Arredo(.72); s.add('Bag', (0, 0, 0), 15, q=520); s.add('Bag', (.58, 0, .15), 200, .85, q=520); s.add('Bag', (.25, 0, .55), 100, .72, q=420)
    s = o['candelabro'] = Arredo(1.08); s.add('CandleStick_Stand', q=2300)
    s = o['letto0'] = Arredo(A([.62, .8, .8]), Trim_Cloth='#b9b2a6'); s.add('Bed_Twin1')
    s = o['letto1'] = Arredo(A([.62, .8, .8]), Trim_Cloth='#a8a59c'); s.add('Bed_Twin2')
    s = o['sedia'] = Arredo(.82); s.add('Chair_1'); s = o['sgabello'] = Arredo(.82); s.add('Stool'); s = o['panca'] = Arredo(A([.66, .84, .84])); s.add('Bench')
    s = o['tavolo'] = Arredo(A([.67, .9, .86])); s.add('Table_Large')
    s = o['tavola'] = Arredo(A([.67, .9, .86])); s.add('Table_Large'); [s.add('Table_Plate', (x, .815, z)) for x, z in ((-.8, .25), (.1, -.25), (.85, .2))]; s.add('Mug', (-.45, .815, .3), 20); s.add('Mug', (.45, .815, -.3), 160); s.add('Chalice', (.5, .815, .25)); s.add('CandleStick_Triple', (0, .815, .02), 90, q=900); s.add('Bottle_1', (-1.1, .815, -.2)); s.add('Table_Knife', (-.55, .82, .2)); s.add('Table_Fork', (-1.02, .82, .25))
    s = o['banco'] = Arredo(A([.62, .84, .8])); s.add('Workbench', q=900); s.add('Whetstone', (1.85, 0, .1), 90, .9, q=700); s.add('Bucket_Metal', (-.4, .1, .1), q=300); s.add('Axe_Bronze', (-.3, .93, .05), 20, tinte=dict(Trim_Props_Vertex='#b8b4ae'), incl=A([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)); s.add('Peg_Rack', (.45, 1.1, -.45), q=400)
    s = o['incudine'] = Arredo(.78, Trim_Props='#6d6a68'); s.add('Anvil_Log', q=1300)
    s = o['leggio_legno'] = Arredo(.9); s.add('BookStand', q=800)
    s = o['torcia'] = Arredo(.95); s.add('Torch_Metal', q=520)
    for i in range(2):
        r = np.random.default_rng(50 + i); s = o[f'mensola{i}'] = Arredo(A([1.25, .95, 1.1])); s.add('Shelf_Simple', (0, 0, -.19)); y = .115
        if i: libri(s, y, 0., -.5, .5, r)
        else: s.add('Potion_1', (-.42, y, 0), q=200); s.add('Vase_4', (-.16, y, 0), k=.6, q=240); s.add('Candle_1', (.1, y, .04)); s.add('Book_Stack_2', (.36, y, 0), 30)
    s = o['ampolle'] = Arredo(.95); s.add('Shelf_Small_Bottles', q=1700)
    for i, n in enumerate(('Single', 'Extension1', 'Extension2')): s = o[f'staccionata{i}'] = Arredo(A([.8, .86, .9]), WoodTrim='#9a8b7c'); s.add(f'Prop_WoodenFence_{n}'); i and s.add('Prop_WoodenFence_Single', k=(.98, .01, .01))
    s = o['secchio'] = Arredo(.95); s.add('Bucket_Wooden_1', q=420)
    s = o['rastrelliera'] = Arredo(.78); s.add('WeaponStand', q=1100); [s.add('Sword_Bronze', (x, 1.02, z), g, 1.05, q=420, incl=GIU, tinte=dict(grigio=1, Trim_Props_Vertex='#d4d2cc')) for x, z, g in ((-.4, .1, 90), (-.12, .1, 82), (.42, .1, 97))]; s.add('Axe_Bronze', (.14, .72, .12), 0, .95, q=420, incl=RY(0) @ A([[0, -1, 0], [1, 0, 0], [0, 0, 1]], float), tinte=dict(grigio=1, Trim_Props_Vertex='#b9b4ac'))
    s = o['gabbia'] = Arredo(.62); s.add('Cage_Small', q=1500)
    for i in range(2):
        s = o[f'carro{i}'] = Arredo(.72, WoodTrim_Wear='#8f7c6a'); s.add('Prop_Wagon', (0, 0, 2.05))
        if i == 0: s.add('Bag', (-.3, .74, -.25), 20, .9, q=420); s.add('Bag', (.3, .74, .1), 120, .85, q=420); s.add('Crate_Wooden', (.02, .84, -.75), 8, .55, q=420)
    s = o['calderone'] = Arredo(.85); s.add('Cauldron', q=1000)
    s = o['vasi'] = Arredo(.8); s.add('Vase_2', (0, 0, 0)); s.add('Vase_4', (.52, 0, .2), k=1.15); s.add('Vase_4', (.25, 0, .5), k=.8)
    s = o['cocci'] = Arredo(.8); s.add('Vase_Rubble_Medium', q=700); s.add('Vase_2', (-.6, 0, -.1), 40)
    B = dict(Banner='#a8947c')
    s = o['bancarella0'] = Arredo(.74, **B); s.add('Stall_Cart_Empty', q=2300); s.add('FarmCrate_Apple', (-.4, .84, .1), q=1100); s.add('FarmCrate_Carrot', (.4, .84, .1), q=1300); s.add('Bag', (.75, 0, .75), 30, .8, q=420)
    s = o['bancarella1'] = Arredo(.74, **B); s.add('Stall_Empty', q=1300); s.add('Vase_4', (-.6, .84, .05), k=.8, q=300); s.add('Pot_1_Lid', (-.15, .86, .05), q=420); s.add('Bottle_1', (.2, .84, .1)); s.add('Potion_2', (.36, .84, .0), q=240); s.add('Potion_4', (.5, .84, .15), q=240); s.add('Book_Stack_1', (.7, .84, 0), 20); s.add('Barrel_Apples', (1.25, 0, .3), q=1100)
    s = o['baule'] = Arredo(.8); s.add('Chest_Wood', q=1100)
    s = o['credenza'] = Arredo(1.05); s.add('Cabinet', q=900); s.add('Vase_4', (-.42, .995, 0), k=.6, q=240); s.add('Book_Stack_1', (.1, .995, 0), 20); s.add('CandleStick_Triple', (.45, .995, 0), q=800)
    s = o['manichino'] = Arredo(.8); s.add('Dummy', q=1300)
    s = o['pila_libri'] = Arredo(.95); s.add('Book_Stack_1', (0, 0, 0)); s.add('Book_Stack_2', (.02, .205, 0), 40); s.add('Book_7', (.32, .03, .12), 70, q=260); s.add('Scroll_2', (-.24, .0, .2), 30, q=260)
    s = o['scrittoio'] = Arredo(A([.67, .9, .86])); s.add('Table_Large'); s.add('Book_Stack_1', (1.05, .81, -.25), 20); s.add('Book_7', (-1.1, .85, .1), 25, q=300); s.add('CandleStick', (-.95, .81, -.3), 0, 1.2, q=420); s.add('Candle_1', (-.95, .85, -.3)); s.add('Scroll_1', (.5, .81, -.32), 12, q=260)
    s = o['scudo'] = Arredo(.85); s.add('Shield_Wooden', q=700)
    s = o['corda'] = Arredo(.8); s.add('Rope_2', q=700); s = o['catena'] = Arredo(.8); s.add('Chain_Coil', q=1100)
    return o
def foglie(o, k, seme=3):
    """Rampicanti: nessuna faccia nascosta da togliere; tinta diversa per foglia, un filo d'ondeggiare."""
    r = np.random.default_rng(seme); M = o.M; off = np.cumsum([0] + [len(m['V']) for m in M]); d = {q: np.concatenate([m[q] for m in M]) for q in 'VNUCQ'}; T = np.concatenate([m['T'] + off[i] for i, m in enumerate(M)]); V = d['V']; h = np.sin(V[:, 0] * 3.1) * np.sin(V[:, 1] * 2.7 + V[:, 2]) * .5 + .5; c = hexl('#46552e') * (1 - h[:, None]) + hexl('#6b7040') * h[:, None]; return dict(V=V * k, N=d['N'], C=enc(c * r.uniform(.75, 1.15, len(V))[:, None]), Q=d['Q'], T=T, P=np.c_[d['U'], np.zeros(len(V))], S=np.full(len(V), .16))
def lavora(a):
    import bpy, time; v, og, k, i = a; bpy.ops.wm.read_factory_settings(use_empty=True); D.update(v=Path(v), o=Path(og)); t0 = time.time(); o = catalogo()[k].monta(); R = {}
    if isinstance(o, Casa): R[k] = cuoci(o, scala(o), seme=i + 1, sporco=1.); hasattr(o, 'ed') and R.update({k + '_edera': foglie(o.ed.monta(), scala(o))})
    else: R[k] = cuoci(o, o.k, lato=getattr(o, 'lato', None), seme=i + 1, sporco=.35, piede=k not in APPESI)
    if k == 'casa_dera_anta': m = R[k]; m['Q'] = np.full(len(m['V']), 17); m['P'] = m['V']
    g = [[round(float(x), 3) for x in p] for p in getattr(o, 'f', [])]; m = R[k]
    return R, {k: g} if g else {}, f'{k:16s} {len(m["T"]):5d} tri {len(m["V"]):5d} v {np.ptp(m["V"], 0).round(2)} {len(g) or ""} {time.time() - t0:.1f}s'
APPESI = ('torcia', 'mensola0', 'mensola1', 'ampolle', 'scudo', 'casa_dera_anta')
def catalogo(): return case() | dict(casa_dera_anta=anta()) | arredi()
def main(v, og, filtro='.', tex='si'):
    """Con un filtro si ricalcolano solo i modelli che corrispondono; gli altri vengono dalla cache nella cartella temporanea."""
    import re, os, pickle, tempfile; from multiprocessing import get_context; D.update(v=Path(v), o=Path(og)); f = Path(tempfile.gettempdir()) / f'vdn_edifici_{os.getuid()}.pkl'
    if tex == 'si': texture(D)
    old, fia = pickle.loads(f.read_bytes()) if filtro != '.' and f.exists() else ({}, {}); K0 = list(catalogo())
    with get_context('fork').Pool(4) as p:
        for R, g, r in p.imap_unordered(lavora, [(v, og, k, i) for i, k in enumerate(K0) if re.search(filtro, k) or k not in old], chunksize=1): old |= R; fia |= g; print(r, flush=True)
    old = {k: m for k, m in old.items() if k.removesuffix('_edera') in K0}; f.write_bytes(pickle.dumps((old, fia))); pack('edifici', old, dict(fiamme={k: g for k, g in fia.items() if k in old}))
if __name__ == '__main__': main(*sys.argv[1:])
