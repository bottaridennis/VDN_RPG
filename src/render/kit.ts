import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LAYER, flamesOf, scenery } from './arte';
import { MAT, U, leafDepth, leafDist } from './surface';
export { MAT, U };

export type V3 = [number, number, number];
/** `m`: strato di materiale (LAYER); se manca si deduce dal colore. */
export interface TF { at?: V3; rot?: V3; s?: number | V3; m?: number }
export type Layer = 'matte' | 'metal' | 'glow' | 'leaf';
export const LAYERS: Layer[] = ['matte', 'metal', 'glow', 'leaf'];
export interface Flame { p: V3; s: number; c: string }
const col = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
export const rnd = (seed: number) => { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const enc = (x: number) => Math.round(Math.sqrt(Math.min(1, Math.max(0, x / 1.4))) * 255);
/** Pietra, legno, stoffa… riconosciuti dalla tinta del pezzo. */
const guess = (c: string | number, l: Layer): number => {
  if (l === 'glow') return LAYER.luce; if (l === 'metal') return LAYER.metallo; if (l === 'leaf') return LAYER.fogliame; col.set(c).getHSL(hsl, THREE.SRGBColorSpace); const { h, s, l: L } = hsl;
  if (L > .74) return LAYER.liscio; if (s < .15) return L < .12 ? LAYER.liscio : LAYER.pietra; if (h > .17 && h < .46) return LAYER.fogliame; if (h > .046 && h < .13) return s > .2 && L < .6 ? LAYER.legno : LAYER.pietra; return LAYER.tessuto;
};
const wob = (x: number, y: number, z: number) => Math.sin(x * 5.3 + y * 3.1 + 1.7) * Math.cos(z * 4.7 - y * 2.3) * .6 + Math.sin(x * 11.9 - z * 9.7 + y * 8.3) * .3;
/** Parallelepipedo con spigoli smussati (24 vertici, facce piane e bordi raccordati). */
function chamfer(w: number, h: number, d: number): THREE.BufferGeometry {
  const m = Math.min(w, h, d); if (m < .024) return new THREE.BoxGeometry(w, h, d); const b = Math.min(.035, m * .16), g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2], v = [0, 0, 0];
  for (let i = 0; i < P.count; i++) {
    v[0] = P.getX(i); v[1] = P.getY(i); v[2] = P.getZ(i); const n = [N.getX(i), N.getY(i), N.getZ(i)], q = [0, 0, 0]; let k = 0;
    for (let a = 0; a < 3; a++) { const t = v[a] / H[a]; if (Math.abs(n[a]) > .5) continue; if (Math.abs(t) > .99) { q[a] = Math.sign(t); k++; } else v[a] = Math.sign(t) * (H[a] - b); }
    if (k) { for (let a = 0; a < 3; a++) if (Math.abs(n[a]) > .5) { v[a] -= Math.sign(n[a]) * b * (k === 1 ? .29 : .42); q[a] = n[a]; } else if (q[a]) v[a] -= q[a] * b * (k === 1 ? .29 : .42); const L = Math.hypot(...q); N.setXYZ(i, q[0] / L, q[1] / L, q[2] / L); }
    P.setXYZ(i, v[0], v[1], v[2]);
  }
  return g;
}
const netCache = new Map<string, THREE.BufferGeometry>();
/** Rete scolpita del catalogo, pronta da fondere. */
export function net(name: string): THREE.BufferGeometry {
  let g = netCache.get(name); if (g) return g; const n = scenery.get(name); if (!n) throw new Error(`Modello mancante: ${name}`); const c = n.pos.length / 3; g = new THREE.BufferGeometry();
  const N = new Int8Array(c * 4), C = new Uint8Array(c * 4), S = new Uint8Array(c * 4); for (let i = 0; i < c; i++) { for (let a = 0; a < 3; a++) { N[i * 4 + a] = n.nor[i * 3 + a]; C[i * 4 + a] = n.col[i * 3 + a]; } C[i * 4 + 3] = 255; S[i * 4] = n.q[i]; S[i * 4 + 1] = n.sway ? n.sway[i] : 0; if (n.q[i] === LAYER.luce) S[i * 4 + 2] = 255; }
  g.setAttribute('position', new THREE.BufferAttribute(n.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aP', new THREE.BufferAttribute(n.rest?.slice() ?? n.pos.slice(), 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 4)); g.setIndex(new THREE.BufferAttribute(n.idx, 1)); netCache.set(name, g); return g;
}
const M4 = (t: TF) => { const s = t.s ?? 1; return new THREE.Matrix4().compose(new THREE.Vector3(...(t.at ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(t.rot ?? [0, 0, 0]))), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)); };

/** Raccoglie pezzi e modelli e li fonde: un oggetto complesso costa 1–3 chiamate di disegno. */
export class Kit {
  parts: Record<Layer, THREE.BufferGeometry[]> = { matte: [], metal: [], glow: [], leaf: [] }; fires: Flame[] = [];
  add(g: THREE.BufferGeometry, color: string | number, t: TF = {}, layer: Layer = 'matte', shade = 0.12, sway = 0): this {
    const q = g.index ? g : g.clone(); if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); if (!q.attributes.normal) q.computeVertexNormals();
    const P = q.attributes.position, n = P.count, s = t.s ?? 1, sv = Array.isArray(s) ? s : [s, s, s], id = this.parts[layer].length, r = rnd(n * 31 + id * 977), L = t.m ?? guess(color, layer), aP = new Float32Array(n * 3), C = new Uint8Array(n * 4), S = new Uint8Array(n * 4), No = new Int8Array(n * 4), o = [r() * 9, r() * 9, r() * 9], tone = layer === 'glow' ? 1 : 1 + (r() - .5) * (shade + .1);
    q.computeBoundingBox(); const b = q.boundingBox!, e = [0, 1, 2].map(a => (b.max.getComponent(a) - b.min.getComponent(a)) * Math.abs(sv[a])), long = e[0] > e[1] && e[0] >= e[2] ? 0 : e[2] > e[1] ? 2 : 1, wood = L === LAYER.legno || L === LAYER.corteccia; col.set(color);
    const m = M4(t), N = q.attributes.normal; let w0 = 0;
    for (let i = 0; i < n; i++) {
      const v = [P.getX(i) * sv[0], P.getY(i) * sv[1], P.getZ(i) * sv[2]]; if (wood && long !== 1) { const k = v[1]; v[1] = v[long]; v[long] = k; } for (let a = 0; a < 3; a++) aP[i * 3 + a] = v[a] + o[a];
      const low = layer === 'glow' ? 1 : (1 + wob(v[0] + o[0], v[1] + o[1], v[2] + o[2]) * .13) * (.86 + .14 * Math.min(1, Math.max(0, (P.getY(i) - b.min.y) / Math.max(.02, b.max.y - b.min.y) * 2.5))), k = tone * low;
      C[i * 4] = enc(col.r * k); C[i * 4 + 1] = enc(col.g * k); C[i * 4 + 2] = enc(col.b * k); C[i * 4 + 3] = 255; S[i * 4] = L; if (layer === 'glow') S[i * 4 + 2] = 255; No[i * 4] = N.getX(i) * 127; No[i * 4 + 1] = N.getY(i) * 127; No[i * 4 + 2] = N.getZ(i) * 127;
    }
    const z = new THREE.BufferGeometry(); z.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => P.getComponent((i / 3) | 0, i % 3)), 3)); z.setAttribute('normal', new THREE.BufferAttribute(No, 4, true)); z.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); z.setAttribute('aP', new THREE.BufferAttribute(aP, 3)); z.setAttribute('aS', new THREE.BufferAttribute(S, 4)); z.setIndex(new THREE.BufferAttribute(Uint16Array.from(q.index!.array), 1)); z.applyMatrix4(m);
    if (layer === 'leaf') for (let i = 0; i < n; i++) { w0 = Math.max(0, z.attributes.position.getY(i)) * sway * 12; S[i * 4 + 1] = Math.min(255, w0 * 255); }
    this.parts[layer].push(z); return this;
  }
  /** Modello scolpito; `tint` moltiplica i colori cotti nei vertici. */
  model(name: string, t: TF = {}, tint?: string): this {
    const g = net(name).clone(); if (tint) { col.set(tint); const C = g.attributes.color.array as Uint8Array, k = [Math.sqrt(col.r), Math.sqrt(col.g), Math.sqrt(col.b)]; for (let i = 0; i < C.length; i += 4) for (let a = 0; a < 3; a++) C[i + a] *= k[a]; }
    const at = t.at ?? [0, 0, 0], s = t.s ?? 1, sv = Array.isArray(s) ? s : [s, s, s], P = g.attributes.aP.array as Float32Array, Q = scenery.get(name)!.q; for (let i = 0; i < P.length; i++) if (Q[(i / 3) | 0] < LAYER.natura) P[i] = P[i] * sv[i % 3] + at[i % 3] * 1.37;
    if (sv[0] * sv[1] * sv[2] < 0) { const I = g.index!.array as Uint16Array; for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } }
    const m = M4(t); g.applyMatrix4(m); this.parts[scenery.get(name)!.sway ? 'leaf' : 'matte'].push(g); for (const f of flamesOf[name] ?? []) this.flame(new THREE.Vector3(...f).applyMatrix4(m).toArray() as V3, .42); return this;
  }
  flame(p: V3, s = 1, c = '#ffffff') { this.fires.push({ p, s, c }); return this; }
  /** Copia i pezzi di un altro insieme, trasformati. */
  put(o: Kit, m: THREE.Matrix4) { for (const l of LAYERS) for (const g of o.parts[l]) { const c = g.clone(); c.applyMatrix4(m); this.parts[l].push(c); } const s = new THREE.Vector3().setFromMatrixScale(m).y; for (const f of o.fires) this.fires.push({ ...f, p: new THREE.Vector3(...f.p).applyMatrix4(m).toArray(), s: f.s * s }); return this; }
  /** Un gruppo di pezzi spostato tutto insieme. */
  g(f: (k: Kit) => void, at: V3, ry = 0) { const q = new Kit(); f(q); return this.put(q, new THREE.Matrix4().makeRotationY(ry).setPosition(...at)); }
  box(w: number, h: number, d: number, c: string, t?: TF, l?: Layer, sh?: number) { return this.add(l === 'glow' ? new THREE.BoxGeometry(w, h, d) : chamfer(w, h, d), c, t, l, sh); }
  cyl(a: number, b: number, h: number, c: string, t?: TF, l?: Layer, n = 7, open = false) { const g = new THREE.CylinderGeometry(a, b, h, Math.max(b < .03 ? 6 : 12, n), h > .5 && Math.max(a, b) > .04 ? 4 : 1, open), P = g.attributes.position, R = Math.max(a, b); if (R > .04 && l !== 'glow' && l !== 'metal') for (let i = 0; i < P.count; i++) { const k = 1 + wob(P.getX(i) / R, P.getY(i) * 3, P.getZ(i) / R) * .045; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } return this.add(g, c, t, l); }
  cone(r: number, h: number, c: string, t?: TF, l?: Layer, n = 7) { return this.add(new THREE.ConeGeometry(r, h, n === 4 ? 4 : Math.max(n, 12), 2), c, t, l); }
  ball(r: number, c: string, t?: TF, l?: Layer, w = 8, h = 6) { return this.add(new THREE.SphereGeometry(r, Math.max(w, r < .05 ? 8 : 16), Math.max(h, r < .05 ? 6 : 11)), c, t, l); }
  ico(r: number, c: string, t?: TF, l?: Layer, d = 0) { const g = new THREE.SphereGeometry(r, 16, 11), P = g.attributes.position; void d; if (l !== 'glow') { for (let i = 0; i < P.count; i++) { const k = 1 + wob(P.getX(i) / r * .8, P.getY(i) / r * .8, P.getZ(i) / r * .8) * .16; P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } } return this.add(g, c, t, l); }
  torus(r: number, q: number, c: string, t?: TF, l?: Layer, arc = Math.PI * 2, n = 12) { return this.add(new THREE.TorusGeometry(r, q, q < .02 ? 5 : 9, Math.max(n, 20), arc), c, t, l); }
  tube(pts: V3[], r: number, c: string, l?: Layer, n = 5, taper = 1) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg = Math.max(6, pts.length * 4); n = r < .03 ? Math.max(5, n) : Math.max(9, n); const g = new THREE.TubeGeometry(cv, seg, r, n);
    if (taper !== 1) { const P = g.attributes.position; for (let i = 0; i <= seg; i++) { const o = cv.getPointAt(i / seg), k = 1 + (taper - 1) * (i / seg); for (let j = 0; j <= n; j++) { const q = i * (n + 1) + j; P.setXYZ(q, o.x + (P.getX(q) - o.x) * k, o.y + (P.getY(q) - o.y) * k, o.z + (P.getZ(q) - o.z) * k); } } }
    return this.add(g, c, {}, l);
  }
  /** Roccia scolpita, scelta e orientata dal seme. */
  rock(r: number, c: string, seed: number, t: TF = {}, l?: Layer) { const s = t.s ?? 1, v = Array.isArray(s) ? s : [s, s, s]; void l; return this.model(`roccia${Math.abs(seed) % 6}`, { at: t.at, rot: t.rot ?? [0, seed * 1.7, 0], s: [v[0] * r * 1.02, v[1] * r * 1.1, v[2] * r * 1.02] }, c); }
  merge(...ls: Layer[]) { const a = ls.flatMap(l => this.parts[l]); if (!a.length) return; const n = a.reduce((s, g) => s + g.attributes.position.count, 0); if (n > 65535) for (const g of a) g.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.index!.array), 1)); return mergeGeometries(a) ?? undefined; }
  /** Gruppo pronto per una mappa o un oggetto mobile. */
  build(world = false): THREE.Group {
    const g = new THREE.Group(), put = (q: THREE.BufferGeometry | undefined, m: THREE.Material, sh: boolean) => { if (!q) return; if (world) { const ps = tiles(q); if (ps.length > 1) { for (const p of ps) put1(p, m, sh); return; } } put1(q, m, sh); }, put1 = (q: THREE.BufferGeometry, m: THREE.Material, sh: boolean) => { const x = new THREE.Mesh(q, m); x.castShadow = x.receiveShadow = sh; if (m === MAT.leaf) { x.customDepthMaterial = leafDepth; x.customDistanceMaterial = leafDist; } g.add(x); };
    put(this.merge('matte', 'metal'), world ? MAT.world : MAT.matte, true); put(this.merge('leaf'), MAT.leaf, true); put(this.merge('glow'), world ? MAT.world : MAT.matte, false); if (this.fires.length) g.add(flames(this.fires)); return g;
  }
}
/** Divide una rete grande in riquadri che condividono i vertici: si disegna (e si ombreggia) solo ciò che è in vista. */
function tiles(g: THREE.BufferGeometry, size = 13): THREE.BufferGeometry[] {
  const I = g.index!, P = g.attributes.position, T = new Map<string, number[]>(); if (I.count < 9000) return [g];
  for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2), k = `${Math.floor((P.getX(a) + P.getX(b) + P.getX(c)) / 3 / size)},${Math.floor((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 / size)}`; let l = T.get(k); if (!l) T.set(k, l = []); l.push(a, b, c); }
  const box = new THREE.Box3(), v = new THREE.Vector3(), U4 = P.count > 65535;
  return [...T.values()].map(l => { const q = new THREE.BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(new THREE.BufferAttribute(U4 ? new Uint32Array(l) : new Uint16Array(l), 1)); box.makeEmpty(); for (const j of l) box.expandByPoint(v.fromBufferAttribute(P, j)); q.boundingBox = box.clone(); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return q; });
}
export function flames(fs: Flame[]) {
  const n = fs.length, p = new Float32Array(n * 12), F = new Float32Array(n * 16), T = new Float32Array(n * 12), ix: number[] = []; fs.forEach((f, i) => { col.set(f.c); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], j) => { p.set([x, y, 0], (i * 4 + j) * 3); F.set([...f.p, .17 * f.s], (i * 4 + j) * 4); T.set([col.r, col.g, col.b], (i * 4 + j) * 3); }); const b = i * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aF', new THREE.BufferAttribute(F, 4)); g.setAttribute('tintF', new THREE.BufferAttribute(T, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, MAT.fire); m.frustumCulled = false; m.renderOrder = 8; return m;
}
export const dispose = (o: THREE.Object3D) => o.traverse(x => { const m = x as THREE.Mesh; if (m.geometry) m.geometry.dispose(); if ((x as THREE.InstancedMesh).isInstancedMesh) (x as THREE.InstancedMesh).dispose(); });
