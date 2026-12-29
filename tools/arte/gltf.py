"""Lettore minimo di glTF/GLB: reti, pelle, scheletro e animazioni come matrici numpy."""
import json, struct, numpy as np
from pathlib import Path
CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def quat(q): x, y, z, w = np.moveaxis(np.asarray(q, float), -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)
class Gltf:
    def __init__(s, path):
        p = Path(path); b = p.read_bytes()
        if b[:4] == b'glTF': n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.bin = [b[28 + n:]]
        else: s.j = json.loads(b); s.bin = [(p.parent / q['uri']).read_bytes() for q in s.j['buffers']]
        s.nodes = s.j['nodes']; s.par = {c: i for i, n in enumerate(s.nodes) for c in n.get('children', [])}; s.name = [n.get('name', '') for n in s.nodes]
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; d, n = np.dtype(CT[a['componentType']]), NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or d.itemsize * n; raw = np.frombuffer(s.bin[v['buffer']], 'u1', st * (a['count'] - 1) + d.itemsize * n, o)
        q = np.lib.stride_tricks.as_strided(raw, (a['count'], d.itemsize * n), (st, 1)).copy().view(d).reshape(a['count'], n); return q[:, 0] if n == 1 else q / np.iinfo(d).max if a.get('normalized') else q
    def local(s, i): n = s.nodes[i]; return np.array(n.get('translation', [0, 0, 0]), float), np.array(n.get('rotation', [0, 0, 0, 1]), float)
    def bind(s):
        """Matrici mondo delle ossa nella posa di legatura."""
        k = s.j['skins'][0]; W = np.linalg.inv(s.acc(k['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)); return {s.name[i]: W[n] for n, i in enumerate(k['joints'])}
    def meshes(s):
        """[(nome, materiale, V, N, UV, T, {osso: pesi})]"""
        out = []
        for i, n in enumerate(s.nodes):
            if 'mesh' not in n: continue
            J = [s.name[q] for q in s.j['skins'][n['skin']]['joints']] if 'skin' in n else None
            for p in s.j['meshes'][n['mesh']]['primitives']:
                a = p['attributes']; V = s.acc(a['POSITION']).astype(float); w = {}
                if J:
                    ji, jw = s.acc(a['JOINTS_0']).astype(int), s.acc(a['WEIGHTS_0']).astype(float); jw /= np.maximum(jw.sum(1, keepdims=True), 1e-9)
                    for c in range(4):
                        for b in np.unique(ji[:, c][jw[:, c] > 0]): m = (ji[:, c] == b) & (jw[:, c] > 0); w.setdefault(J[b], np.zeros(len(V)))[m] += jw[m, c]
                m = s.j['materials'][p['material']]['name'] if 'material' in p else ''; out.append((n.get('name', ''), m, V, s.acc(a['NORMAL']).astype(float), s.acc(a['TEXCOORD_0']).astype(float), s.acc(p['indices']).reshape(-1, 3).astype(int), w))
        return out
    def clip(s, a, fps):
        """Rotazioni e posizioni mondo di ogni osso, campionate a passo fisso."""
        ch, sm = a['channels'], a['samplers']; end = max(s.j['accessors'][q['input']]['max'][0] for q in sm); n = max(2, round(end * fps) + 1); t = np.linspace(0, end, n); L = {}
        for i in range(len(s.nodes)): p, r = s.local(i); L[i] = [np.repeat(p[None], n, 0), np.repeat(r[None], n, 0)]
        for c in ch:
            q = sm[c['sampler']]; k, v = s.acc(q['input']), s.acc(q['output']).astype(float); i, pt = c['target']['node'], c['target']['path']
            if pt == 'scale': continue
            f = np.clip(np.searchsorted(k, t, 'right') - 1, 0, max(0, len(k) - 2)); g = np.minimum(f + 1, len(k) - 1); u = np.clip((t - k[f]) / np.maximum(k[g] - k[f], 1e-9), 0, 1)[:, None]; A, B = v[f], v[g]
            if pt == 'rotation': B = np.where((A * B).sum(1, keepdims=True) < 0, -B, B)
            o = A + (B - A) * u; L[i][0 if pt == 'translation' else 1] = o / np.linalg.norm(o, axis=1, keepdims=True) if pt == 'rotation' else o
        R, P, done = {}, {}, set()
        def go(i):
            if i in done: return
            p, r = L[i][0], quat(L[i][1])
            if i in s.par: go(s.par[i]); q = s.par[i]; P[i] = P[q] + (R[q] @ p[..., None])[..., 0]; R[i] = R[q] @ r
            else: P[i], R[i] = p, r
            done.add(i)
        for i in range(len(s.nodes)): go(i)
        return end, {s.name[i]: R[i] for i in R}, {s.name[i]: P[i] for i in P}
