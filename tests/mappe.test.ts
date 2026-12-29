import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { controlla } from '../tools/controllo-mappe.mjs';
import { ENCOUNTERS, MAPS } from '../src/core/data';
import { Level } from '../src/core/level';
import { newGame } from '../src/core/state';
import { Session } from '../src/game/session';
import type { MapDef } from '../src/core/types';

const at = (map: string, x: number, z: number) => { const s = newGame('mappa'); s.map = map; s.pos = { x, z, rot: 0 }; return new Session(s); };
const raw = (id: string) => JSON.parse(fs.readFileSync(`data/maps/${id}.json`, 'utf8')) as MapDef;

describe('disposizione delle mappe', () => {
  it('niente oggetti compenetrati o attraversabili, ogni uscita ha il suo passaggio, ogni segnale la sua cosa', () => { for (const id of Object.keys(MAPS)) expect(controlla(raw(id)), id).toEqual([]); });
  it('il controllo si accorge degli errori', () => {
    const m = raw('stanza'); expect(controlla(m)).toEqual([]); const t = m.props.find(p => p.m === 'tavolo_diario')!;
    expect(controlla({ ...m, props: [...m.props, { m: 'letto', x: t.x + 0.2, z: t.z, solid: 0.6 }] }).length).toBeGreaterThan(0);
    const c = raw('crinale'); expect(controlla({ ...c, props: c.props.filter(p => p.m !== 'cartello') }).join()).toMatch(/cartello/);
    expect(controlla({ ...raw('biblioteca'), props: raw('biblioteca').props.filter(p => p.m !== 'arco_scala') }).join()).toMatch(/uscita «scala»/);
  });
  it('nessuna casella degli scontri è occupata da un oggetto', () => {
    for (const e of Object.values(ENCOUNTERS)) { const l = new Level({ ...MAPS[e.map], entities: [] }); l.refresh(newGame('s')); for (const c of [...e.enemies, ...e.party]) expect(l.blocked(c.x, c.z), `${e.id} (${c.x}, ${c.z})`).toBe(false); }
  });
  it('ogni interazione si raggiunge a piedi da un arrivo, una volta aperti i passaggi che dipendono dalla storia', () => {
    const chiuse: string[] = [];
    for (const m of Object.values(MAPS)) {
      const l = new Level({ ...m, props: m.props.filter(p => !p.if) }); l.refresh(newGame('r')); const ok = new Set<number>(); for (const p of Object.values(m.spawns)) for (const i of l.reach({ x: Math.round(p.x), z: Math.round(p.z) }, 1e6, () => false).keys()) ok.add(i);
      for (const e of m.entities) if (e.node && ![...ok].some(i => Math.hypot(i % l.w - e.x, Math.floor(i / l.w) - e.z) <= (e.r ?? 1.9))) chiuse.push(`${m.id}/${e.id}`);
    }
    expect(chiuse).toEqual([]);
  });
});
describe('segnali', () => {
  it('uno solo per conversazione, e si spegne dopo la visita', () => {
    const S = at('stanza', 8, 6), i = S.signs(), nodi = i.map(e => e.node); expect(new Set(nodi).size).toBe(nodi.length); expect(i.length).toBeGreaterThan(2);
    const e = i.find(q => q.id === 'finestra13')!; expect(S.seen(e)).toBe(false); S.open(e.node!); expect(S.seen(e)).toBe(true);
    const g = at('crinale_rosso', 26, 24), soldati = g.entities().filter(q => q.node === 'C10_SENZANOME'); expect(soldati.length).toBeGreaterThan(2); expect(g.signs().filter(q => q.node === 'C10_SENZANOME').length).toBe(1);
    const u = MAPS.biblioteca.entities.find(q => q.kind === 'uscita')!; expect(at('biblioteca', 6, 27).seen(u)).toBe(false);
  });
});
describe('salvataggi e oggetti spostati', () => {
  it('da qualunque punto calpestabile si può ripartire', () => {
    for (const id of Object.keys(MAPS)) {
      const m = MAPS[id], l = new Level(m); let n = 0; const S0 = newGame('q'); l.refresh(S0);
      for (let z = 0; z < l.h; z++) for (let x = 0; x < l.w; x++) if (!l.solid[l.idx(x, z)] && l.propSolid[l.idx(x, z)] && n++ % 3 === 0) { const S = at(id, x, z), p = S.s.pos; expect(S.level.blocked(p.x, p.z), `${id} (${x}, ${z})`).toBe(false); expect(Math.hypot(p.x - x, p.z - z), `${id} (${x}, ${z})`).toBeLessThan(7); }
    }
  });
  it('chi sta in un punto libero non viene spostato', () => { const S = at('stanza', 6.4, 7.7); expect(S.s.pos).toEqual({ x: 6.4, z: 7.7, rot: 0 }); });
});
