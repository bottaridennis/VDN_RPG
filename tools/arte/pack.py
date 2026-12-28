"""Formato compatto per il gioco: posizioni a 16 bit, normali e colori a 8 bit, compresso con gzip."""
import json, gzip, numpy as np
from pathlib import Path
DST = Path(__file__).resolve().parents[2] / 'src/assets/arte'
def pack(name, items, extra=None):
    """items: {nome: dict(V, N, C(0..1), Q, T, [J, W])}"""
    head, buf, off = {}, [], 0
    def put(a):
        nonlocal off; b = a.tobytes(); b += b'\0' * (-len(b) % 4); buf.append(b); o = off; off += len(b); return o
    for k, m in items.items():
        V = m['V']; lo, hi = V.min(0), V.max(0); s = np.maximum(hi - lo, 1e-6); n = len(V)
        head[k] = dict(n=n, t=int(m['T'].size), lo=[round(float(x), 5) for x in lo], s=[round(float(x), 5) for x in s], p=put(np.round((V - lo) / s * 65535).astype('<u2')), r=put(np.round(np.clip(m['N'], -1, 1) * 127).astype('i1')), c=put(np.round(np.clip(m['C'], 0, 1) * 255).astype('u1')), q=put(m['Q'].astype('u1')), i=put(m['T'].astype('<u2' if n < 65536 else '<u4').ravel()))
        if 'J' in m: head[k] |= dict(j=put(m['J'].astype('u1')), w=put(np.round(m['W'] * 255).astype('u1')))
        if 'S' in m: head[k] |= dict(y=put(np.round(np.clip(m['S'], 0, 1) * 255).astype('u1')))
    h = json.dumps(dict(m=head, x=extra or {}), separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); DST.mkdir(parents=True, exist_ok=True)
    raw = len(h).to_bytes(4, 'little') + h + b''.join(buf); (DST / f'{name}.bin').write_bytes(gzip.compress(raw, 9)); print(name, len(items), 'reti', len(raw) // 1024, 'KB ->', (DST / f'{name}.bin').stat().st_size // 1024, 'KB')
