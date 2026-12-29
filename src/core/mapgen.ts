import type { MapDef } from './types';

/** La spirale dell'Anello: una corsia archimedea che scende verso il pozzo centrale. */
export const SPIRAL = { size: 43, turns: 2.35, r0: 18, pitch: 5, half: 1.55, drop: 4.4 };
export function spiralPoint(phi: number, off = 0) {
  const c = SPIRAL.size / 2, r = SPIRAL.r0 - (phi / (Math.PI * 2)) * SPIRAL.pitch + off;
  return { x: c + Math.cos(phi) * r - 0.5, z: c + Math.sin(phi) * r - 0.5, rot: Math.atan2(-Math.sin(phi), Math.cos(phi)) };
}
type Polar = { x: number; z: number; phi?: number; off?: number };

export function expandMap(m: MapDef): MapDef {
  if (m.generator !== 'spirale') return m;
  const N = SPIRAL.size, c = N / 2, end = SPIRAL.turns * Math.PI * 2;
  const grid: string[] = [], elev: number[][] = [];
  for (let z = 0; z < N; z++) {
    let row = ''; const er: number[] = [];
    for (let x = 0; x < N; x++) {
      const dx = x + 0.5 - c, dz = z + 0.5 - c, r = Math.hypot(dx, dz);
      let th = Math.atan2(dz, dx); if (th < 0) th += Math.PI * 2;
      let ch = r > SPIRAL.r0 + 1 ? '#' : 'k', h = 0, best = 1e9;
      for (let k = 0; k < 4; k++) {
        const phi = th + k * Math.PI * 2;
        const p = Math.min(phi, end);
        const R = SPIRAL.r0 - (p / (Math.PI * 2)) * SPIRAL.pitch, d = Math.abs(r - R), hh = -(p / (Math.PI * 2)) * SPIRAL.drop;
        if (d < best) { best = d; h = hh; }
        if (phi <= end && d <= SPIRAL.half) { ch = '.'; h = hh; }
      }
      // l'orlo d'erba da cui si arriva
      if (r > SPIRAL.r0 + 1.4) { ch = '#'; h = 0; }
      const start = spiralPoint(0);
      if (x >= start.x - 1 && x <= N - 2 && Math.abs(z - start.z) <= 1.6) { ch = ch === '.' ? '.' : ','; if (ch === ',') h = 0; }
      const lastR = SPIRAL.r0 - SPIRAL.turns * SPIRAL.pitch;
      if (r < lastR - SPIRAL.half - 0.4) { ch = '~'; }
      row += ch; er.push(h);
    }
    grid.push(row); elev.push(er);
  }
  const fix = <T extends Polar>(o: T): T => (o.phi === undefined ? o : { ...o, ...(() => { const p = spiralPoint(o.phi!, o.off ?? 0); return { x: p.x, z: p.z, rot: (o as unknown as { rot?: number }).rot ?? p.rot }; })() });
  // gli oggetti seguono la corsia; quelli appesi alla parete, fuori dalla corsia, guardano verso il pozzo
  const turn = (o: MapDef['props'][number] & Polar) => { const q = fix(o); return o.phi === undefined ? q : { ...q, r: (o.r ?? 0) + (Math.abs(o.off ?? 0) >= 1.4 ? Math.atan2(-Math.cos(o.phi), -Math.sin(o.phi)) : spiralPoint(o.phi).rot) }; };
  /** Nelle mappe a spirale il segnale si scrive come [angolo, scarto, altezza]. */
  const sign = (e: MapDef['entities'][number]) => { const q = fix(e as typeof e & Polar); if (!q.segno) return q; const p = spiralPoint(q.segno[0], q.segno[1]); return { ...q, segno: [p.x, p.z, q.segno[2]] as [number, number, number] }; };
  return { ...m, grid, elevNum: elev, entities: m.entities.map(sign), props: m.props.map(turn), lights: m.lights.map(fix), spawns: Object.fromEntries(Object.entries(m.spawns).map(([k, v]) => [k, fix(v)])) } as MapDef;
}
