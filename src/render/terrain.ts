import * as THREE from 'three';
import { SOLID, type Level } from '../core/level';
import { Kit } from './kit';
import { LAYER } from './arte';
import { surface } from './surface';

const H2 = (x: number, z: number) => { let h = (x * 374761393 + z * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x: number, z: number) => { const a = Math.floor(x), b = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - a), v = f(z - b); const p = H2(a, b), q = H2(a + 1, b), r = H2(a, b + 1), s = H2(a + 1, b + 1); return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v; };
const fbm = (x: number, z: number) => noise(x, z) * 0.55 + noise(x * 2.1 + 7, z * 2.1) * 0.3 + noise(x * 4.3, z * 4.3 + 3) * 0.15;
export interface Ground { edge: 'cala' | 'sale' | 'grotta' | 'vuoto'; floor: string; alt: string; path: string; rock: string; dark: string; grass?: string; rise?: number; /** muratura a blocchi al posto della roccia nelle celle «b» */ wall?: string; /** quota dello specchio d’acqua: il fondo resta sotto */ sea?: number; /** materiali di suolo, variante, sentiero */ lay?: [keyof typeof LAYER, keyof typeof LAYER, keyof typeof LAYER] }

/** Superficie visiva: coincide con la griglia dove si cammina, diventa roccia o abisso altrove. */
export class Terrain {
  walls = new Map<string, number>(); private lows = new Map<string, number>(); mesh = new THREE.Group(); mat!: THREE.Material; private dist: Float32Array; private near: Int32Array; pad = 14; W: number; H: number;
  constructor(public lv: Level, public g: Ground) {
    const p = this.pad; this.W = lv.w + p * 2; this.H = lv.h + p * 2; const n = this.W * this.H;
    this.dist = new Float32Array(n).fill(1e6); this.near = new Int32Array(n).fill(-1);
    const q: number[] = [];
    for (let z = 0; z < lv.h; z++) for (let x = 0; x < lv.w; x++) if (!SOLID.has(lv.ch[lv.idx(x, z)])) { const i = (z + p) * this.W + x + p; this.dist[i] = 0; this.near[i] = lv.idx(x, z); q.push(i); }
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % this.W, z = (i / this.W) | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = z + dz; if (a < 0 || b < 0 || a >= this.W || b >= this.H) continue; const j = b * this.W + a, s = this.near[i], sx = s % lv.w + p, sz = ((s / lv.w) | 0) + p, d = Math.hypot(Math.max(0, Math.abs(a - sx) - 0.5), Math.max(0, Math.abs(b - sz) - 0.5)); if (d < this.dist[j] - 1e-4) { this.dist[j] = d; this.near[j] = s; q.push(j); } } }
    if (g.wall) this.mesh.add(this.masonry(g.wall)); this.build();
  }
  private cell(x: number, z: number) { return this.lv.inside(x, z) ? this.lv.ch[this.lv.idx(x, z)] : '?'; }
  /** Distanza dal bordo calpestabile e quota del bordo più vicino. */
  private edge(x: number, z: number) {
    let best = 1e6, h = 0; const cx = Math.round(x), cz = Math.round(z);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const a = cx + dx + this.pad, b = cz + dz + this.pad; if (a < 0 || b < 0 || a >= this.W || b >= this.H) continue; const s = this.near[b * this.W + a]; if (s < 0) continue; const sx = s % this.lv.w, sz = (s / this.lv.w) | 0, d = Math.hypot(Math.max(0, Math.abs(x - sx) - 0.5), Math.max(0, Math.abs(z - sz) - 0.5)); if (d < best) { best = d; h = this.lv.height[s]; } }
    return { d: best, h };
  }
  at(x: number, z: number): number {
    const { d, h } = this.edge(x, z), g = this.g;
    if (d < 0.12) return this.lv.surface(x, z);
    const c = this.cell(Math.round(x), Math.round(z)), e = d - 0.12, n = fbm(x * 0.55 + 20, z * 0.55 + 20), base = d < 0.7 ? this.lv.surface(Math.max(0, x), Math.max(0, z)) : h;
    if (c === 'k') { const lx = Math.min(this.lv.w - 1, Math.max(0, Math.round(x))), lz = Math.min(this.lv.h - 1, Math.max(0, Math.round(z))); return (this.lv.height[this.lv.idx(lx, lz)] + h) / 2 - Math.min(1.1, e * 1.5) + n * 0.5; }
    if (c === 'w') { const y = h - Math.min(0.8, e * 1.6); return g.sea === undefined ? y : Math.min(y, g.sea + 0.12 - Math.min(0.9, e * 2.4)); }
    if (c === '~' || g.edge === 'vuoto') return base - Math.min(24, e * (7 + n * 9)) - (e > 0.05 ? n * 0.6 : 0);
    if (g.wall && (c === 'b' || c === '?')) return h - Math.min(g.edge === 'cala' ? 26 : 4, e * 9);
    if (c === 'b') return h + Math.min(4.6, e * 16);
    if (g.edge === 'cala') return h - Math.min(26, Math.pow(e, 1.25) * (1.1 + n * 0.9)) + (n - 0.42) * Math.min(1.6, e) * 1.6;
    if (g.edge === 'sale') return h + Math.pow(e, 0.9) * (0.2 + n * 0.75) * (g.rise ?? 1);
    return h + Math.min(3.1 + n * 1.5, e * (4.2 + n * 3)) + (e > 1.8 ? Math.min(2.5, (e - 1.8) * 0.5) * n : 0);
  }
  /** Muri: corsi di conci con spigoli, pietre sporgenti, cimasa e ombra cotta al piede. Solo le facce visibili. */
  private masonry(color: string) {
    const lv = this.lv, k = new Kit(), base = new THREE.Color(color), wall = (x: number, z: number) => ['b', '?'].includes(this.cell(x, z)), pos: number[] = [], nor: number[] = [], c4: number[] = [], S: number[] = [], P: number[] = [], ix: number[] = [], e = (v: number) => Math.round(Math.sqrt(Math.min(1, v / 1.4)) * 255);
    for (let z = -1; z <= lv.h; z++) for (let x = -1; x <= lv.w; x++) {
      if (!wall(x, z)) continue; let lo = 1e6, hi = -1e6;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const c = this.cell(x + dx, z + dz); if (c !== '?' && !SOLID.has(c)) { const h = lv.height[lv.idx(x + dx, z + dz)]; lo = Math.min(lo, h); hi = Math.max(hi, h); } }
      if (hi < -1e5) continue; this.walls.set(`${x},${z}`, hi + (hi - lo > 0.9 ? 0.95 : 2.7)); this.lows.set(`${x},${z}`, lo - 0.6);
    }
    for (const [key, top] of this.walls) {
      const [x, z] = key.split(',').map(Number), lo = this.lows.get(key)!;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nt = this.walls.get(`${x + dx},${z + dz}`); if (nt !== undefined && nt >= top - 0.05) continue; const y0 = nt !== undefined ? nt - 0.1 : lo, n = Math.max(2, Math.round((top - y0) / 0.45)), ux = -dz, uz = dx;
        const b = pos.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= 2; i++) { const u = i / 2 - 0.5, y = y0 + (top - y0) * j / n, px = x + dx * 0.5 + ux * u, pz = z + dz * 0.5 + uz * u, w = (noise(px * 1.7 + pz * 1.3 + 9, y * 1.9 + 4) - 0.5) * 0.07, ao = Math.min(1, 0.42 + Math.max(0, y - y0 - (nt === undefined ? 0.6 : 0.1)) * 0.75) * (0.86 + 0.28 * noise(px * 0.6 + 3, y * 0.8 + pz * 0.6)); pos.push(px + dx * w, y, pz + dz * w); nor.push(dx * 127, 0, dz * 127, 0); c4.push(e(base.r * ao), e(base.g * ao), e(base.b * ao), 255); S.push(LAYER.muratura, 0, 0, 0); P.push(px, y, pz); }
        for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) { const a = b + j * 3 + i; ix.push(a, a + 1, a + 4, a, a + 4, a + 3); }
        for (let j = 0; j < 4; j++) { const r = H2(x * 7 + dx * 3 + j, z * 13 + dz * 5); if (r > 0.42) continue; const y = Math.max(y0 + 0.7, y0 + 0.6 + (Math.floor(r * 97) % Math.max(1, Math.round((top - y0 - 0.7) / 0.27))) * 0.27 + 0.13), u = H2(j + x, z * 3 + dx) - 0.5; if (y < top - 0.1) k.model(`concio${Math.floor(r * 60) % 6}`, { at: [x + dx * (0.36 + r * 0.08) + ux * u * 0.6, y, z + dz * (0.36 + r * 0.08) + uz * u * 0.6], rot: [0, dx ? 1.571 : 0, 0], s: 1 }, `#${base.clone().multiplyScalar(0.8 + H2(j, x + z) * 0.5).getHexString()}`); }
      }
      k.box(1.1, 0.14, 1.1, `#${base.clone().multiplyScalar(0.9 + H2(x, z) * 0.25).getHexString()}`, { at: [x + (H2(x, z + 3) - 0.5) * 0.04, top + 0.04, z + (H2(z, x) - 0.5) * 0.04], rot: [0, (H2(x + 5, z) - 0.5) * 0.05, 0], m: LAYER.pietra });
      if (H2(x * 3, z * 5) < 0.2) k.model(`concio${(x + z + 60) % 6}`, { at: [x + H2(x, z) * 0.4 - 0.2, top + 0.2, z], rot: [0, H2(z, x) * 3, 0], s: 0.85 }, `#${base.getHexString()}`);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(c4), 4, true)); g.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Uint8Array(S), 4)); g.setIndex(new THREE.BufferAttribute(pos.length / 3 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1));
    // orientamento coerente con le normali
    { const I = g.index!, A = g.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(A, I.getX(i)); b.fromBufferAttribute(A, I.getX(i + 1)).sub(a); c.fromBufferAttribute(A, I.getX(i + 2)).sub(a); b.cross(c); const n = I.getX(i) * 4; if (b.x * nor[n] + b.z * nor[n + 2] < 0) { const t = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, t); } } }
    k.parts.matte.push(g); return k.build(true);
  }
  /** Quota di ciò che nasconde la vista: suolo, roccia o muratura. */
  top(x: number, z: number) { return this.walls.get(`${Math.round(x)},${Math.round(z)}`) ?? this.at(x, z); }
  /** Distanza dal bordo calpestabile: serve a disporre vegetazione e detriti fuori dai percorsi. */
  rim(x: number, z: number) { return this.edge(x, z).d; }
  private build() {
    const sub = 3, lv = this.lv, g = this.g, x0 = -this.pad - 0.5, z0 = -this.pad - 0.5, nx = this.W * sub, nz = this.H * sub, w = nx + 1, n = w * (nz + 1), Y = new Float32Array(n), D = new Float32Array(n), Hb = new Float32Array(n), out = g.edge === 'cala' || g.edge === 'sale';
    const X = (i: number) => x0 + i / sub, Z = (j: number) => z0 + j / sub, up = (x: number, z: number) => this.walls.get(`${Math.round(x)},${Math.round(z)}`);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const q = j * w + i, x = X(i), z = Z(j), e = this.edge(x, z), ch = this.cell(Math.round(x), Math.round(z)); Y[q] = this.at(x, z) + (ch === 'o' || ch === 't' ? 0 : (fbm(x * 1.9 + 5, z * 1.9) - 0.5) * (e.d < 0.12 ? 0.055 : 0.3)); D[q] = e.d; Hb[q] = up(x, z) ?? Y[q]; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), W1 = new Uint8Array(n * 4), W2 = new Uint8Array(n * 4), V = new Uint8Array(n * 4), T: number[] = [], wt = new Float32Array(8), v = new THREE.Vector3(), at = (i: number, j: number) => Hb[Math.min(nz, Math.max(0, j)) * w + Math.min(nx, Math.max(0, i))];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const q = j * w + i, x = X(i), z = Z(j), y = Y[q], e = D[q], l = Math.max(0, i - 1), r = Math.min(nx, i + 1), t = Math.max(0, j - 1), b = Math.min(nz, j + 1); v.set(-(Y[j * w + r] - Y[j * w + l]) / (r - l) * sub, 1, -(Y[b * w + i] - Y[t * w + i]) / (b - t) * sub); const steep = Math.hypot(v.x, v.z); v.normalize(); pos.set([x, y, z], q * 3); nor.set([v.x, v.y, v.z], q * 3);
      const nn = fbm(x * 0.9, z * 0.9); wt.fill(0);
      for (const [ox, oz] of [[0.24, 0.1], [-0.24, -0.1], [0.1, -0.24], [-0.1, 0.24]]) {
        const jx = x + ox + (noise(x * 2.3 + 7, z * 2.3) - 0.5) * 0.5, jz = z + oz + (noise(x * 2.3, z * 2.3 + 31) - 0.5) * 0.5, ch = this.cell(Math.round(jx), Math.round(jz)), hard = this.cell(Math.round(x + ox * 0.3), Math.round(z + oz * 0.3)), c = hard === 'o' || hard === 't' || ch === 'o' || ch === 't' ? hard : ch;
        if (e < 0.02 || (!SOLID.has(c) && c !== '?')) { if (c === ':') wt[2] += 1; else if (c === ',') { wt[1] += 0.85; wt[7] += nn * 0.5; } else if (c === 'm') wt[4] += 1; else if (c === 'o') wt[5] += 1; else if (c === 't') wt[6] += 1; else if (c === 's') { wt[3] += 0.7; wt[0] += nn; } else { wt[0] += 1 - nn * 0.7; wt[7] += nn; } }
        else if (c === 'w') { wt[4] += 0.7; wt[3] += 0.4; } else if (out && g.grass && steep < 1.9) { wt[1] += 0.9; wt[7] += nn * 0.55; } else wt[3] += 1;
      }
      const s = Math.min(1, Math.max(0, (steep - 1.1) * 1.1)); if (s > 0 && e > 0.02) { for (let a = 0; a < 8; a++) wt[a] *= 1 - s; wt[3] += 4 * s; }
      const tot = wt.reduce((a, c) => a + c, 0) || 1; for (let a = 0; a < 4; a++) { W1[q * 4 + a] = wt[a] / tot * 255; W2[q * 4 + a] = wt[a + 4] / tot * 255; }
      // luce: abisso, fondo delle grotte, ombra al piede di muri e rocce
      let br = 1; const h = this.edge(x, z).h; if (!out && e > 1.6) br *= 1 - Math.min(0.92, (e - 1.6) * 0.42); if (y < h - 2) br *= Math.max(0.1, 1 + (y - h + 2) * 0.1);
      let oc = 0; for (const [R, k] of [[1, 0.55], [2, 0.5], [4, 0.45]]) for (let a = 0; a < 8; a++) { const di = Math.round(Math.cos(a * 0.785) * R), dj = Math.round(Math.sin(a * 0.785) * R), dh = at(i + di, j + dj) - y - 0.03; if (dh > 0) oc += Math.min(1, dh / (Math.hypot(di, dj) / sub) * 0.6) * k / 8; }
      V[q * 4] = br * 255; V[q * 4 + 1] = Math.max(0.28, 1 - oc) * 255; V[q * 4 + 3] = 255;
    }
    const lay = g.lay ?? (out ? ['terra', 'terra', 'ghiaia'] : ['pietra', 'terra', 'ghiaia']), L = (k: keyof typeof LAYER) => LAYER[k], C = (c: string, k = 1) => new THREE.Color(c).multiplyScalar(k);
    this.mat = surface({ ground: true, cut: true, extra: { uTin: { value: [C(g.floor), C(g.grass ?? g.floor, 1.12), C(g.path), C(g.rock), C('#5a4a3a'), C('#8a6a4a'), C(g.edge === 'grotta' ? g.floor : '#96948a'), C(g.alt)] }, uLay: { value: [L(lay[0]), 9, L(lay[2]), 1, 8, 17, 10, L(lay[1])] } } });
    // suddiviso in riquadri: la camera disegna solo ciò che inquadra
    const Q = 16 * sub, geo = { p: new THREE.BufferAttribute(pos, 3), n: new THREE.BufferAttribute(nor, 3), a: new THREE.BufferAttribute(W1, 4, true), b: new THREE.BufferAttribute(W2, 4, true), v: new THREE.BufferAttribute(V, 4, true) };
    for (let J = 0; J < nz; J += Q) for (let I = 0; I < nx; I += Q) {
      T.length = 0; const bb = new THREE.Box3();
      for (let j = J; j < Math.min(nz, J + Q); j++) for (let i = I; i < Math.min(nx, I + Q); i++) { const mx = X(i + 0.5), mz = Z(j + 0.5), ch = this.cell(Math.round(mx), Math.round(mz)), a = j * w + i, b = a + 1, c = a + w, d = c + 1; if (ch === ' ' || (g.edge === 'vuoto' && this.edge(mx, mz).d > 2.6)) continue; if (!out && D[a] > 6.5) continue; if (Math.abs(Y[a] - Y[d]) < Math.abs(Y[b] - Y[c])) T.push(a, c, d, a, d, b); else T.push(a, c, b, b, c, d); for (const k of [a, d]) bb.expandByPoint(v.set(pos[k * 3], Y[k], pos[k * 3 + 2])); }
      if (!T.length) continue; const q = new THREE.BufferGeometry(); q.setAttribute('position', geo.p); q.setAttribute('normal', geo.n); q.setAttribute('aP', geo.p); q.setAttribute('aW1', geo.a); q.setAttribute('aW2', geo.b); q.setAttribute('aV', geo.v); q.setIndex(new THREE.BufferAttribute(new Uint32Array(T), 1)); bb.expandByScalar(1); q.boundingBox = bb; q.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(q, this.mat); m.receiveShadow = true; m.castShadow = g.edge !== 'cala'; this.mesh.add(m);
    }
    void lv;
  }
}
