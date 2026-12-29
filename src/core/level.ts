import type { GameState, MapDef } from './types';
import { all } from './conditions';

export const SOLID = new Set(['#', '~', 'k', 'w', 'b', ' ']);
export const TALL = new Set(['#', 'b', ' ']);
export const DIFFICULT = new Set(['s', 'm']);
export const CELL_CHARS = new Set(['#', '~', 'k', 'w', 'b', ' ', '.', ',', ':', '=', 's', 'm', 't', 'o']);
export const STEP = 0.75;
export interface P { x: number; z: number }

/** Modello logico della mappa: stessa griglia per collisioni, percorsi e combattimento. */
export class Level {
  w: number; h: number; ch: string[]; height: Float32Array; solid: Uint8Array; propSolid: Uint8Array;
  constructor(public def: MapDef) {
    this.h = def.grid.length; this.w = Math.max(...def.grid.map(r => r.length));
    const n = this.w * this.h;
    this.ch = new Array(n).fill(' '); this.height = new Float32Array(n); this.solid = new Uint8Array(n); this.propSolid = new Uint8Array(n);
    const en = (def as unknown as { elevNum?: number[][] }).elevNum;
    for (let z = 0; z < this.h; z++) for (let x = 0; x < this.w; x++) {
      const i = z * this.w + x, c = def.grid[z][x] ?? ' ';
      this.ch[i] = c; this.solid[i] = SOLID.has(c) ? 1 : 0;
      this.height[i] = en ? en[z][x] : def.elev ? parseInt(def.elev[z]?.[x] ?? '0', 36) * 0.25 : 0;
    }
  }
  /** Ricalcola gli ostacoli mobili in base allo stato del mondo. */
  refresh(s: GameState) {
    this.propSolid.fill(0);
    const mark = (x: number, z: number, r: number) => {
      for (let cz = Math.floor(z - r); cz <= Math.ceil(z + r); cz++) for (let cx = Math.floor(x - r); cx <= Math.ceil(x + r); cx++)
        if (this.inside(cx, cz) && Math.hypot(cx - x, cz - z) <= Math.max(r, 0.5)) this.propSolid[cz * this.w + cx] = 1;
    };
    for (const p of this.def.props) if (p.solid && all(s, p.if)) {
      if (!p.area) { mark(p.x, p.z, p.solid); continue; }
      const [x0, x1, z0, z1] = p.area, c = Math.cos(p.r ?? 0), n = Math.sin(p.r ?? 0), R = Math.max(-x0, x1) + Math.max(-z0, z1) + 1, k = 0.2;
      for (let cz = Math.floor(p.z - R); cz <= p.z + R; cz++) for (let cx = Math.floor(p.x - R); cx <= p.x + R; cx++) { const dx = cx - p.x, dz = cz - p.z, a = dx * c - dz * n, b = dx * n + dz * c; if (this.inside(cx, cz) && a >= x0 - k && a <= x1 + k && b >= z0 - k && b <= z1 + k) this.propSolid[cz * this.w + cx] = 1; }
    }
    for (const e of this.def.entities) if ((e.solid ?? e.kind === 'npc') && all(s, e.if) && !(e.once && s.consumed[`ent:${this.def.id}/${e.id}`])) mark(e.x, e.z, 0.5);
  }
  inside(x: number, z: number) { return x >= 0 && z >= 0 && x < this.w && z < this.h; }
  idx(x: number, z: number) { return z * this.w + x; }
  blocked(x: number, z: number) { return !this.inside(x, z) || !!this.solid[this.idx(x, z)] || !!this.propSolid[this.idx(x, z)]; }
  difficult(x: number, z: number) { return DIFFICULT.has(this.ch[this.idx(x, z)]); }
  hAt(x: number, z: number) { return this.inside(x, z) ? this.height[this.idx(x, z)] : 0; }
  /** Altezza continua (bilineare fra celle calpestabili). */
  surface(x: number, z: number): number {
    const x0 = Math.floor(x), z0 = Math.floor(z), fx = x - x0, fz = z - z0;
    let sum = 0, w = 0;
    for (const [dx, dz, k] of [[0, 0, (1 - fx) * (1 - fz)], [1, 0, fx * (1 - fz)], [0, 1, (1 - fx) * fz], [1, 1, fx * fz]] as const) {
      const cx = x0 + dx, cz = z0 + dz;
      if (!this.inside(cx, cz) || this.solid[this.idx(cx, cz)]) continue;
      const k2 = k + 1e-4; sum += this.hAt(cx, cz) * k2; w += k2;
    }
    return w ? sum / w : this.hAt(Math.round(x), Math.round(z));
  }
  canStep(ax: number, az: number, bx: number, bz: number): boolean {
    if (this.blocked(bx, bz)) return false;
    if (Math.abs(this.hAt(ax, az) - this.hAt(bx, bz)) > STEP) return false;
    if (ax !== bx && az !== bz) return !this.blocked(ax, bz) && !this.blocked(bx, az); // niente tagli d'angolo
    return true;
  }
  /** Movimento continuo con raggio: scivola lungo gli ostacoli, non li attraversa. */
  slide(p: P, dx: number, dz: number, r = 0.3): P {
    const cur = { x: Math.round(p.x), z: Math.round(p.z) };
    const ok = (x: number, z: number) => {
      for (const [ox, oz] of [[r, r], [r, -r], [-r, r], [-r, -r]]) {
        const cx = Math.round(x + ox), cz = Math.round(z + oz);
        if (cx === cur.x && cz === cur.z) continue;
        if (this.blocked(cx, cz) || Math.abs(this.hAt(cx, cz) - this.hAt(cur.x, cur.z)) > STEP) return false;
      }
      return true;
    };
    let { x, z } = p;
    if (ok(x + dx, z)) x += dx;
    if (ok(x, z + dz)) z += dz;
    return { x, z };
  }
  path(from: P, to: P, opt: { occupied?: (x: number, z: number) => boolean; adjacent?: boolean; max?: number; pass?: (x: number, z: number) => boolean } = {}): P[] | null {
    const f = { x: Math.round(from.x), z: Math.round(from.z) }, t = { x: Math.round(to.x), z: Math.round(to.z) };
    const done = (x: number, z: number) => opt.adjacent ? Math.max(Math.abs(x - t.x), Math.abs(z - t.z)) <= 1 : x === t.x && z === t.z;
    if (!opt.adjacent && this.blocked(t.x, t.z)) return null;
    const n = this.w * this.h, g = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
    const open: [number, number][] = [[0, this.idx(f.x, f.z)]];
    if (!this.inside(f.x, f.z)) return null;
    g[open[0][1]] = 0;
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [, cur] = open.splice(bi, 1)[0];
      const x = cur % this.w, z = (cur - x) / this.w;
      if (done(x, z) && !(cur !== this.idx(f.x, f.z) && opt.occupied?.(x, z))) {
        const out: P[] = []; for (let c = cur; c !== -1; c = prev[c]) out.push({ x: c % this.w, z: Math.floor(c / this.w) });
        return out.reverse();
      }
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const nx = x + dx, nz = z + dz;
        const over = !!opt.pass?.(nx, nz);
        if (!this.canStep(x, z, nx, nz) || (opt.occupied?.(nx, nz) && !over)) continue;
        const ni = this.idx(nx, nz), c = g[cur] + (dx && dz ? 1.01 : 1) * (over || this.difficult(nx, nz) ? 2 : 1);
        if (c < g[ni] && c <= (opt.max ?? Infinity)) { g[ni] = c; prev[ni] = cur; open.push([c + Math.max(Math.abs(nx - t.x), Math.abs(nz - t.z)), ni]); }
      }
    }
    return null;
  }
  /** Celle raggiungibili con un dato movimento (1 cella = 1,5 m; diagonali 1 cella, regola base 2014). */
  reach(from: P, moves: number, occupied: (x: number, z: number) => boolean, pass?: (x: number, z: number) => boolean): Map<number, { cost: number; prev: number }> {
    const out = new Map<number, { cost: number; prev: number }>(); const s = this.idx(from.x, from.z);
    out.set(s, { cost: 0, prev: -1 }); let open = [s];
    while (open.length) {
      open.sort((a, b) => out.get(a)!.cost - out.get(b)!.cost);
      const cur = open.shift()!, x = cur % this.w, z = Math.floor(cur / this.w), cc = out.get(cur)!.cost;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (!this.canStep(x, z, nx, nz) || occupied(nx, nz)) continue;
        const ni = this.idx(nx, nz), c = cc + (pass?.(nx, nz) || this.difficult(nx, nz) ? 2 : 1);
        if (c <= moves && c < (out.get(ni)?.cost ?? Infinity)) { out.set(ni, { cost: c, prev: cur }); open.push(ni); }
      }
    }
    return out;
  }
  sight(a: P, b: P): boolean {
    const n = Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) * 2;
    for (let i = 1; i < n; i++) {
      const x = Math.round(a.x + ((b.x - a.x) * i) / n), z = Math.round(a.z + ((b.z - a.z) * i) / n);
      if ((x === a.x && z === a.z) || (x === b.x && z === b.z)) continue;
      if (!this.inside(x, z) || TALL.has(this.ch[this.idx(x, z)])) return false;
    }
    return true;
  }
  /** Copertura parziale (+2 CA) se un ostacolo solido o una creatura sta sulla linea. */
  cover(a: P, b: P, occ: (x: number, z: number) => boolean): number {
    const n = Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) * 2;
    for (let i = 1; i < n; i++) {
      const x = Math.round(a.x + ((b.x - a.x) * i) / n), z = Math.round(a.z + ((b.z - a.z) * i) / n);
      if ((x === a.x && z === a.z) || (x === b.x && z === b.z)) continue;
      if (this.propSolid[this.idx(x, z)] || occ(x, z)) return 2;
    }
    return 0;
  }
}
export const cheb = (a: P, b: P) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
