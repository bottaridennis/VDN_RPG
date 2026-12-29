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
  /** Articolazione che si piega troppo (verso `dir` attorno all’asse laterale): oltre `a` radianti cede dolcemente, di `k` della parte in eccesso. */
  tame(bone: string, dir: 1 | -1, a: number, k: number) { const i = tracks.indexOf(bone) * 4, q = this.q, x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3], f = dir * 2 * Math.atan2(x, w) - a, e = f > 0 ? -dir * k * f * f / (f + 0.35) : 0; if (e) { const s = Math.sin(e / 2), c = Math.cos(e / 2); q[i] = c * x + s * w; q[i + 1] = c * y - s * z; q[i + 2] = c * z + s * y; q[i + 3] = c * w - s * x; } return this; }
  /** Prende da un’altra posa una gamba intera. */
  leg(p: Stance, side: 'L' | 'R') { for (const n of ['leg', 'shin', 'foot', 'toe']) { const i = tracks.indexOf(n + side) * 4; for (let a = 0; a < 4; a++) this.q[i + a] = p.q[i + a]; } return this; }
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
  D.set(0, 0, 1).applyQuaternion(Q); o.x = P.x; o.z = P.z; o.h = P.y - rest; o.pitch = Math.atan2(-D.y, D.z); o.yaw = Math.atan2(D.x, Math.max(D.z, 0.35)); return o;
}
/** Volo di una gamba: dice, a tempo di volo `e`, che punto della registrazione mostrare. Le corse registrate tengono la gamba quasi ferma dietro e poi la scagliano avanti: alla nostra cadenza sarebbe uno scatto. Qui una parte `k` del tempo è spesa in proporzione a quanto coscia e ginocchio si muovono. */
const EVEN = new Map<string, Float32Array>(), N = 48;
export function even(clip: string, side: 'L' | 'R', k: number, e: number) {
  let t = EVEN.get(clip + side + k); if (!t) {
    const probe = new Stance(), [a, d] = motions.get(clip)![side]!, i = tracks.indexOf('leg' + side) * 4, j = tracks.indexOf('shin' + side) * 4, at = (s: number) => { const q = probe.clear().add(clip, (a + d + (1 - d) * s) % 1, 1).done().q; return [...q.slice(i, i + 4), ...q.slice(j, j + 4)]; }, gap = (p: number[], q: number[], o: number) => 2 * Math.acos(Math.min(1, Math.abs(p[o] * q[o] + p[o + 1] * q[o + 1] + p[o + 2] * q[o + 2] + p[o + 3] * q[o + 3])));
    const L = [0]; let p = at(0); for (let s = 1; s <= N; s++) { const q = at(s / N); L.push(L[s - 1] + gap(p, q, 0) + 0.5 * gap(p, q, 4)); p = q; } const M = L.map((l, s) => k * l / L[N] + (1 - k) * s / N);
    t = new Float32Array(N + 1); for (let n = 1, s = 0; n <= N; n++) { while (s < N - 1 && M[s + 1] < n / N) s++; t[n] = Math.min(1, (s + (n / N - M[s]) / (M[s + 1] - M[s])) / N); } EVEN.set(clip + side + k, t);
  }
  const x = Math.max(0, Math.min(1, e)) * N, n = Math.min(N - 1, Math.floor(x)); return t[n] + (t[n + 1] - t[n]) * (x - n);
}
