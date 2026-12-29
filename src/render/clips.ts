import * as THREE from 'three';
import { bones, motions, tracks, type Sex } from './arte';

/** Lettura e miscela delle animazioni registrate: ogni posa è un elenco di quaternioni locali più lo scarto del bacino. */
export class Stance {
  q = new Float32Array(tracks.length * 4); hip = [0, 0, 0]; private w = 0;
  clear() { this.q.fill(0); this.hip[0] = this.hip[1] = this.hip[2] = 0; this.w = 0; return this; }
  /** Somma pesata di una clip al tempo `t` (0–1). */
  add(name: string, t: number, w: number) {
    if (w <= 0.001) return this; const m = motions.get(name); if (!m) throw new Error('Animazione mancante: ' + name); const n = tracks.length * 4, f = Math.min(1, Math.max(0, t)) * (m.n - 1), i = Math.min(m.n - 2, Math.floor(f)), k = f - i, a = i * n, b = a + n, Q = m.q, o = this.q; this.w += w;
    for (let j = 0; j < n; j += 4) { const x = Q[a + j] + (Q[b + j] - Q[a + j]) * k, y = Q[a + j + 1] + (Q[b + j + 1] - Q[a + j + 1]) * k, z = Q[a + j + 2] + (Q[b + j + 2] - Q[a + j + 2]) * k, u = Q[a + j + 3] + (Q[b + j + 3] - Q[a + j + 3]) * k, s = (o[j] * x + o[j + 1] * y + o[j + 2] * z + o[j + 3] * u < 0 ? -w : w) / 32767; o[j] += x * s; o[j + 1] += y * s; o[j + 2] += z * s; o[j + 3] += u * s; }
    for (let j = 0; j < 3; j++) this.hip[j] += (m.hip[i * 3 + j] + (m.hip[i * 3 + 3 + j] - m.hip[i * 3 + j]) * k) / 20000 * w; return this;
  }
  done() { const o = this.q, w = this.w || 1; for (let j = 0; j < o.length; j += 4) { const l = Math.hypot(o[j], o[j + 1], o[j + 2], o[j + 3]); if (l < 1e-6) { o[j + 3] = 1; continue; } for (let a = 0; a < 4; a++) o[j + a] /= l; } for (let j = 0; j < 3; j++) this.hip[j] /= w; this.w = 1; return this; }
  /** Avvicina questa posa a un’altra già normalizzata. */
  toward(p: Stance, k: number) { if (k <= 0.001) return this; const o = this.q, r = p.q; for (let j = 0; j < o.length; j += 4) { const s = o[j] * r[j] + o[j + 1] * r[j + 1] + o[j + 2] * r[j + 2] + o[j + 3] * r[j + 3] < 0 ? -k : k; for (let a = 0; a < 4; a++) o[j + a] = o[j + a] * (1 - k) + r[j + a] * s; } for (let j = 0; j < 3; j++) this.hip[j] += (p.hip[j] - this.hip[j]) * k; return this.done(); }
}
/** Avampiede di una posa nello spazio della figura: posizione, quota sopra il riposo, beccheggio e apertura del piede. */
export interface Sole { x: number; z: number; h: number; pitch: number; yaw: number }
export const sole = (): Sole => ({ x: 0, z: 0, h: 0, pitch: 0, yaw: 0 });
const Q = new THREE.Quaternion(), R = new THREE.Quaternion(), P = new THREE.Vector3(), D = new THREE.Vector3();
const chain = new Map<string, { i: number; at: [number, number, number] }[]>();
export function step(p: Stance, sex: Sex, side: 'L' | 'R', o: Sole) {
  const key = sex + side; let c = chain.get(key); if (!c) { c = ['hips', 'leg' + side, 'shin' + side, 'foot' + side, 'toe' + side].map(n => ({ i: tracks.indexOf(n), at: bones[sex].find(b => b[0] === n)![2] })); chain.set(key, c); }
  const rest = c.reduce((a, b) => a + b.at[1], 0); P.set(0, 0, 0); Q.identity();
  for (let k = 0; k < c.length; k++) { const { i, at } = c[k]; P.add(D.set(at[0], at[1], at[2]).applyQuaternion(Q)); if (!k) P.add(D.set(p.hip[0], p.hip[1], p.hip[2])); if (k < 4) Q.multiply(R.set(p.q[i * 4], p.q[i * 4 + 1], p.q[i * 4 + 2], p.q[i * 4 + 3])); }
  D.set(0, 0, 1).applyQuaternion(Q); o.x = P.x; o.z = P.z; o.h = P.y - rest; o.pitch = Math.atan2(-D.y, Math.hypot(D.x, D.z)); o.yaw = Math.atan2(D.x, D.z); return o;
}
