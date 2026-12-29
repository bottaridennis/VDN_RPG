import type { Level } from '../core/level';

/** Carta a inchiostro ricavata dalla griglia del luogo: bordi morbidi, tratteggio fuori dai confini, sentieri e acque. Una sola volta per mappa e scala. */
const cache = new Map<string, HTMLCanvasElement>();
export function chart(l: Level, k: number): HTMLCanvasElement {
  const key = `${l.def.id}/${k}`, old = cache.get(key); if (old) return old; const W = l.w * k, H = l.h * k, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, im = g.createImageData(W, H), d = im.data;
  const field = (f: (i: number, ch: string) => boolean) => { const a = new Float32Array(l.w * l.h), b = new Float32Array(a.length); for (let i = 0; i < a.length; i++) a[i] = f(i, l.ch[i]) ? 1 : 0; for (let z = 0; z < l.h; z++) for (let x = 0; x < l.w; x++) { let s = 0, n = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = x + u, Z = z + v, w = u || v ? (u && v ? 0.35 : 0.7) : 2.4; n += w; if (X >= 0 && Z >= 0 && X < l.w && Z < l.h) s += a[Z * l.w + X] * w; } b[z * l.w + x] = s / n; } return b; };
  const land = field(i => !l.solid[i]), path = field((_, h) => h === ':'), rough = field((_, h) => h === ','), rite = field((_, h) => h === '='), sea = field((_, h) => h === 'w');
  const at = (f: Float32Array, x: number, z: number) => { const u = x / k - 0.5, v = z / k - 0.5, X = Math.floor(u), Z = Math.floor(v), s = u - X, t = v - Z, q = (a: number, b: number) => (a < 0 || b < 0 || a >= l.w || b >= l.h ? 0 : f[b * l.w + a]); return (q(X, Z) * (1 - s) + q(X + 1, Z) * s) * (1 - t) + (q(X, Z + 1) * (1 - s) + q(X + 1, Z + 1) * s) * t; };
  const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); }, wob = (x: number, y: number) => (Math.sin(x * 0.11 + y * 0.07) + Math.sin(x * 0.05 - y * 0.13)) * 0.03, line = 0.55 / k + 0.03;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = at(land, x, y) + wob(x, y), s = at(sea, x, y); let r = 58, G = 38, b = 20, o = 0;
    if (a > 0.5) { r = 138; G = 106; b = 60; o = 0.2 + 0.1 * hash(x >> 1, y >> 1); const p = at(path, x, y) + wob(y, x) * 0.6, m = at(rite, x, y); if (p > 0.45) { r = 250; G = 236; b = 200; o = 0.75; } if (Math.abs(p - 0.45) < line * 0.8) { r = 96; G = 64; b = 32; o = 0.55; } if (m > 0.45) { r = 60; G = 130; b = 100; o = 0.55; } if (at(rough, x, y) > 0.5 && p < 0.4 && ((x + ((y / 5) | 0) * 4) % 8 | 0) === 0 && y % 5 < 2) { r = 74; G = 60; b = 26; o = 0.5; } }
    else if (s > 0.45) { r = 58; G = 92; b = 104; o = 0.32; if (Math.abs(((y + Math.sin(x * 0.22) * 1.8) % 7) - 1) < 0.7) o = 0.62; }
    else if (a > 0.1 && (x + y) % 6 < 1.2) o = 0.55 * (a - 0.1) / 0.4;
    if (Math.abs(a - 0.5) < line) { r = 46; G = 28; b = 14; o = Math.max(o, 0.92 - Math.abs(a - 0.5) / line * 0.4); }
    const i = (y * W + x) * 4; d[i] = r; d[i + 1] = G; d[i + 2] = b; d[i + 3] = o * 255;
  }
  g.putImageData(im, 0, 0); if (cache.size > 6) cache.delete(cache.keys().next().value!); cache.set(key, c); return c;
}
export interface Mark { x: number; z: number; exit?: boolean; foe?: boolean; person?: boolean; seen?: boolean }
/** Segni sulla carta, con le sagome del gioco: rombo rosso l’avversario, tondo chiaro la persona, rombo d’oro la cosa, arco verde il passaggio. Ciò che è già visto sbiadisce. */
export function mark(g: CanvasRenderingContext2D, m: Mark, x: number, y: number, r: number) {
  g.save(); g.translate(x, y); if (m.seen) g.globalAlpha = 0.5; g.beginPath();
  if (m.exit) { g.moveTo(-r, r); g.lineTo(-r, -r * 0.2); g.quadraticCurveTo(-r * 0.8, -r, 0, -r * 1.5); g.quadraticCurveTo(r * 0.8, -r, r, -r * 0.2); g.lineTo(r, r); g.closePath(); }
  else if (m.person) g.arc(0, 0, r, 0, 7);
  else { const k = m.foe ? 1 : 0.95; g.moveTo(0, -r * 1.3 * k); g.lineTo(r * 1.1 * k, 0); g.lineTo(0, r * 1.3 * k); g.lineTo(-r * 1.1 * k, 0); g.closePath(); }
  g.fillStyle = m.foe ? '#b01f2e' : m.exit ? '#1f8a5c' : m.person ? '#f6e7bf' : '#e0a02c'; g.fill(); g.lineWidth = Math.max(1.2, r * 0.32); g.strokeStyle = '#2a1a0c'; g.stroke(); g.restore();
}
export function arrow(g: CanvasRenderingContext2D, k: number) { g.beginPath(); g.moveTo(0, 8 * k); g.lineTo(5 * k, -5.5 * k); g.lineTo(0, -2.5 * k); g.lineTo(-5 * k, -5.5 * k); g.closePath(); g.fillStyle = '#fff8e6'; g.fill(); g.lineWidth = 1.6 * k; g.strokeStyle = '#2a1a0c'; g.stroke(); }
