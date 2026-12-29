"""Alberi, cespugli, erbe, fiori, funghi e rocce dal «Stylized Nature MegaKit» di Quaternius (CC0), riportati alla scala, al peso e ai colori del gioco.
Uso: python3 -I tools/arte/natura.py <cartella con glTF/ e Textures/> <cartella glTF del Medieval Village MegaKit>   →  src/assets/arte/natura.bin, art/texture/nt_colore.webp, art/texture/nt_rilievo.webp"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np; from PIL import Image; from scipy import ndimage as nd; from scipy.spatial import cKDTree
from gltf import Gltf; from pacchetti import riduci, isole, lin; from pack import pack
ROOT = Path(__file__).resolve().parents[2]; A = np.array; L = 512
CORT, CONT, FOGLIA, TONDA, PINO, PIANTE, FIORI, FUNGHI = range(64, 72); ROCCIA, FOGLIAME = 1, 11
hexl = lambda h: lin(A([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.); enc = lambda c: np.sqrt(np.clip(c / 1.4, 0, 1)); norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

# --- texture: ogni strato è neutro (media .5), la tinta sta nei vertici; la trasparenza va nel terzo canale del rilievo ---
def immagine(src, n, modo='RGBA'): return np.asarray(Image.open(src / 'Textures' / f'{n}.png').convert(modo).resize((L, L), Image.LANCZOS)).astype(float) / 255
def allarga(c, a):
    """Stende il colore oltre il bordo del ritaglio, perché le mipmap non lo sporchino."""
    i = nd.distance_transform_edt(a < .5, return_distances=False, return_indices=True); return c[tuple(i)]
def foglioline(a, seme):
    """Il pacchetto dà sagome piatte: qui ricevono nervatura, bordo più scuro e un tono per foglia."""
    r = np.random.default_rng(seme); lab, n = nd.label(a > .5); out = np.full(a.shape, .5); yy, xx = np.mgrid[:L, :L]
    for i in range(1, n + 1):
        m = lab == i
        if m.sum() < 60: continue
        p = np.c_[xx[m], yy[m]].astype(float); c = p.mean(0); w, v = np.linalg.eigh(np.cov((p - c).T)); u, t = (p - c) @ v[:, 1], (p - c) @ v[:, 0]; s = np.sqrt(w); d = nd.distance_transform_edt(m)[m]; d /= d.max()
        ven = np.exp(-(t / (.09 * s[0] + 1)) ** 2) * .16; lat = (np.sin((u + np.abs(t) * 1.1) / (s[1] * .16)) > .55) * .05; out[m] = (.36 + .15 * np.sqrt(d) + ven + lat + t / s[0] * .025) * r.uniform(.84, 1.16)
    return out
def aghi(a):
    """Rametto d'abete: aghi inclinati ai due lati del rachide, con il bordo sfrangiato."""
    yy, xx = np.mgrid[:L, :L]; cx = np.where(a > .5, xx, np.nan); mid = np.nanmean(cx, 1); mid = np.interp(np.arange(L), np.flatnonzero(~np.isnan(mid)), mid[~np.isnan(mid)]); mid = nd.gaussian_filter(mid, 20)[:, None]; t = np.abs(xx - mid); q = np.sin((yy + t * .75) * 2 * np.pi / 15 + np.sign(xx - mid)); d = nd.distance_transform_edt(a > .5)
    c = .34 + .16 * (q * .5 + .5) + .12 * np.exp(-(t / 5) ** 2) + .1 * np.clip(d / 60, 0, 1); return c, np.where((d < 26) & (q < -.25), 0, a)
def neutro(c, a, sigma=70, k=.75):
    l = c @ A([.2126, .7152, .0722]); m = nd.gaussian_filter(l * a, sigma) / np.maximum(nd.gaussian_filter(a, sigma), 1e-3); return np.clip(.5 * (l / np.maximum(m, 1e-3)) ** k, 0, 1)
def texture(src, vill):
    C, R = [], []; flat = lambda: np.full((L, L, 2), .5)
    for n, g in (('Bark_NormalTree', 1.), ('Bark_DeadTree', 1.)):
        c = neutro(lin(immagine(src, n, 'RGB')), np.ones((L, L)), 90, .8); C.append(np.repeat(c[..., None], 3, 2)); R.append(np.dstack([immagine(src, n + '_Normal', 'RGB')[..., :2], np.ones((L, L))]))
    for n, s in (('Leaves_NormalTree_C', 3), ('Leaves_TwistedTree_C', 5)): a = immagine(src, n)[..., 3]; C.append(np.repeat(allarga(foglioline(a, s), a)[..., None], 3, 2)); R.append(np.dstack([flat(), a]))
    a = immagine(src, 'Leaf_Pine_C')[..., 3]; c, a = aghi(a); C.append(np.repeat(allarga(c, a)[..., None], 3, 2)); R.append(np.dstack([flat(), a]))
    q = immagine(src, 'Leaves'); a = q[..., 3]; C.append(np.repeat(allarga(neutro(lin(q[..., :3]), a, 26, .8), a)[..., None], 3, 2)); R.append(np.dstack([flat(), a]))
    q = immagine(src, 'Flowers'); a = q[..., 3]; c = lin(q[..., :3]); c = c * .7 + (c @ A([.2126, .7152, .0722]))[..., None] * .3; C.append(allarga(c * .5, a)); R.append(np.dstack([flat(), a]))
    c = lin(immagine(src, 'Mushrooms', 'RGB')); c = c * .6 + (c @ A([.2126, .7152, .0722]))[..., None] * .4; C.append(c * .5); R.append(np.dstack([flat(), np.ones((L, L))]))
    a = np.asarray(Image.open(vill / 'T_VineLeaf_png.png').convert('RGBA').resize((L, L), Image.LANCZOS)).astype(float)[..., 3] / 255; C.append(np.repeat(allarga(foglioline(a, 11), a)[..., None], 3, 2)); R.append(np.dstack([flat(), a]))
    for n, S, q in (('nt_colore', C, 82), ('nt_rilievo', R, 82)): f = ROOT / f'art/texture/{n}.webp'; Image.fromarray(np.round(np.clip(np.concatenate(S), 0, 1) * 255).astype('u1')).save(f, quality=q, method=6); print(n, f.stat().st_size // 1024, 'KB')

# --- reti ---
def prendi(src, n, mat, k):
    """Parte di un modello con quel materiale: metri del gioco, uv, triangoli."""
    for _, mt, V, N, U, T, _ in Gltf(src / 'glTF' / f'{n}.gltf').meshes():
        if mat in mt: return dict(V=V * k, N=norm(N), U=U, T=T)
def rete(V, N, U, T, strato, C, S): n = len(V); return dict(V=A(V, float), N=norm(A(N, float)), U=np.c_[U, np.zeros(n)] if U is not None else None, T=A(T, int), Q=np.full(n, strato), C=np.broadcast_to(C, (n, 3)).astype(float), S=np.broadcast_to(S, n).astype(float))
def unisci(*M):
    o = np.cumsum([0] + [len(m['V']) for m in M]); d = {k: np.concatenate([m[k] for m in M]) for k in 'VNQCS'}; d['T'] = np.concatenate([m['T'] + o[i] for i, m in enumerate(M)]); d['P'] = np.concatenate([m['U'] if m['U'] is not None else m['V'] for m in M]); d['C'] = enc(d['C']); return d
ondula = lambda V, f=2.1: .5 + .5 * np.sin(V[:, 0] * f + 1.3) * np.cos(V[:, 2] * f * 1.2) * np.sin(V[:, 1] * f * .8 + .7)
def corteccia(b, quanti, colore, strato, H, forza=.35):
    """Tronco e rami: alleggeriti, più scuri al piede e nelle biforcazioni."""
    b = riduci(b, quanti); V = b['V']; h = np.clip(V[:, 1] / H, 0, 1); c = hexl(colore) * (.62 + .38 * np.clip(h * 5, 0, 1) + .22 * ondula(V))[:, None]; U = b['U'].copy(); return rete(V, b['N'], U, b['T'], strato, c, forza * h ** 1.7)
def quadri(f): i = np.unique(np.round(f['V'], 5), axis=0, return_inverse=True)[1].ravel(); return isole(i[f['T']], i.max() + 1)[i]
def chioma(f, strato, tinte, tieni, ingr, H, seme, forza=1.):
    """Fronde a ritaglio: se ne tiene una parte, ingrandita; ombra verso il cuore della chioma, tinta diversa per ciuffo."""
    r = np.random.default_rng(seme); I = quadri(f); ids = np.unique(I); keep = r.permutation(ids)[:round(len(ids) * tieni)]; m = np.isin(I, keep); mp = np.cumsum(m) - 1; T = f['T']; T = mp[T[m[T[:, 0]]]]; V, N, U, I = f['V'][m], f['N'][m], f['U'][m], I[m]
    _, I = np.unique(I, return_inverse=True); n = np.bincount(I); c = np.stack([np.bincount(I, V[:, a]) / n for a in range(3)], 1); V = c[I] + (V - c[I]) * ingr
    cen = A([np.median(c[:, 0]), np.percentile(c[:, 1], 40), np.median(c[:, 2])]); e = (c - cen) / np.maximum(c.std(0) * 1.9, 1e-3); d = np.linalg.norm(e, axis=1); P = A([hexl(t) for t in tinte]); g = np.clip(ondula(c, 1.7) * .75 + r.random(len(c)) * .45 - .1, 0, .999) * (len(P) - 1); j = g.astype(int); col = P[j] + (P[np.minimum(j + 1, len(P) - 1)] - P[j]) * (g - j)[:, None]
    ao = np.clip(.34 + .5 * d + .24 * np.clip(e[:, 1], -1, 1), .26, 1.12) * r.uniform(.86, 1.14, len(c)); col = col * ao[:, None]; loc = np.linalg.norm(V - c[I], axis=1); loc /= loc.max(); return rete(V, N, U, T, strato, col[I], np.clip(forza * (.35 * np.clip(V[:, 1] / H, 0, 1) ** 1.5 + .4 * loc), 0, 1))
def albero(src, n, k, tr, tieni, ingr, corte, tinte, seme, strato=CORT, foglia=FOGLIA, mat='Leaves'):
    b = prendi(src, n, 'Bark', k); H = b['V'][:, 1].max(); M = [corteccia(b, tr, corte, strato, H)]
    if tinte: M.append(chioma(prendi(src, n, mat, k), foglia, tinte, tieni, ingr, H, seme))
    return unisci(*M)
def carta(c, su, lato, w, h, n, uv=(0, 0, 1, 1), piega=0., seg=1):
    """Striscia di «seg» quadri: base in c, verso su, larga w, alta h; piega la incurva lungo la normale."""
    t = np.linspace(0, 1, seg + 1); V = np.concatenate([c + su * h * t[:, None] + lato * s * w / 2 + n * piega * (t ** 2)[:, None] for s in (-1, 1)]); U = np.concatenate([np.c_[np.full(seg + 1, uv[0] if s < 0 else uv[2]), uv[3] + (uv[1] - uv[3]) * t] for s in (-1, 1)]); i = np.arange(seg); T = np.concatenate([np.c_[i, i + seg + 1, i + 1], np.c_[i + 1, i + seg + 1, i + seg + 2]]); return V, U, T
def cipresso(seme, H):
    """Il pacchetto non ha cipressi: fuso scuro rivestito con i rametti d'abete."""
    r = np.random.default_rng(seme); R = lambda y: .43 * np.sin(np.pi * np.clip((y / H) ** .72, 0, 1)) ** .8 + .02; Vs, Us, Ts, Ns, Cs, Ss, o = [], [], [], [], [], [], 0; P = [hexl(t) for t in ('#26382b', '#31483a', '#3d5442')]
    for i in range(170):
        y = .16 + (H - .55) * (i / 170) ** .92; a = i * 2.39996 + r.uniform(-.3, .3); d = A([np.cos(a), 0, np.sin(a)]); q = R(y) * r.uniform(.62, .95); up = norm(A([0, 1, 0]) + d * r.uniform(.12, .4)); s = np.cross(up, d); w = r.uniform(.24, .36); h = r.uniform(.42, .62); V, U, T = carta(A([0, y, 0]) + d * q, up, norm(s), w, h, d, (.17, 0, .83, 1), -.07, 2); Vs.append(V); Us.append(U); Ts.append(T + o); o += len(V); Ns.append(norm(V * A([1, 0, 1]) + A([0, .16, 0]))); k = (.55 + .6 * np.clip((V[:, 1] - y) / h, 0, 1)) * r.uniform(.8, 1.2); Cs.append(P[r.integers(3)] * k[:, None]); Ss.append(.3 * (V[:, 1] / H) ** 1.5 + .12 * np.clip((V[:, 1] - y) / h, 0, 1))
    f = rete(np.concatenate(Vs), np.concatenate(Ns), np.concatenate(Us), np.concatenate(Ts), PINO, np.concatenate(Cs), np.concatenate(Ss)); n, m = 9, 8; y = np.linspace(.1, H * .97, m); a = np.arange(n) / n * 2 * np.pi; V = np.stack([np.c_[np.cos(a) * R(q) * .72, np.full(n, q), np.sin(a) * R(q) * .72] for q in y]).reshape(-1, 3); T = [[j * n + i, (j + 1) * n + i, j * n + (i + 1) % n] for j in range(m - 1) for i in range(n)] + [[j * n + (i + 1) % n, (j + 1) * n + i, (j + 1) * n + (i + 1) % n] for j in range(m - 1) for i in range(n)]
    core = rete(V, V * A([1, 0, 1]) + A([0, .05, 0]), None, T, FOGLIAME, hexl('#1a271e'), .3 * (V[:, 1] / H) ** 1.5); t = rete(*[(q := np.concatenate([np.c_[np.cos(a) * .075, np.full(n, h), np.sin(a) * .075] for h in (-.1, .4)])), q * A([1, 0, 1]), np.c_[np.tile(np.arange(n) / n, 2), np.repeat([0, 1.], n)], [[i, n + i, (i + 1) % n] for i in range(n)] + [[(i + 1) % n, n + i, n + (i + 1) % n] for i in range(n)]], CORT, hexl('#5a4a3c'), 0.); return unisci(t, core, f)
def salice(src):
    """Tronco contorto del pacchetto; le fronde pendenti sono strisce di foglie appese alla chioma."""
    k = .19; b = prendi(src, 'TwistedTree_4', 'Bark', k); H = b['V'][:, 1].max(); f = prendi(src, 'TwistedTree_4', 'Leaves', k); I = quadri(f); _, I = np.unique(I, return_inverse=True); n = np.bincount(I); c = np.stack([np.bincount(I, f['V'][:, a]) / n for a in range(3)], 1); r = np.random.default_rng(40); cen = A([np.median(c[:, 0]), 0, np.median(c[:, 2])]); P = [hexl(t) for t in ('#5d6b3a', '#6d7a45', '#4b5932')]
    up = c[c[:, 1] > np.percentile(c[:, 1], 35)]; sel = up[r.permutation(len(up))[:110]]; Vs, Us, Ts, Ns, Cs, Ss, o = [], [], [], [], [], [], 0
    for q in sel:
        d = norm((q - cen) * A([1, 0, 1]) + r.normal(0, .1, 3) * A([1, 0, 1])); g = min(r.uniform(.8, 1.7), q[1] - .35); s = np.cross(A([0, 1, 0]), d); w = r.uniform(.2, .3); V, U, T = carta(q + d * .1, A([0, -1., 0]), s, w, g, d, (.05, 0, .95, g / w * .9), .16, 4); t = (q[1] - V[:, 1]) / g; Vs.append(V); Us.append(U); Ts.append(T + o); o += len(V); Ns.append(norm(np.tile(d, (len(V), 1)) + A([0, .45, 0]))); Cs.append(P[r.integers(3)] * ((.62 + .5 * t) * r.uniform(.8, 1.2))[:, None]); Ss.append(np.clip(.25 + .75 * t, 0, 1))
    v = rete(np.concatenate(Vs), np.concatenate(Ns), np.concatenate(Us), np.concatenate(Ts), FOGLIA, np.concatenate(Cs), np.concatenate(Ss)); return unisci(corteccia(b, 700, '#5c5044', CONT, H), chioma(f, FOGLIA, ['#4b5932', '#5d6b3a', '#6d7a45'], .3, 1.5, H, 41), v)
def ciuffo(src, n, fili, k, quanti, seme, larg=1.):
    """Erba: pochi fili scelti, sfumati dal piede alla punta."""
    f = prendi(src, n, 'Grass', k); I = quadri(f); r = np.random.default_rng(seme); m = np.isin(I, r.permutation(np.unique(I))[:fili]); mp = np.cumsum(m) - 1; T = mp[f['T'][m[f['T'][:, 0]]]]; g = riduci(dict(V=f['V'][m] * A([larg, 1, larg]), N=f['N'][m], U=f['U'][m], T=T), quanti); V = g['V'] - A([g['V'][:, 0].mean(), 0, g['V'][:, 2].mean()]); h = np.clip(V[:, 1] / V[:, 1].max(), 0, 1); P = A([hexl(t) for t in ('#ffffff', '#e8f0d0', '#d8d0a8')])[np.unique(quadri(g), return_inverse=True)[1] % 3]
    return unisci(rete(V, np.c_[V[:, 0] * .5, np.full(len(V), .8), V[:, 2] * .5], None, g['T'], FOGLIAME, P * (.34 + .72 * h)[:, None], h ** 1.4))
def pianta(src, n, k, parti, forza=.8):
    """Felci, trifogli, fiori: (materiale, strato, tinta, triangoli)."""
    M = []
    for mat, st, t, q in parti: g = riduci(prendi(src, n, mat, k), q); V = g['V']; h = np.clip(V[:, 1] / max(.05, V[:, 1].max()), 0, 1); d = np.clip(np.hypot(V[:, 0], V[:, 2]) / np.hypot(V[:, 0], V[:, 2]).max(), 0, 1); M.append(rete(V, norm(g['N'] * .5 + A([0, .8, 0])), g['U'], g['T'], st, hexl(t) * (.5 + .4 * h + .25 * d)[:, None], forza * np.maximum(h, d) ** 1.5))
    return unisci(*M)
def roccia(src, n, dim, gira=0, speculare=False):
    f = prendi(src, n, 'Rocks', 1.); V, N = f['V'].copy(), f['N'].copy(); c, s = np.cos(gira), np.sin(gira); R = A([[c, 0, s], [0, 1, 0], [-s, 0, c]]); V, N, T = V @ R.T, N @ R.T, f['T']
    if speculare: V[:, 0] *= -1; N[:, 0] *= -1; T = T[:, ::-1]
    lo, hi = V.min(0), V.max(0); k = A(dim) / (hi - lo); V = (V - (lo + hi) / 2) * k; N = norm(N / k); ao = .66 + .2 * np.clip(N[:, 1], -.6, 1) + .22 * np.clip(V[:, 1] / dim[1] + .5, 0, 1); d = unisci(rete(V, N, None, T, ROCCIA, np.repeat(ao[:, None], 3, 1), 0)); d.pop('S'); return d
def ciottoli(src):
    M = []; r = np.random.default_rng(9)
    for n, x, z, k in (('Pebble_Square_3', 0, 0, .34), ('Pebble_Square_4', .17, .06, .22), ('Pebble_Round_2', -.11, .14, .26), ('Pebble_Square_6', .05, -.17, .2), ('Pebble_Round_1', -.19, -.07, .18)): f = riduci(prendi(src, n, 'PathRocks', k), 48); a = r.uniform(0, 6.28); c, s = np.cos(a), np.sin(a); R = A([[c, 0, s], [0, 1, 0], [-s, 0, c]]); M.append(rete(f['V'] @ R.T + A([x, -.004, z]), f['N'] @ R.T, None, f['T'], ROCCIA, hexl('#ffffff') * (.7 + .3 * np.clip(f['N'][:, 1:2], 0, 1)), 0))
    d = unisci(*M); d.pop('S'); return d
def tappeto(seme, tinte):
    """Foglie cadute: ritagli di foglia posati a terra."""
    r = np.random.default_rng(seme); Vs, Us, Ts, Cs, o = [], [], [], [], 0; cut = [(.6, .16, .96, .5), (.3, .1, .52, .38), (.18, .22, .46, .46), (.54, .54, .78, .94), (.3, .44, .56, .8)]
    for i in range(16):
        a, q = r.uniform(0, 6.28), r.uniform(.05, .62); b = r.uniform(0, 6.28); u = A([np.cos(b), r.uniform(-.12, .12), np.sin(b)]); s = A([-np.sin(b), r.uniform(-.12, .12), np.cos(b)]); w = r.uniform(.07, .12); V, U, T = carta(A([np.cos(a) * q, .014 + r.uniform(0, .012), np.sin(a) * q]), u, s, w, w * 1.15, A([0, 1., 0]), cut[i % 5]); Vs.append(V); Us.append(U); Ts.append(T + o); o += 4; Cs.append(np.tile(hexl(tinte[r.integers(len(tinte))]) * r.uniform(.7, 1.15), (4, 1)))
    V = np.concatenate(Vs); return unisci(rete(V, np.tile([0, 1., 0], (len(V), 1)), np.concatenate(Us), np.concatenate(Ts), FOGLIA, np.concatenate(Cs), 0.))
def mensole(src, tr, y, k):
    """Funghi a mensola fissati al tronco, all'altezza y."""
    f = riduci(prendi(src, 'Mushroom_Laetiporus', 'Mushrooms', k), 420); V = tr['V']; b = V[(np.abs(V[:, 1] - y) < .12) & (np.hypot(V[:, 0], V[:, 2]) < .5)]; p = b[np.argmax(b[:, 2])]; return rete(f['V'] + A([p[0], y, p[2] - .03]), f['N'], f['U'], f['T'], FUNGHI, hexl('#e8dcc4') * .8, 0.)
def main(src, vill):
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); texture(src, vill); ROSSI, VERDI, VECCHI = ['#40161a', '#5f231d', '#813c28', '#6b2c20'], ['#38462a', '#4b5c33', '#61703c', '#54643a'], ['#5a5230', '#7a6a3a', '#8f7a42', '#6a6638']; ABETI = ['#22352a', '#2c4434', '#385342']; o = {}
    al = lambda *a, **k: albero(src, *a, **k)
    o['albero_rosso'] = al('TwistedTree_3', .225, 900, .5, 1.36, '#6b625a', ROSSI, 60, strato=CONT, foglia=TONDA); o['albero_rosso1'] = al('TwistedTree_5', .225, 900, .46, 1.36, '#665d56', ROSSI, 61, strato=CONT, foglia=TONDA); o['albero_rosso2'] = al('TwistedTree_1', .2, 900, .54, 1.36, '#6b625a', ROSSI, 62, strato=CONT, foglia=TONDA)
    o['albero'] = al('CommonTree_1', .47, 760, .62, 1.25, '#64503f', VERDI, 63); o['albero1'] = al('CommonTree_2', .45, 760, .8, 1.22, '#5e4c3e', VERDI, 64); o['albero2'] = al('CommonTree_5', .5, 640, .8, 1.22, '#66523f', VECCHI, 65)
    for i, (n, k) in enumerate((('DeadTree_2', .26), ('DeadTree_1', .29), ('DeadTree_4', .25))):
        b = prendi(src, n, 'Bark', k); t = corteccia(b, 1300, '#5e574f', CONT, b['V'][:, 1].max(), .16); o[f'secco{i or ""}'] = unisci(t, *([mensole(src, t, .42, .2)] if i == 1 else []))
    for i, (n, k, t) in enumerate((('Pine_1', .5, .9), ('Pine_2', .47, .9), ('Pine_5', .5, .8))): o[f'pino{i or ""}'] = al(n, k, 620, t, 1.12, '#4f4036', ABETI, 80 + i, foglia=PINO)
    o['cipresso'] = cipresso(90, 3.35); o['cipresso1'] = cipresso(91, 3.05); o['salice'] = salice(src)
    for i, t in enumerate((VERDI, VECCHI, ROSSI)): f = prendi(src, 'Bush_Common', 'Leaves', .47 - i * .02); f['V'] = f['V'] @ A([[np.cos(i * 2), 0, np.sin(i * 2)], [0, 1, 0], [-np.sin(i * 2), 0, np.cos(i * 2)]]).T * A([1.05, .95, 1.05]); o[f'cespuglio{i or ""}'] = unisci(chioma(f, TONDA if i == 2 else FOGLIA, t, .5, 1.42, .62, 95 + i))
    o['erba0'] = ciuffo(src, 'Grass_Common_Short', 7, .25, 40, 1, 2.1); o['erba1'] = ciuffo(src, 'Grass_Wispy_Tall', 8, .26, 52, 2, 1.7); o['erba2'] = ciuffo(src, 'Grass_Wispy_Short', 7, .23, 34, 3, 1.7)
    F = lambda t, q: ('Leaves', PIANTE, t, q); o['felce'] = pianta(src, 'Fern_1', .4, [F('#4d6234', 144)]); o['trifoglio'] = pianta(src, 'Clover_1', .24, [F('#4c6538', 150)]); o['pianta'] = pianta(src, 'Plant_1_Big', .27, [F('#55683a', 180)]); o['pianta1'] = pianta(src, 'Plant_7_Big', .5, [F('#46603a', 112)]); o['fiore'] = pianta(src, 'Flower_4_Single', .22, [F('#4e5f38', 90), ('Flowers', FIORI, '#c9c2d2', 150)]); o['fiore1'] = pianta(src, 'Flower_3_Single', .24, [F('#50623a', 110), ('Flowers', FIORI, '#d8ccc0', 15)])
    o['funghi'] = unisci(*[(lambda f: rete(f['V'], f['N'], f['U'], f['T'], FUNGHI, hexl('#e6dac6') * .85, 0.))(riduci(prendi(src, 'Mushroom_Common', 'Mushrooms', .42), 330))])
    for i, (n, d, g, s) in enumerate((('Rock_Medium_1', (1.7, 1.45, 1.7), 0, False), ('Rock_Medium_2', (2.3, 1.3, 1.6), .8, False), ('Rock_Medium_3', (1.65, 1.9, 1.75), 2.1, False), ('Rock_Medium_1', (1.95, 1.3, 1.8), 2.4, True), ('Rock_Medium_2', (1.6, 1.6, 1.35), 4., True), ('Rock_Medium_3', (2.3, 1.05, 2.0), .5, True))): o[f'roccia{i}'] = roccia(src, n, d, g, s)
    o['sassi'] = ciottoli(src); o['foglie'] = tappeto(5, ROSSI); o['foglie1'] = tappeto(6, VECCHI)
    for k, m in o.items(): print(f'{k:14s} {len(m["T"]):5d} tri  {np.ptp(m["V"], 0).round(2)}')
    pack('natura', o)
if __name__ == '__main__': main(Path(sys.argv[1]), Path(sys.argv[2]))
