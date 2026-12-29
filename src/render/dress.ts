import * as THREE from 'three';
import type { Level } from '../core/level';
import { scenery } from './arte';
import { net } from './kit';
import { MAT, instDepth, instDist } from './surface';
import { noise, type Terrain } from './terrain';
import type { Theme } from './themes';

const H = (x: number, z: number) => { let h = (x * 374761393 + z * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
interface One { x: number; y: number; z: number; r: number; s: number; c: THREE.Color }
const CH = 14, white = new THREE.Color('#fff');
/** Vegetazione, massi, detriti: disposti con regole di luogo, mai sui percorsi, e disegnati a istanze per riquadri. */
export function dress(t: Terrain, lv: Level, th: Theme, density: number): THREE.Group {
  const out = new THREE.Group(), g = t.g, open = g.edge === 'cala' || g.edge === 'sale', bags = new Map<string, One[]>(), busy = [...lv.def.entities.map(e => ({ x: e.x, z: e.z, r: 0.75 })), ...lv.def.props.map(p => ({ x: p.x, z: p.z, r: Math.max(0.55, (p.solid ?? 0) + 0.35) })), ...Object.values(lv.def.spawns).map(s => ({ x: (s as { x: number }).x, z: (s as { z: number }).z, r: 0.7 }))];
  const free = (x: number, z: number, k = 1) => busy.every(b => (b.x - x) ** 2 + (b.z - z) ** 2 > (b.r * k) ** 2), cell = (x: number, z: number) => lv.inside(Math.round(x), Math.round(z)) ? lv.ch[lv.idx(Math.round(x), Math.round(z))] : '?';
  const put = (m: string, x: number, z: number, s: number, c = white, dy = 0, r?: number) => { const k = `${m}|${Math.floor(x / CH)}|${Math.floor(z / CH)}`, y = t.at(x, z) + dy; (bags.get(k) ?? bags.set(k, []).get(k)!).push({ x, y, z, r: r ?? H(x * 977 | 0, z * 991 | 0) * 6.283, s, c }); };
  const slope = (x: number, z: number) => Math.hypot(t.at(x + 0.3, z) - t.at(x - 0.3, z), t.at(x, z + 0.3) - t.at(x, z - 0.3)) / 0.6, rock = new THREE.Color(g.rock), floor = new THREE.Color(g.floor), grass = new THREE.Color(g.grass ?? '#667044'), tint = (c: THREE.Color, k: number) => c.clone().multiplyScalar(k), dry = new THREE.Color(g.alt);
  const has = (m: string) => lv.def.props.some(p => p.m === m), trees = th.trees ?? (has('albero_rosso') ? ['albero_rosso', 'albero_rosso1', 'albero_rosso2', 'albero2', 'secco1'] : has('pino') ? ['pino', 'pino1', 'pino2'] : has('cipresso') ? ['cipresso', 'cipresso1', 'albero1'] : ['albero', 'albero1', 'albero2', 'secco', 'secco2']), sea = g.sea ?? th.water?.y ?? -1e6, M = 9;
  // foglie cadute sotto le chiome
  const shed = (m: string, x: number, z: number, n: number) => { if (!/^albero/.test(m)) return; for (let i = 0; i < n; i++) { const a = H(x * 31 + i | 0, z * 17 | 0) * 6.283, r = 0.3 + H(z * 23 + i | 0, x * 13 | 0) * 1.5, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (t.at(u, v) > sea + 0.06 && slope(u, v) < 0.9) put(m.startsWith('albero_rosso') ? 'foglie' : 'foglie1', u, v, 0.8 + H(i, x | 0) * 0.5, white, 0.012); } };
  if (open) for (const p of lv.def.props) shed(p.m, p.x, p.z, 5);
  if (open && g.grass) {
    // prato: fitto sulle prode, rado dove si cammina, assente sui sentieri
    const st = 0.36 / Math.sqrt(density); for (let j = 0; j * st < lv.h + 2 * M; j++) for (let i = 0; i * st < lv.w + 2 * M; i++) {
      const x = -M + (i + H(i, j) * 0.95) * st, z = -M + (j + H(j + 71, i) * 0.95) * st, d = t.rim(x, z), c = cell(x, z), q = H(i + 13, j + 7), n = noise(x * 0.45, z * 0.45) * 0.65 + noise(x * 1.4 + 9, z * 1.4) * 0.35; if (d > 7) continue; const walk = d < 0.05;
      const p = walk ? (c === ',' ? 0.62 : c === '.' ? 0.17 : 0) * (n > 0.42 ? 1.2 : 0.35) : c === '~' || c === 'k' ? 0.1 : (d < 3 ? 0.95 : 0.55) * (n > 0.36 ? 1 : 0.3); if (q > p) continue; const y = t.at(x, z); if (y < sea + 0.08 || (!walk && slope(x, z) > 1.7) || !free(x, z, walk ? 0.8 : 0.45)) continue;
      const k = H(i, j + 3); put(walk ? (k < 0.6 ? 'erba2' : 'erba0') : k < 0.45 ? 'erba1' : 'erba0', x, z, (walk ? 0.7 : 1.05) * (0.85 + k * 0.6), tint(grass.clone().lerp(dry, H(j, i) * 0.55), 1.5 + n * 1.1));
    }
  }
  const s2 = 0.95 / Math.sqrt(density); for (let j = 0; j * s2 < lv.h + 2 * M; j++) for (let i = 0; i * s2 < lv.w + 2 * M; i++) {
    const x = -M + (i + H(i + 5, j) * 0.9) * s2, z = -M + (j + H(j + 11, i) * 0.9) * s2, d = t.rim(x, z), c = cell(x, z), q = H(i + 17, j + 29), k = H(j, i + 41); if (d > 7.5 || (g.wall && 'b?'.includes(c) && d > 0.02)) continue; const walk = d < 0.05, y = t.at(x, z), wet = y < sea + 0.05;
    if (walk) { // dove si cammina: solo minuzie rasoterra, vicino ai bordi
      if (c === 'o' || c === ' ' || !free(x, z)) continue; const near = Math.min(...[[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]].map(([a, b]) => lv.blocked(Math.round(x + a), Math.round(z + b)) ? 0 : 1)); const p = near ? 0.05 : 0.42; if (q > p) continue;
      put(k < 0.55 ? 'sassi' : k < 0.8 ? 'detriti' : (th.moss ?? 0) > 0.4 && !near ? 'funghi' : 'sassi', x, z, k > 0.8 ? 0.8 : 0.45 + k * 0.4, k > 0.8 && (th.moss ?? 0) > 0.4 && !near ? white : tint(floor, 1.5)); if (!open && !near && k > 0.93) put('ossa', x + 0.3, z, 0.8); continue;
    }
    if (g.edge === 'vuoto' || wet) { if (wet && open && d < 2 && q < 0.2 && y > sea - 0.35) put('canne', x, z, 0.8 + k * 0.5); continue; }
    if (open) {
      const sl = slope(x, z); if (c === '~' && sl > 2) continue; if (sl > 1.3) { if (q < 0.5) put(`roccia${Math.floor(k * 6)}`, x, z, 0.4 + k * 0.75, tint(rock, 1.05 + k * 0.4), -0.1); continue; }
      if (!free(x, z, 0.9)) continue; if (d > 1.5 && q < 0.085 + Math.min(0.11, d * 0.02)) { const m = trees[Math.floor(k * trees.length) % trees.length]; put(m, x, z, 0.85 + k * 0.5, tint(white, 0.8 + k * 0.3), -0.05); shed(m, x, z, 4); } else if (q < 0.33) put(`cespuglio${['', '1', '2'][Math.floor(k * 3)]}`, x, z, 0.7 + k * 0.7, tint(white, 0.8 + H(i, j) * 0.4), -0.04); else if (q < 0.47) put(`roccia${Math.floor(k * 6)}`, x, z, 0.16 + k * k * 0.6, tint(rock, 1.05 + k * 0.4), -0.06); else if (q < 0.6) put(k < 0.45 ? 'felce' : k < 0.6 ? 'trifoglio' : k < 0.72 ? 'pianta' : k < 0.8 ? 'pianta1' : k < 0.87 ? 'fiore' : k < 0.94 ? 'fiore1' : 'funghi', x, z, 0.8 + H(i, j + 3) * 0.5, tint(white, 0.85 + k * 0.3)); else if (q < 0.67) put('sassi', x, z, 1, tint(rock, 1.4));
    } else if (d < 1.1 && c !== '~') { if (q < 0.4) put(`roccia${Math.floor(k * 6)}`, x, z, 0.24 + k * 0.42, tint(rock, 1 + k * 0.5), -0.12); else if (q < 0.55) put('radici', x, z, 0.7 + k * 0.5, tint(white, 0.8)); }
  }
  // pareti di roccia: lastroni sporgenti lungo l’orlo delle grotte
  if (g.edge === 'grotta' && !g.wall) for (let z = 0; z < lv.h; z++) for (let x = 0; x < lv.w; x++) { if (lv.solid[lv.idx(x, z)]) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = cell(x + a, z + b); if (c !== '#' && c !== '?') continue; const q = H(x * 5 + a, z * 7 + b); if (q > 0.72) continue; const px = x + a * (1.0 + q * 0.3) + b * (q - 0.35) * 0.8, pz = z + b * (1.0 + q * 0.3) + a * (q - 0.35) * 0.8; if (!free(x + a * 0.5, z + b * 0.5, 0.7)) continue; put(`rupe${Math.floor(q * 97) % 3}`, px, pz, 0.62 + H(z, x) * 0.45, tint(rock, 1.0 + H(x, z + a) * 0.5), lv.hAt(x, z) + 0.55 - t.at(px, pz), Math.atan2(-a, -b)); } }
  for (const [key, a] of bags) {
    const m = key.split('|')[0], src = net(m), n = a.length, T = new Float32Array(n * 4), C = new Float32Array(n * 4), geo = new THREE.InstancedBufferGeometry(), bb = new THREE.Box3(), v = new THREE.Vector3(); src.computeBoundingSphere(); a.forEach((o, i) => { T.set([o.x, o.y, o.z, o.r], i * 4); C.set([o.c.r, o.c.g, o.c.b, o.s], i * 4); bb.expandByPoint(v.set(o.x, o.y, o.z)); });
    for (const k of ['position', 'normal', 'color', 'aP', 'aS']) geo.setAttribute(k, src.attributes[k]); geo.setIndex(src.index); geo.setAttribute('iT', new THREE.InstancedBufferAttribute(T, 4)); geo.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4)); geo.instanceCount = n; bb.expandByScalar(src.boundingSphere!.radius * 1.5 + 0.5); geo.boundingBox = bb; geo.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
    const low = /^(erba|felce|trifoglio|pianta|fiore|foglie|funghi)/.test(m), leafy = !!scenery.get(m)?.sway, q = new THREE.Mesh(geo, low ? MAT.grass : leafy ? MAT.iLeaf : MAT.iRock); q.receiveShadow = true; q.castShadow = !low && !/^(sassi|ossa)/.test(m); if (q.castShadow) { q.customDepthMaterial = instDepth; q.customDistanceMaterial = instDist; } out.add(q);
  }
  return out;
}
