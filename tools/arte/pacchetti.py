"""Porta nel gioco i pacchetti CC0 di Quaternius (corpi, abiti, animazioni) sullo scheletro del gioco e vi riadatta i moduli scolpiti qui.
Uso: python3 -I tools/arte/pacchetti.py <cartella con i pacchetti estratti> <cartella dell’Universal Animation Library 2>
Cerca da sé, a qualunque profondità: «Universal Base Characters», «Modular Character Outfits - Fantasy» (parte Legacy: è quella che combacia con i corpi) e «Universal Animation Library»; dalla seconda cartella «UAL2_Standard.glb»."""
import sys, json, gzip, math, numpy as np
from pathlib import Path; sys.path.insert(0, str(Path(__file__).parent)); from gltf import Gltf, quat
from PIL import Image, ImageDraw; from scipy.spatial import cKDTree; from scipy import ndimage; import scipy.sparse as sp, scipy.sparse.csgraph as cg
ROOT = Path(__file__).resolve().parents[2]; A = np.array; ln = lambda v: np.linalg.norm(v, axis=-1)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
SC = .83  # i modelli sono alti 1,8: nel gioco una persona sta in 1,5
# --- scheletro del gioco: 37 ossa, orientamento neutro, braccia lungo i fianchi, +z avanti ---
OSSA = [('hips', None, 'pelvis'), ('spine1', 'hips', 'spine_01'), ('spine2', 'spine1', 'spine_02'), ('torso', 'spine2', 'spine_03'), ('neck', 'torso', 'neck_01'), ('head', 'neck', 'Head')]
for k, l in (('L', '_l'), ('R', '_r')):
    OSSA += [(n + k, (p + k) if p != 'torso' and p != 'hips' else p, q + l) for n, p, q in (('clav', 'torso', 'clavicle'), ('arm', 'clav', 'upperarm'), ('fore', 'arm', 'lowerarm'), ('hand', 'fore', 'hand'), ('thA', 'hand', 'thumb_01'), ('thB', 'thA', 'thumb_02'), ('idA', 'hand', 'index_01'), ('idB', 'idA', 'index_02'), ('fiA', 'hand', 'middle_01'), ('fiB', 'fiA', 'middle_02'), ('leg', 'hips', 'thigh'), ('shin', 'leg', 'calf'), ('foot', 'shin', 'foot'), ('toe', 'foot', 'ball'))]
CAPE = [('cape1', 'torso', (0, 1.16, -.105)), ('cape2', 'cape1', (0, .86, -.115)), ('cape3', 'cape2', (0, .55, -.12))]
NOMI = [o[0] for o in OSSA] + [c[0] for c in CAPE]; IX = {n: i for i, n in enumerate(NOMI)}; DA = {o[0]: o[2] for o in OSSA}; PADRE = {o[0]: o[1] for o in OSSA} | {c[0]: c[1] for c in CAPE}
VERSO = {q: n for n, _, q in OSSA} | {'root': 'hips'}
for l, k in (('_l', 'L'), ('_r', 'R')):
    VERSO |= {f'{d}_0{i}{l}': g + k for d, a, b in (('thumb', 'thA', 'thB'), ('index', 'idA', 'idB'), ('middle', 'fiA', 'fiB'), ('ring', 'fiA', 'fiB'), ('pinky', 'fiA', 'fiB')) for i, g in ((1, a), (2, b), (3, b))} | {f'{d}_04_leaf{l}': g + k for d, g in (('thumb', 'thB'), ('index', 'idB'), ('middle', 'fiB'), ('ring', 'fiB'), ('pinky', 'fiB'))} | {f'ball_leaf{l}': 'toe' + k}
def verso(d, e):
    """Rotazione minima che porta la direzione d su e."""
    d, e = d / ln(d), e / ln(e); v = np.cross(d, e); c = d @ e; K = A([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
class Scheletro:
    """Posa di riposo e matrici che portano le reti dalla posa a T del pacchetto alle ossa del gioco."""
    rif = None
    def __init__(s, g):
        W = g.bind(); s.j = {n: W[q][:3, 3] * SC for n, q in DA.items()}; Rb = {n: W[q][:3, :3] for n, q in DA.items()}; Rb = {n: r / ln(r.T)[None] for n, r in Rb.items()}
        if Scheletro.rif is None:
            a = {n: np.eye(3) for n in DA}; giu = A([0, -1., 0])
            for k in 'LR':
                for b, c in (('arm', 'fore'), ('fore', 'hand'), ('leg', 'shin'), ('shin', 'foot')): a[b + k] = verso(s.j[c + k] - s.j[b + k], giu)
                a['hand' + k] = verso(s.j['fiA' + k] - s.j['hand' + k], giu)
                for f in ('thA', 'thB', 'idA', 'idB', 'fiA', 'fiB'): a[f + k] = a['hand' + k]
            Scheletro.rif = {n: a[n] @ Rb[n] for n in DA}
        R = Scheletro.rif; s.R = {n: R[n] @ Rb[n].T for n in DA}; s.off = {n: s.R[p] @ (s.j[n] - s.j[p]) for n, p in PADRE.items() if p and n in DA}; s.P = {}
        for n, p, _ in OSSA: s.P[n] = A([0, s.j[n][1], 0]) if p is None else s.P[p] + s.off[n]
        k = s.j['footL'][1] - s.P['footL'][1]  # le gambe tese abbassano il bacino: le piante restano a terra
        for n in s.P: s.P[n] = s.P[n] + A([0, k, 0])
        for n, _, p in CAPE: s.P[n] = A(p)
        s.M = []  # rete in posa a T -> riposo del gioco
        for n in NOMI: r = s.R.get(n, s.R['torso'] if n.startswith('cape') else np.eye(3)); j = s.j[n if n in DA else 'torso']; q = s.P[n if n in DA else 'torso']; m = np.eye(4); m[:3, :3] = r; m[:3, 3] = q - r @ j; s.M.append(m)
        s.M = A(s.M)
    def esporta(s): return [[n, PADRE[n], [round(float(x), 5) for x in (s.P[n] - (s.P[PADRE[n]] if PADRE[n] else 0))], [round(float(x), 6) for x in np.linalg.inv(T4(s.P[n]))[:3] @ s.M[i]] if 0 else [round(float(x), 6) for x in (np.linalg.inv(T4(s.P[n])) @ s.M[i])[:3].ravel()]] for i, n in enumerate(NOMI)]
    def riposo(s, V, W): return np.einsum('nij,nj->ni', np.einsum('nb,bij->nij', W, s.M), np.c_[V, np.ones(len(V))])[:, :3]
    def legatura(s, V, N, W):
        """Inversa: dal riposo alla posa a T, così le due famiglie di moduli condividono le stesse matrici."""
        m = np.linalg.inv(np.einsum('nb,bij->nij', W, s.M)); v = np.einsum('nij,nj->ni', m, np.c_[V, np.ones(len(V))])[:, :3]; n = np.einsum('nji,nj->ni', np.linalg.inv(m)[:, :3, :3], N); return v, n / np.maximum(ln(n), 1e-9)[:, None]
def T4(p): m = np.eye(4); m[:3, 3] = p; return m
def pesi(w, n):
    W = np.zeros((n, len(NOMI)))
    for b, v in w.items(): W[:, IX[VERSO[b]]] += v
    return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
def quattro(W): t = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, t, 1); return t, w / w.sum(1, keepdims=True)
# --- riduzione dei triangoli: UV conservate da Blender, normali, pesi e colori ripresi dalla rete piena ---
def isole(T, n): e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]]]); return cg.connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1]
def riduci(m, quanti):
    if len(m['T']) <= quanti: return m
    import bpy
    V, T, U = m['V'], m['T'], m.get('U'); L = isole(T, len(V)); _, i0, inv = np.unique(np.round(V, 5), axis=0, return_index=True, return_inverse=True); F = inv.ravel()[T]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F, T0 = F[ok], T[ok]
    me = bpy.data.meshes.new('d'); me.from_pydata(V[i0].tolist(), [], F.tolist()); keep = len(me.polygons) == len(F)
    if U is not None: me.uv_layers.new(name='u').data.foreach_set('uv', U[T0].ravel().astype(np.float32))
    me.attributes.new('isola', 'INT', 'FACE').data.foreach_set('value', L[T0[:, 0]].astype(np.int32)); assert keep
    o = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = quanti / len(F); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    nv, nl, nt = len(e.vertices), len(e.loops), len(e.loop_triangles); co = np.zeros(nv * 3); e.vertices.foreach_get('co', co); co = co.reshape(-1, 3); lv = np.zeros(nl, int); e.loops.foreach_get('vertex_index', lv); tl = np.zeros(nt * 3, int); e.loop_triangles.foreach_get('loops', tl); tp = np.zeros(nt, int); e.loop_triangles.foreach_get('polygon_index', tp); isl = np.zeros(len(e.polygons), np.int32); e.attributes['isola'].data.foreach_get('value', isl); uv = np.zeros(nl * 2)
    if U is not None: e.uv_layers[0].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2); li = np.zeros(nl, int); li[tl] = np.repeat(isl[tp], 3); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    key = np.c_[lv, li, np.round(uv, 4)]; _, a, b = np.unique(key[tl], axis=0, return_index=True, return_inverse=True); c = tl[a]; Vn, Un, In = co[lv[c]], uv[c], li[c]
    k = 1 / max(1e-6, np.ptp(V, 0).max()); f = lambda v, u, i: np.c_[v * k, (u if u is not None else np.zeros((len(v), 2))) * .15, i * 9.]; near = cKDTree(f(V, U, L)).query(f(Vn, Un if U is not None else None, In))[1]
    out = {q: m[q][near] for q in m if q not in 'VTU'} | dict(V=Vn, T=b.reshape(-1, 3)); 
    if U is not None: out['U'] = Un
    return out
# --- pittura: ogni isola è riportata a grigio medio, il colore lo mette il gioco ---
LATO = 1024; lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); lum = lambda c: c @ A([.2126, .7152, .0722])
def foto(p, lato=LATO): return np.asarray(Image.open(p).convert('RGB').resize((lato, lato), Image.LANCZOS)).astype(float) / 255
def dipingi(parti, base, norm, orm, croma):
    """parti: [(modulo, indici)] che usano la stessa texture. Restituisce colore neutro, normale+ruvidità e assegna a ogni vertice la tinta media della sua isola."""
    C, Nn, O = lin(foto(base)), foto(norm), foto(orm) if orm else None; idm = Image.new('I', (LATO, LATO), 0); dr = ImageDraw.Draw(idm); n0, own = 1, []; uni = {}
    def rad(i):
        while uni.get(i, i) != i: i = uni[i]
        return i
    for m in parti:
        L = isole(m['T'], len(m['V'])) + n0; m['_i'] = L; n0 = L.max() + 1
        for i in np.unique(L[m['T'][:, 0]]):
            q = m['T'][L[m['T'][:, 0]] == i]; k = Image.new('1', (LATO, LATO)); u = (m['U'][q] * LATO); lo = np.clip(np.floor(u.min((0, 1))).astype(int) - 1, 0, LATO - 1); hi = np.clip(np.ceil(u.max((0, 1))).astype(int) + 2, 1, LATO); k = Image.new('1', tuple(int(x) for x in np.maximum(hi - lo, 1))); d2 = ImageDraw.Draw(k)
            for t in u - lo: d2.polygon([tuple(p) for p in t], fill=1)
            box = (int(lo[0]), int(lo[1]), int(lo[0]) + k.size[0], int(lo[1]) + k.size[1]); prev = np.asarray(idm.crop(box)); mk = np.asarray(k); s = prev[mk]; s = s[s > 0]
            if len(s):
                v, c = np.unique(s, return_counts=True)
                if c.max() > .4 * mk.sum() and rad(int(v[c.argmax()])) != rad(int(i)): uni[rad(int(i))] = rad(int(v[c.argmax()]))
            idm.paste(int(i), box, k)
    I = np.asarray(idm); full = I > 0; near = ndimage.distance_transform_edt(~full, return_distances=False, return_indices=True); I = I[near[0], near[1]]; C2 = C.copy(); rd = np.arange(n0); 
    for i in range(1, n0): rd[i] = rad(i)
    I = rd[I]; ao = 1 if O is None else .35 + .65 * O[..., 0]; mean = np.stack([ndimage.mean(np.where(full, C[..., k], np.nan)[full], I[full], np.arange(n0)) for k in range(3)], 1); mean = np.nan_to_num(mean, nan=.2); met = np.zeros(n0) if O is None else np.nan_to_num(ndimage.mean(O[..., 2][full], I[full], np.arange(n0)))
    q = C2 / np.maximum(mean[I], 1e-3); g = (lum(C2) / np.maximum(lum(mean)[I], 1e-3))[..., None]; q = g + (q - g) * croma; q = q * (ao[..., None] if O is not None else 1); q = np.clip(q * .5, 0, 1)
    for m in parti: m['media'] = mean[rd[m['_i']]]; m['met'] = met[rd[m['_i']]]
    r = .75 * np.ones(I.shape) if O is None else O[..., 1]; return q, np.stack([Nn[..., 0], 1 - Nn[..., 1], r], -1)
def impacca(parti, sorgenti, scale):
    """Ritaglia dalle texture grandi solo le isole usate e le dispone in un solo quadro; riscrive le UV."""
    R = []
    for m, src, sc in zip(parti, sorgenti, scale):
        L = isole(m['T'], len(m['V']))
        for i in np.unique(L[m['T'][:, 0]]):
            q = np.unique(m['T'][L[m['T'][:, 0]] == i]); u = m['U'][q]; lo, hi = u.min(0) - .003, u.max(0) + .003; R.append((m, src, q, lo, hi, np.ceil((hi - lo) * 2048 * (sc(m['V'][q]) if callable(sc) else sc)).astype(int) + 2))
    # isole che leggono lo stesso ritaglio (mani specchiate) condividono il posto
    uniq = []; 
    for r in sorted(R, key=lambda r: -r[5][1]):
        for h in uniq:
            if h[0] == id(r[1]) and (r[3] >= h[1] - .004).all() and (r[4] <= h[2] + .004).all(): h[4].append(r); break
        else: uniq.append([id(r[1]), r[3], r[4], r[5], [r], r[1]])
    C, N, x, y, hrow = np.full((LATO, LATO, 3), .5), np.tile(A([.5, .5, .6]), (LATO, LATO, 1)), 0, 0, 0
    for _, lo, hi, sz, rs, src in uniq:
        if x + sz[0] > LATO: x, y, hrow = 0, y + hrow, 0
        assert y + sz[1] <= LATO, 'quadro pieno'; box = tuple(float(v) for v in np.r_[lo, hi] * 2048); f = lambda im: np.stack([np.asarray(Image.fromarray(im[..., k].astype(np.float32)).resize((int(sz[0]), int(sz[1])), Image.LANCZOS, box=tuple(np.clip(box, 0, 2048)))) for k in range(3)], -1)
        C[y:y + sz[1], x:x + sz[0]] = f(src[0]); N[y:y + sz[1], x:x + sz[0]] = f(src[1]); 
        for m, _, q, *_ in rs: m['U2'][q] = (np.clip((m['U'][q] - lo) / (hi - lo), 0, 1) * sz + A([x, y])) / LATO
        hrow = max(hrow, sz[1]); x += sz[0]
    print('  pelle: righe usate', y + hrow, 'su', LATO); return np.clip(C, 0, 1), np.clip(N, 0, 1)
# --- moduli scolpiti qui (tools/arte/personaggi.py): stessi pezzi, nuove proporzioni ---
def leggi(p):
    b = gzip.decompress(Path(p).read_bytes()); n = int.from_bytes(b[:4], 'little'); h = json.loads(b[4:4 + n]); o = 4 + n; M = {}
    for k, m in h['m'].items():
        g = lambda key, t, c: np.frombuffer(b, t, m['n'] * c, o + m[key]).reshape(-1, c); M[k] = dict(V=A(m['lo']) + g('p', '<u2', 3) / 65535 * A(m['s']), N=g('r', 'i1', 3) / 127., C=g('c', 'u1', 3) / 255., Q=g('q', 'u1', 1)[:, 0], T=np.frombuffer(b, '<u2', m['t'], o + m['i']).reshape(-1, 3).astype(int), J=g('j', 'u1', 4), W=g('w', 'u1', 4) / 255.)
    return M, [q[0] for q in h['x']['ossa']], h['x']['slot'], {q[0]: A(q[2]) for q in h['x']['ossa']}
TESTA = {'elmo', 'elmo_chiuso', 'maschera', 'cappello', 'occhiali', 'lenti', 'benda'}
def adatta(m, nome, s, ossa, pv, sesso):
    if nome == 'manica_larga':  # il tappo della spalla scende sotto il giromanica del busto nuovo
        m = dict(m); V = m['V'].copy(); d = V[:, 1] - 1.11; k = d > 0; q = np.sign(V[:, 0]) * .19; V[k, 0] = q[k] + (V[k, 0] - q[k]) * (1 - np.clip(d[k] / .09, 0, 1) * .5); V[k, 2] *= 1 - np.clip(d[k] / .09, 0, 1) * .4; V[k, 1] = 1.11 + d[k] * .3; m['V'] = V
    V, n = m['V'], len(m['V']); wo = np.zeros((n, len(ossa))); np.add.at(wo, (np.arange(n)[:, None], m['J']), m['W']); wo /= np.maximum(wo.sum(1, keepdims=True), 1e-9); P = s.P; o = {b: wo[:, i] for i, b in enumerate(ossa)}
    # busto e bacino: quote rimappate sulle nuove articolazioni, spalle più strette, petto più avanti
    y = np.interp(V[:, 1], [0, .335, .68, .76, 1.11, 1.19, 1.5], [0, P['shinL'][1], P['hips'][1] + .005, P['spine1'][1] - .005, P['armL'][1] + .012, P['neck'][1] + .012, P['neck'][1] + .322]); kx = np.interp(V[:, 1], [.5, .78, 1.0, 1.2], [.98, .95, .9, .88] if sesso == 'M' else [1, .92, .8, .78]); kz = np.interp(V[:, 1], [.5, .85, 1.1], [1, 1, 1] if sesso == 'M' else [1, .95, .93]); dz = np.interp(V[:, 1], [.3, .8, 1.05, 1.2], [.0, .012, .02, .008])
    B = np.stack([V[:, 0] * kx, y, V[:, 2] * kz + dz], 1); out = np.zeros((n, 3)); W = np.zeros((n, len(NOMI))); tor = o['torso']
    if nome in TESTA: E0, E1, k = A([0, 1.314, .0745]), s.occhio, .985 if sesso == 'M' else .97; hd = E1 + (V - E0) * k
    else: hd = B
    out += (o['hips'] + tor + o['cape1'] + o['cape2'] + o['cape3'])[:, None] * B + o['head'][:, None] * hd
    for k in 'LR':
        for b, c, w in (('arm', 'fore', .95), ('fore', 'hand', .95), ('hand', None, 1.), ('leg', 'shin', 1.), ('shin', 'foot', 1.), ('foot', None, 1.)):
            p = pv[b + k]; l = 1. if c is None else (P[b + k][1] - P[c + k][1]) / (p[1] - pv[c + k][1]); q = P[b + k] + (V - p) * A([w, l, w]); out += o[b + k][:, None] * (q if not (nome.startswith('gonna') or nome in ('sopravveste', 'grembiule')) else B); W[:, IX[b + k]] += o[b + k]
    yb = B[:, 1]; a1 = ss(P['spine1'][1] - .03, P['spine1'][1] + .04, yb); a2 = ss(P['spine2'][1] - .03, P['spine2'][1] + .04, yb); a3 = ss(P['torso'][1] - .05, P['torso'][1] + .03, yb)
    if nome.startswith('corazza') or nome in ('zaino',): a1 = np.maximum(a1, ss(.86, .9, yb)); a2 = np.maximum(a2, ss(.88, .93, yb)); a3 = ss(.95, 1.03, yb)
    braccio = nome.startswith(('braccio', 'manica', 'fascia')); W[:, IX['hips']] += o['hips'] + (0 if braccio else tor * (1 - a1))
    if braccio:
        for k, sg in (('L', 1), ('R', -1)): W[:, IX['clav' + k]] += tor * (V[:, 0] * sg > 0)
    else: W[:, IX['spine1']] += tor * a1 * (1 - a2); W[:, IX['spine2']] += tor * a2 * (1 - a3); W[:, IX['torso']] += tor * a3
    W[:, IX['head']] += o['head']
    for c in ('cape1', 'cape2', 'cape3'): W[:, IX[c]] += o[c]
    if nome in ('gonna_lunga', 'gonna_vala', 'grembiule'):  # sotto il ginocchio la stoffa segue gli stinchi: da seduti ricade, invece di restare tesa in avanti
        z = P['shinL'][1]; h = ss(z + .05, z - .07, yb)
        for k in 'LR': f = W[:, IX['leg' + k]] * h * .92; W[:, IX['leg' + k]] -= f; W[:, IX['shin' + k]] += f
        f = W[:, IX['hips']] * h * .75; W[:, IX['hips']] -= f; W[:, IX['shinL']] += f / 2; W[:, IX['shinR']] += f / 2
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9); j, w = quattro(W); W4 = np.zeros_like(W); np.put_along_axis(W4, j, w, 1); v, nn = s.legatura(out, m['N'], W4); return dict(V=v, N=nn, C=m['C'], Q=m['Q'], T=m['T'], J=j, W=w, P=V)
def benda(teste, occ, vecchia):
    """Benda sull'occhio ricostruita sul cranio nuovo: un nastro teso attorno a testa e capelli e una toppa bombata."""
    H = np.concatenate([m['V'] for m in teste]); ey, ez = occ[1], occ[2]; px = -abs(occ[0]); H = H[~((np.abs(H[:, 0]) > .069) & (np.abs(H[:, 1] - ey + .012) < .045))]; n = 40; th = np.arange(n) / n * 2 * np.pi; r = np.full(n, .08); piano = lambda x, z: ey + .003 + .34 * (x - px) + .42 * (ez - z); a = np.arctan2(H[:, 0], H[:, 2]); hr = np.hypot(H[:, 0], H[:, 2])
    for _ in range(3):
        y = piano(np.sin(th) * r, np.cos(th) * r)
        for i in range(n): k = (np.abs(H[:, 1] - y[i]) < .012) & (np.abs((a - th[i] + np.pi) % (2 * np.pi) - np.pi) < .16); r[i] = hr[k].max() + .0035 if k.any() else r[i]
        r = np.maximum(r, (np.roll(r, 1) + np.roll(r, -1)) / 2)
    c = np.c_[np.sin(th) * r, piano(np.sin(th) * r, np.cos(th) * r), np.cos(th) * r]; d = np.c_[np.sin(th), np.zeros(n), np.cos(th)]; V = [c + A([0, .0052, 0]) - d * .003, c + A([0, .004, 0]), c - A([0, .004, 0]), c - A([0, .0052, 0]) - d * .003]; N = [d * .5 + A([0, .8, 0]), d, d, d * .5 - A([0, .8, 0])]; i = np.arange(n); j = (i + 1) % n; T = np.concatenate([np.concatenate([np.c_[q * n + i, (q + 1) * n + i, q * n + j], np.c_[q * n + j, (q + 1) * n + i, (q + 1) * n + j]]) for q in range(3)])
    k, m = 16, 4; u = A([1, 0, .34]); u /= ln(u); f = np.cross(u, A([0, 1., 0])) ; f = f if f[2] > 0 else -f; P0 = A([px, ey - .001, ez + .0135]); Pv, Pn_ = [P0 + f * .0075], [f]
    for q in range(1, m + 1):
        for w in range(k): t = w / k * 2 * np.pi; e = q / m; g = u * np.cos(t) * .0205 * e + A([0, 1, 0]) * np.sin(t) * .0175 * e; Pv.append(P0 + g + f * (.0075 * (1 - e ** 2.2) - .006 * (e == 1))); Pn_.append(f + g * 28)
    b = 4 * n; Tp = [[b, b + 1 + w, b + 1 + (w + 1) % k] for w in range(k)] + [t for q in range(m - 1) for w in range(k) for t in ([b + 1 + q * k + w, b + 1 + (q + 1) * k + w, b + 1 + q * k + (w + 1) % k], [b + 1 + q * k + (w + 1) % k, b + 1 + (q + 1) * k + w, b + 1 + (q + 1) * k + (w + 1) % k])]
    V, N, T = np.concatenate(V + [A(Pv)]), np.concatenate(N + [A(Pn_)]), np.concatenate([T, A(Tp)]); N /= ln(N)[:, None]; F = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); g = (F * N[T].mean(1)).sum(1) < 0; T[g] = T[g][:, ::-1]; z = len(V); J = np.zeros((z, 4), int); J[:, 0] = IX['head']; W = np.zeros((z, 4)); W[:, 0] = 1; return dict(V=V, N=N, C=np.tile(np.median(vecchia['C'], 0), (z, 1)), Q=np.full(z, vecchia['Q'][0]), T=T, J=J, W=W, P=V.copy())
ARMI = {'spada', 'spadone', 'pugnale', 'bastone', 'bastone_pastore', 'mazza', 'lancia', 'arco', 'libro'}
COMUNI = {'corazza_usata', 'braccio_usato', 'schinieri_usati', 'sopravveste', 'gonna_lunga', 'gonna_corta', 'mantello', 'mantella', 'cappuccio_giu', 'cappuccio_mantello', 'manica_larga', 'occhiali', 'borsa', 'zaino', 'cintura'}
SOLO_M = {'corazza', 'braccio_piastre', 'schinieri', 'gonna_piastre', 'croce', 'fascia', 'mantello_lacero', 'mantella_corta', 'elmo', 'elmo_chiuso', 'maschera', 'cappello', 'benda', 'cintura_doppia', 'busto_giacca', 'busto_camicia'}
# pezzi che nessun personaggio indossa: restano fuori dal gioco per alleggerire il caricamento. Se un aspetto nuovo ne chiede uno, il gioco dice quale manca: basta toglierlo da qui.
NON_USATI = set('busto_camicia busto_giacca c_guanti_f ch_lunghi ch_rasati_f cintura_donna_f cintura_doppia gonna_corta gonna_corta_f mantella_f r_busto_f r_cappuccio r_cappuccio_f r_cinghia2_f r_cinghia_f r_gambe_f r_maniche_f r_spallaccio r_spallaccio_f r_stivali_f zaino_f'.split())
SOLO_F = {'gonna_vala', 'mantello_vala', 'mantella_vala', 'lenti', 'scialle', 'grembiule', 'cintura_donna'}
# --- animazioni ---
FPS = 24; CLIP = {'Idle_Loop': 'attesa', 'Idle_Talking_Loop': 'parla', 'Walk_Loop': 'passo', 'Walk_Formal_Loop': 'passo2', 'Jog_Fwd_Loop': 'corsa', 'Sword_Idle': 'guardia', 'Sword_Attack': 'colpo', 'Spell_Simple_Enter': 'magia_a', 'Spell_Simple_Shoot': 'magia_c', 'Spell_Simple_Exit': 'magia_d', 'Hit_Chest': 'petto', 'Hit_Head': 'testa', 'Death01': 'cade', 'Interact': 'usa', 'Fixing_Kneeling': 'ginocchio', 'Sitting_Idle_Loop': 'seduto', 'Sitting_Talking_Loop': 'seduto_parla'}
def aq(R):
    """Matrici -> quaternioni, con segno continuo nel tempo."""
    from scipy.spatial.transform import Rotation as Ro; q = Ro.from_matrix(R).as_quat()
    for i in range(1, len(q)):
        if q[i] @ q[i - 1] < 0: q[i] = -q[i]
    return q if q[0, 3] >= 0 else -q
CLIP2 = {'Sword_Regular_A': 'taglio_a', 'Sword_Regular_A_Rec': 'taglio_a2', 'Sword_Regular_B': 'taglio_b', 'Sword_Regular_B_Rec': 'taglio_b2', 'Sword_Regular_C': 'taglio_c', 'Sword_Block': 'blocca', 'Hit_Knockback': 'sbalzo', 'LayToIdle': 'rialza', 'Idle_FoldArms_Loop': 'braccia', 'Zombie_Idle_Loop': 'vuoto', 'Zombie_Walk_Fwd_Loop': 'vuoto_passo', 'Zombie_Scratch': 'vuoto_colpo', 'Chest_Open': 'apre', 'Sword_Dash': 'slancio', 'Farm_Harvest': 'raccolto'}
def animazioni(G2, s):
    """Registrazioni dei due pacchetti (stesso scheletro, stessa posa di riposo) riportate sullo scheletro del gioco."""
    head, buf, o = {}, [], 0
    for g, CL in G2: o, nb = _animazioni(g, s, CL, head, buf, o)
    h = json.dumps(dict(ossa=nb, clip=head), separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); raw = len(h).to_bytes(4, 'little') + h + b''.join(buf); p = ROOT / 'src/assets/arte/animazioni.bin'; p.write_bytes(gzip.compress(raw, 9, mtime=0)); print('animazioni', len(head), len(raw) // 1024, 'KB ->', p.stat().st_size // 1024, 'KB')
def _animazioni(g, s, CLIP, head, buf, o):
    mb = g.bind(); k = SC * (s.j['hips'][1] / SC) / mb['pelvis'][1, 3]; nb = [n for n in NOMI if n in DA]; print('  scala bacino', round(k, 3))
    for a in g.j['animations']:
        if a['name'] not in CLIP: continue
        d, R, P = g.clip(a, FPS); G = {n: R[DA[n]] @ Scheletro.rif[n].T for n in nb}
        for k2 in 'LR':  # seconda falange: media con la terza
            for b, q in (('idB', 'index_03'), ('fiB', 'middle_03')): x = R[f'{q}_{k2.lower()}'] @ Scheletro.rif[b + k2].T; u, _, v = np.linalg.svd(G[b + k2] * .6 + x * .4); G[b + k2] = u @ v
        q = np.stack([aq(np.einsum('nji,njk->nik', G[PADRE[n]], G[n]) if PADRE[n] else G[n]) for n in nb], 1); hip = P['pelvis'] * k - A([0, s.P['hips'][1], 0]); hip[:, 2] -= mb['pelvis'][2, 3] * k; n = len(q); e = {}
        if a['name'] in ('Zombie_Walk_Fwd_Loop', 'Walk_Loop', 'Walk_Formal_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop'):
            v = []; ap = {}
            for k2 in 'LR':
                l = k2.lower(); t = np.stack([P[f'foot_{l}'], P[f'ball_{l}']], 1) * k; y = np.minimum(t[:, 0, 1] - mb['foot_l'][1, 3] * k, t[:, 1, 1] - mb['ball_l'][1, 3] * k); vz = np.gradient(t[:, 1, 2], d / (n - 1)); giu = (y < y.min() + .022) & (vz < 0); v += list(-vz[giu]); ap[k2] = giu
            vel = float(np.median(v)); e = dict(v=round(vel, 3))
            for k2 in 'LR':
                gi = ap[k2][:-1]; st = [i for i in range(len(gi)) if gi[i] and not gi[i - 1]]; best = max(((i, next((z for z in range(1, len(gi)) if not gi[(i + z) % len(gi)]), len(gi))) for i in st), key=lambda x: x[1]) if st else (0, 1); e[k2] = [round(best[0] / (n - 1), 3), round(best[1] / (n - 1), 3)]
            print('  ', CLIP[a['name']], 'durata', round(d, 2), e)
        dat = np.concatenate([np.round(q.reshape(n, -1) * 32767), np.round(hip * 20000)], 1).astype('<i2').tobytes(); head[CLIP[a['name']]] = dict(n=n, d=round(d, 3), o=o, **e); buf.append(dat); o += len(dat)
    return o, nb
def main(d, d2):
    trova = lambda n, *no: next(p for p in sorted(Path(d).rglob(n)) if not any(x in str(p) for x in no)); vec, ossa, SLOT, pv = leggi(ROOT / 'art/modelli/moduli.bin'); sl = {n: i for i, n in enumerate(SLOT)}; leg = lambda n: next(p for p in Path(d).rglob(n) if 'Legacy' in str(p) and 'Outfits' in str(p)); out = {}; tex = {'Peasant': [], 'Ranger': []}; pelle, capelli = [], []; SK = {}
    Pn = lambda n: next(p for p in sorted(Path(d).rglob(n)) if 'Unreal' not in str(p))
    piedi = lambda V: V
    for ses, g in (('M', 'Male'), ('F', 'Female')):
        s = SK[ses] = Scheletro(Gltf(leg(f'{g}_Ranger.gltf'))); f = '' if ses == 'M' else '_f'; W0 = s
        def rete(nome, V, N, U, T, w, slot, lista, near, far, seg=None):
            u = np.unique(T); r = np.full(len(V), -1); r[u] = np.arange(len(u)); m = dict(V=V[u] * SC, N=N[u], U=U[u] % 1.0000001 if U.max() > 1.5 else np.clip(U[u], 0, 1), T=r[T], WW=pesi(w, len(V))[u], nome=nome, slot=slot, near=near, far=far); lista.append(m); return m
        for o in ('Peasant', 'Ranger'):
            for nm, mt, V, N, U, T, w in Gltf(leg(f'{g}_{o}.gltf')).meshes():
                k = nm.split('_', 2)[2].replace('Feet_Boots', 'Feet').replace('Body_Belt_1', 'Belt').replace('Body_Belt_2', 'Belt2').replace('Acc_Pauldrons', 'Pauldron').replace('Acc_Pauldron', 'Pauldron')
                if 'Regular' in mt:
                    rete(('avambracci' if o == 'Peasant' else 'dita') + f, V, N, U, T, w, 'pelle', pelle, 2600 if o == 'Peasant' else 1300, 420 if o == 'Peasant' else 220)['src'] = f'T_Regular_{g}'; x = np.abs(V[:, 0]) > (.665 if ses == 'M' else .62)
                    if o == 'Peasant': rete('mani' + f, V, N, U, T[x[T].all(1)], w, 'pelle', pelle, 1900, 320)['src'] = f'T_Regular_{g}'
                    continue
                lim = {'Arms': (2200, 420), 'Body': (3000, 520), 'Feet': (2600 if o == 'Peasant' else 4200, 480), 'Legs': (1400, 300), 'Belt': (500, 120), 'Belt2': (500, 120), 'Arms_Bracer': (2000, 320), 'Head_Hood': (1700, 340), 'Pauldron': (900, 200)}[k]
                if k == 'Arms':  # maniche e guanti separati: chi ha le mani nude usa la pelle
                    L = isole(T, len(V)); cx = np.bincount(L[T].ravel(), np.abs(V[T, 0]).ravel()) / np.maximum(np.bincount(L[T].ravel()), 1); gu = cx[L[T[:, 0]]] > (.6 if o == 'Ranger' else .455)
                    for q, z, a, b in (('maniche', ~gu, 1500, 300), ('guanti', gu, 2200, 360)):
                        if z.any(): rete(('c_' if o == 'Peasant' else 'r_') + q + f, V, N, U, T[z], w, (o, k), tex[o], a, b)
                    continue
                rete(('c_' if o == 'Peasant' else 'r_') + {'Arms': 'braccia', 'Body': 'busto', 'Feet': 'stivali', 'Legs': 'gambe', 'Belt': 'cinghia', 'Belt2': 'cinghia2', 'Arms_Bracer': 'bracciali', 'Head_Hood': 'cappuccio', 'Pauldron': 'spallaccio'}[k] + f, V, N, U, T, w, (o, k), tex[o], *lim)
        occ = None
        for nm, mt, V, N, U, T, w in Gltf(trova(f'Superhero_{g}_FullBody.gltf')).meshes():
            if 'uper' in nm:
                h = w['neck_01'] + w['Head']; rete('testa' + f, V, N, U, T[(h > .12)[T].all(1)], w, 'pelle', pelle, 3600, 620)['src'] = f'T_Superhero_{g}'
                q = pelle[-1]['V']; y, x = q[:, 1], np.abs(q[:, 0]); lim = np.interp(y, *(([1.2, 1.26, 1.3, 1.32], [.064, .069, .062, .058]) if ses == 'M' else ([1.19, 1.23, 1.25, 1.26], [.05, .047, .043, .042]))); k = (x > lim) & (y < (1.32 if ses == 'M' else 1.26)); q[k, 0] = np.sign(q[k, 0]) * (lim[k] + (x[k] - lim[k]) * .1)  # collo senza trapezi: devono sparire sotto baveri e colletti
                if ses == 'F': rete('avambracci_f', V, N, U, T[(np.abs(V[:, 0]) > .47)[T].all(1)], w, 'pelle', pelle, 2600, 420)['src'] = f'T_Superhero_{g}'; rete('mani_f', V, N, U, T[(np.abs(V[:, 0]) > .62)[T].all(1)], w, 'pelle', pelle, 1900, 320)['src'] = f'T_Superhero_{g}'
            elif 'brow' in nm: rete('ciglia' + f, V, N, U, T, w, 'capelli', capelli, 420, 80)['src'] = 1 if ses == 'M' else 2
            else: rete('occhi' + f, V, N, U % 1, T, w, 'occhio', pelle, 768, 120)['src'] = 'T_Eye'; e = V[V[:, 0] > 0]; occ = (e.min(0) + e.max(0)) / 2 * SC
        s.occhio = A([0, occ[1], occ[2]]) @ s.M[IX['head']][:3, :3].T + s.M[IX['head']][:3, 3]; s.occ = occ
        for h in (('Hair_SimpleParted', 'Hair_Buzzed', 'Hair_Beard', 'Hair_Long') if ses == 'M' else ('Hair_Long', 'Hair_Buns', 'Hair_BuzzedFemale')):
            nm, mt, V, N, U, T, w = Gltf(trova(h + '.gltf', 'Origin at 0')).meshes()[0]
            if 'Buzzed' in h: V = V + N * .0022  # il cranio non deve affiorare
            if ses == 'M' and h == 'Hair_Long': V = V * A([1.0, 1.0, 1.0]) + A([0, .045, .002])
            rete({'Hair_SimpleParted': 'ch_riga', 'Hair_Buzzed': 'ch_rasati', 'Hair_BuzzedFemale': 'ch_rasati', 'Hair_Beard': 'ch_barba', 'Hair_Long': 'ch_lunghi', 'Hair_Buns': 'ch_crocchie'}[h] + f, V, N, U, T, w, 'barba' if 'Beard' in h else 'capelli', capelli, len(T), 260)['src'] = 1 if mt.endswith('1') else 2
            if h == 'Hair_Buns':  # una sola crocchia, bassa sulla nuca, per le adulte
                a = (V[:, 0] < -.054) & (V[:, 1] > 1.655); i0 = np.unique(np.round(V, 4), axis=0, return_inverse=True)[1].ravel(); L = isole(i0[T], i0.max() + 1)[i0]; tieni = [k for k in np.unique(L) if V[L == k][:, 0].max() < -.05]; via = [k for k in np.unique(L) if V[L == k][:, 0].min() > .05]; b = np.isin(L, tieni); V2 = V.copy(); V2[b] = (V[b] - V[b].mean(0)) * A([1.05, .95, .8]) + A([0, 1.69, -.128]); m = rete('ch_crocchia_f', V2, N, U, T[~np.isin(L[T[:, 0]], via)], w, 'capelli', capelli, len(T), 260); m['src'] = 1 if mt.endswith('1') else 2
    # colori
    img = lambda a: Image.fromarray(np.round(np.clip(a, 0, 1) * 255).astype('u1')); col, nor = [], []
    for o in ('Peasant', 'Ranger'):
        c, n = dipingi(tex[o], Pn(f'T_{o}_BaseColor.png'), Pn(f'T_{o}_Normal.png'), Pn(f'T_{o}_ORM.png'), .45); col.append(c); nor.append(n)
        for m in tex[o]:
            k = m['slot'][1]; c = m['media'] ** (1 / 2.2) * 255; L = lum(c); y = m['V'][:, 1] / SC; x = np.abs(m['V'][:, 0]) / SC; met = m['met'] > .5; verde = c[:, 1] > c[:, 0] * 1.25
            if o == 'Peasant': q = {'Arms': np.where(np.full(len(c), 'guanti' in m['nome']), 'mani', np.where(L > 105, 'braccia', 'finitura')) if m['nome'].endswith('_f') else np.full(len(c), 'braccia'), 'Body': np.where(L > 118, 'camicia', np.where(L < 42, 'cintura', 'busto')) if m['nome'].endswith('_f') else np.where(L > 80, 'busto', np.where((y < 1.17) & (y > 1.03), 'cintura', 'finitura')), 'Legs': np.full(len(c), 'gambe'), 'Feet': np.full(len(c), 'stivali')}[k]
            else: q = {'Arms': np.where(verde, 'braccia', 'mani' if 'guanti' in m['nome'] else 'camicia'), 'Body': np.where(verde, 'busto', np.where(y < 1.08, 'finitura', 'cintura')), 'Legs': np.full(len(c), 'gambe'), 'Head_Hood': np.full(len(c), 'cappuccio')}.get(k, np.full(len(c), 'stivali' if k == 'Feet' else 'cintura'))
            q = np.where(met, 'acciaio', q); m['Q'] = A([sl[z] for z in q]); a = np.zeros(len(c)); Tv = m['V'][m['T']]; ar = ln(np.cross(Tv[:, 1] - Tv[:, 0], Tv[:, 2] - Tv[:, 0])); np.add.at(a, m['T'].ravel(), np.repeat(ar, 3)); r = np.ones(len(c)); lm = lum(m['media'])
            for z in np.unique(q): i = q == z; r[i] = lm[i] / max(1e-4, (lm[i] * a[i]).sum() / max(1e-9, a[i].sum()))
            m['C'] = np.repeat((np.clip(r, .42, 1.55) / 1.6)[:, None], 3, 1); m['strato'] = 0 if o == 'Peasant' else 1; m['metallo'] = met
    src = {}
    for m in pelle:
        n = m['src']
        if n not in src:
            if n == 'T_Eye': c = lin(foto(trova('T_Eye_Brown.png'), 2048)); no = np.tile(A([.5, .5, .25]), (2048, 2048, 1)); yy, xx = np.mgrid[:2048, :2048] / 2048; r = np.hypot(xx - .5, yy - .505); iri = r < .108; l = lum(c)[..., None]; c = np.where(iri[..., None], l / l[iri].mean() * .5, np.clip(c / lin(A([.86, .84, .8])) * .5, 0, 1)); src[n] = (np.clip(c, 0, 1), no)
            else:
                nome = next(p.name for q in ('_Light_BaseColor.png', '_Ligh.png', '_Dark_BaseColor.png') for p in Path(d).rglob(n + q)); c = lin(foto(trova(nome), 2048)); no = foto(Pn(n + '_Normal.png'), 2048); ro = foto(Pn(n + '_Roughness.png'), 2048)[..., 0]; u = np.concatenate([(p['U'] * 2047).astype(int) for p in pelle if p['src'] == n]); b = c[u[:, 1], u[:, 0]]; b = np.median(b, 0); src[n] = (np.clip(c / b * .5, 0, 1), np.stack([no[..., 0], 1 - no[..., 1], np.clip(ro * 1.05, 0, 1)], -1))
        m['U2'] = m['U'].copy(); m['strato'] = 2; m['metallo'] = np.zeros(len(m['V']), bool); m['Q'] = np.full(len(m['V']), sl['pelle']); m['C'] = np.full((len(m['V']), 3), 1 / 1.6)
        if n == 'T_Eye': m['Q'] = np.where(np.hypot(m['U'][:, 0] - .5, m['U'][:, 1] - .505) < .1, sl['iride'], sl['occhio'])
    c, n = impacca(pelle, [src[m['src']] for m in pelle], [.24 if m['src'] == 'T_Eye' else (lambda V, h='testa' in m['nome']: .5 if h and V[:, 2].max() > .07 and np.ptp(V[:, 1]) > .12 else .3) for m in pelle]); col.append(c); nor.append(n)
    for m in pelle: m['U'] = m['U2']
    ca, na = [], []
    for k in (1, 2):
        P = [m for m in capelli if m['src'] == k]; b, no = foto(trova(f'T_Hair_{k}_BaseColor.png', 'Godot - UE')), foto(Pn(f'T_Hair_{k}_Normal.png')); l = lum(lin(b)); l = l / np.median(l) * .5; h = lambda a: np.stack([np.asarray(Image.fromarray(a[..., z].astype(np.float32)).resize((512, 1024), Image.LANCZOS)) for z in range(3)], -1); ca.append(h(np.repeat(l[..., None], 3, 2))); na.append(h(np.stack([no[..., 0], 1 - no[..., 1], np.full(l.shape, .62)], -1)))
        for m in P: m['U'] = m['U'] * A([.5, 1]) + A([.5 * (k - 1), 0]); m['strato'] = 3; m['metallo'] = np.zeros(len(m['V']), bool); m['Q'] = np.full(len(m['V']), sl[m['slot']]); m['C'] = np.full((len(m['V']), 3), 1 / 1.6)
    col.append(np.concatenate(ca, 1)); nor.append(np.concatenate(na, 1)); T = ROOT / 'art/texture'; img(np.concatenate(col)).save(T / 'pg_colore.webp', quality=86, method=6); img(np.concatenate(nor)).save(T / 'pg_normale.webp', quality=88, method=6); print('texture', [(T / f'pg_{q}.webp').stat().st_size // 1024 for q in ('colore', 'normale')], 'KB')
    # reti: piena e alleggerita
    for m in tex['Peasant'] + tex['Ranger'] + pelle + capelli:
        b = {k: m[k] for k in ('V', 'N', 'U', 'T', 'C', 'Q', 'WW', 'metallo')}
        for suf, lim in (('', m['near']), ('_b', m['far'])): r = riduci(b, lim); j, w = quattro(r['WW']); base = m['nome'] + suf; out[base] = dict(V=r['V'], N=r['N'], C=r['C'], Q=r['Q'], T=r['T'], J=j, W=w, U=r['U'], L=m['strato'], met=r['metallo'])
    for ses, f in (('M', ''), ('F', '_f')):
        for n in sorted((COMUNI | (SOLO_M if ses == 'M' else SOLO_F))):
            for l in ('', '_b'): out[n + f + l] = adatta(vec[n + l], n, SK[ses], ossa, pv, ses)
    for l in ('', '_b'): out['benda' + l] = benda([out['testa'], out['ch_rasati']], [.0315 if SK['M'].occ[0] < .01 else SK['M'].occ[0], *SK['M'].occ[1:]], out['benda' + l])
    # stole e grembiule poggiano sopra ciò che coprono, senza lasciarlo affiorare; lo spostamento è sfumato sui vicini
    for n, base, gap, lim in (('scialle_f', ('c_busto_f',), .013, .125), ('mantella_f', ('c_busto_f',), .012, .125), ('mantella_vala_f', ('c_busto_f',), .012, .125), ('grembiule_f', ('c_busto_f',), .014, 1.)):
        for l in ('', '_b'):
            if n + l not in out: continue
            B = [out[k] for k in base]; Vb, Nb = np.concatenate([q['V'] for q in B]), np.concatenate([q['N'] for q in B]); m = out[n + l]; V = m['V']; _, i0 = np.unique(np.round(V, 4), axis=0, return_inverse=True); i0 = i0.ravel(); E = np.unique(np.sort(np.concatenate([i0[m['T']][:, a] for a in ([0, 1], [1, 2], [0, 2])]), 1), axis=0); nv = i0.max() + 1; D = np.zeros((nv, 3)); P0 = np.zeros((nv, 3)); P0[i0] = V; f = 1 - ss(lim - .04, lim, np.abs(P0[:, 0]))
            for _ in range(6):
                dist, i = cKDTree(Vb).query(P0 + D); e = ((P0 + D - Vb[i]) * Nb[i]).sum(1); D += Nb[i] * (np.where(dist < .07, np.clip(gap - e, 0, .05), 0) * f)[:, None]
                Q, c = D.copy(), np.ones(nv); np.add.at(Q, E[:, 0], D[E[:, 1]]); np.add.at(Q, E[:, 1], D[E[:, 0]]); np.add.at(c, E.ravel(), 1); D = np.maximum(ln(D), 1e-9)[:, None] * Q / np.maximum(ln(Q), 1e-9)[:, None] * .5 + Q / c[:, None] * .5
            m['V'] = V + D[i0]
    for n in ARMI:
        for l in ('', '_b'): out[n + l] = vec[n + l]
    from pack import pack; pack('personaggi', {k: v for k, v in out.items() if k.removesuffix('_b') not in NON_USATI}, dict(ossa={k: s.esporta() for k, s in SK.items()}, occhio={k: [round(float(x), 5) for x in s.occ] for k, s in SK.items()}, slot=SLOT)); animazioni([(Gltf(trova('UAL1_Standard.glb')), CLIP), (Gltf(next(Path(d2).rglob('UAL2_Standard.glb'))), CLIP2)], SK['M'])
if __name__ == '__main__' and len(sys.argv) > 2: main(*sys.argv[1:3])
