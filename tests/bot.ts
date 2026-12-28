import { Session } from '../src/game/session';
import { newGame } from '../src/core/state';
import { seedRng, nextU32, type RngState } from '../src/core/rng';
import { cheb } from '../src/core/level';
import type { Combat, CombatIO, Unit } from '../src/core/combat';
import type { Signals } from '../src/core/effects';
import type { ChoiceView } from '../src/core/narrative';
import type { EntityDef, GameState } from '../src/core/types';

export type Pick = (s: Session, node: string, cs: ChoiceView[]) => string | undefined;
export interface BotLog { ending?: string; steps: number; visited: Set<string>; combats: Record<string, string>; s: GameState; trail: string[] }

export function checkInvariants(c: Combat) {
  for (const u of c.units) {
    if (u.delay > 0) continue;
    if (u.out === '' && c.level.blocked(u.x, u.z)) throw new Error(`${u.name} dentro un ostacolo (${u.x},${u.z}) in ${c.enc.id}`);
    if (u.hp < 0 || u.hp > u.maxHp) throw new Error(`PF fuori scala: ${u.name} ${u.hp}`);
    for (const v of c.units) if (u !== v && v.delay <= 0 && u.out === '' && v.out === '' && u.x === v.x && u.z === v.z) throw new Error(`Sovrapposizione: ${u.name} / ${v.name}`);
    if (u.move < 0) throw new Error(`Movimento negativo: ${u.name}`);
  }
  for (const h of Object.values(c.s.heroes)) { if (h.slots.some(n => n < 0)) throw new Error('Slot negativi'); if (Object.values(h.resources).some(n => n < 0)) throw new Error('Risorse negative'); }
}
export async function botCombat(c: Combat, rnd: () => number, style: 'normale' | 'speciale' | 'passivo' = 'normale') {
  await c.start();
  for (let i = 0; i < 1500 && !c.result; i++) {
    checkInvariants(c);
    const u: Unit = c.cur; const acts = c.actions().filter(a => a.enabled);
    if (style === 'passivo') { await c.endPlayerTurn(); continue; }
    const sp = acts.find(a => a.id.startsWith('speciale_')); if (style === 'speciale' && sp) { await c.act(sp.id); continue; }
    if (style === 'speciale' && u.move > 0) {
      const to = (c.enc.special ?? []).find(x => x.at && (c.special[x.id] ?? 0) < x.need && (!x.actor || x.actor === u.hero))?.at;
      if (to && cheb(u, to) > 1) { let best: [number, number, number] | undefined; for (const i2 of c.reachable().keys()) { const x = i2 % c.level.w, z = Math.floor(i2 / c.level.w); if (c.occ(x, z)) continue; const d = cheb({ x, z }, to) + (c.level.path({ x, z }, to)?.length ?? 99) / 100; if (!best || d < best[0]) best = [d, x, z]; } if (best && (best[1] !== u.x || best[2] !== u.z)) { const b = [u.x, u.z]; await c.moveTo(best[1], best[2]); if (c.cur !== u || c.result || b[0] !== u.x || b[1] !== u.z) continue; } }
    }
    if (acts.some(a => a.id === 'alzati')) { await c.act('alzati'); continue; }
    const g = c.enc.goal;
    if (g.type === 'fuga') {
      if (u.conds.afferrato && u.action) { await c.act('divincola'); continue; }
      const goal = { x: g.cells.x + 1, z: g.cells.z + Math.floor(g.cells.h / 2) }; const r = c.reachable(); let best: [number, number, number] | undefined;
      for (const i2 of r.keys()) { const x = i2 % c.level.w, z = Math.floor(i2 / c.level.w); if (c.occ(x, z)) continue; const p = c.level.path({ x, z }, goal); const d = p ? p.length : 999; if (!best || d < best[0]) best = [d, x, z]; }
      if (best && (best[1] !== u.x || best[2] !== u.z) && u.move > 0) { const b = [u.x, u.z]; await c.moveTo(best[1], best[2]); if (c.cur !== u || c.result || b[0] !== u.x || b[1] !== u.z) continue; }
      if (acts.some(a => a.id === 'scatta')) { await c.act('scatta'); if (u.move > 0) continue; }
      await c.endPlayerTurn(); continue;
    }
    const opts = acts.filter(a => !a.id.startsWith('portento') && !['scatta', 'aiuta', 'schiva', 'disimpegno', 'non_letale', 'minaccioso', 'alzati', 'passo_velato', 'oscurita'].includes(a.id) && !a.id.startsWith('speciale'));
    const usable = opts.map(a => ({ a, t: c.targets(a.id) })).filter(o => o.a.target === 'nessuno' || o.t.length);
    const off = usable.filter(o => ['attacca', 'lancia', 'beffa', 'sussurri', 'blocca_persona', 'comando'].includes(o.a.id));
    const sel = off.length && rnd() < 0.75 ? off[Math.floor(rnd() * off.length)] : usable[Math.floor(rnd() * usable.length)];
    if (sel) { await c.act(sel.a.id, sel.t[Math.floor(rnd() * sel.t.length)]); continue; }
    const foe = c.foes(u).sort((a, b) => cheb(a, u) - cheb(b, u))[0];
    if (foe && u.move > 0) { const r = c.reachable(); let best: [number, number, number] | undefined; for (const i2 of r.keys()) { const x = i2 % c.level.w, z = Math.floor(i2 / c.level.w), d = cheb({ x, z }, foe); if (!best || d < best[0]) best = [d, x, z]; } if (best && best[0] < cheb(u, foe)) { await c.moveTo(best[1], best[2]); if (c.cur === u && !c.result && u.action) continue; if (c.cur !== u) continue; } }
    await c.endPlayerTurn();
  }
  if (!c.result) throw new Error(`Scontro senza fine: ${c.enc.id} ` + c.round + ' ' + c.units.map(u => `${u.name}:${u.hp}@${u.x},${u.z}${u.out}${JSON.stringify(u.conds)}`).join(' '));
}

/** Gioca una partita intera, camminando davvero sulla mappa. */
export async function play(seed: string, pick?: Pick, opts: { style?: 'normale' | 'speciale' | 'passivo'; order?: string[]; curious?: number; limit?: number; /** si ferma appena vero */ stop?: (s: GameState) => boolean; /** comincia da un punto preciso, con uno stato preparato */ from?: { map: string; spawn: string; node: string; setup?: (s: GameState) => void } } = {}): Promise<BotLog> {
  const r: RngState = seedRng('bot' + seed), rnd = () => nextU32(r) / 2 ** 32;
  const ses = new Session(newGame(seed)); const log: BotLog = { steps: 0, visited: new Set(), combats: {}, s: ses.s, trail: [] };
  const io: CombatIO = { emit() {}, async react(_u, _t, _x, o) { return rnd() < 0.6 ? o[Math.floor(rnd() * o.length)].id : null; } };
  const handle = async (sig: Signals, next?: string): Promise<void> => {
    if (sig.ending) { log.ending = sig.ending; return; }
    if (sig.goto) { const intro = ses.enterMap(sig.goto.map, sig.goto.spawn); log.trail.push('@' + sig.goto.map); if (intro && !next) next = intro; }
    if (sig.combat) { const c = ses.startCombat(sig.combat, io); await botCombat(c, rnd, opts.style); log.combats[sig.combat] = c.result!; log.trail.push(`#${sig.combat}:${c.result}`); return talk(ses.commitCombat(c)); }
    if (next) return talk(next);
    ses.close();
  };
  const talk = async (id: string): Promise<void> => {
    if (++log.steps > (opts.limit ?? 9000)) throw new Error('Troppi passi: ' + log.trail.slice(-20).join(' '));
    const sig = ses.open(id); const v = ses.node!; log.visited.add(v.node.id); log.trail.push(v.node.id);
    if (sig.ending || sig.goto || sig.combat) return handle(sig, v.node.next);
    if (!v.choices.length) return v.node.next ? talk(v.node.next) : ses.close();
    const en = v.choices.filter(c => c.enabled);
    if (!en.length) throw new Error(`Vicolo cieco nel nodo ${v.node.id}`);
    const want = pick?.(ses, v.node.id, en), ch = en.find(c => c.def.id === want) ?? en[Math.floor(rnd() * en.length)];
    const p = ch.def.check && ses.s.party.includes('vala') && ses.s.heroes.vala.portent.length && rnd() < 0.2 ? { portentIndex: 0 } : {};
    const res = ses.choose(ch.def.id, p); log.trail.push('·' + ch.def.id);
    return handle(res.signals, res.next);
  };
  if (opts.from) { opts.from.setup?.(ses.s); ses.enterMap(opts.from.map, opts.from.spawn); await talk(opts.from.node); } else await talk('C01_ALBA');
  const count: Record<string, number> = {}; let lastTrig: EntityDef | undefined;
  while (!log.ending && !opts.stop?.(ses.s)) {
    if (++log.steps > (opts.limit ?? 9000)) throw new Error('Partita bloccata in ' + ses.s.map + ': ' + log.trail.slice(-24).join(' '));
    const here = ses.s.pos, es = ses.entities().filter(e => e.node);
    const score = (e: EntityDef) => { const k = `${ses.s.map}/${e.id}`, i = opts.order?.indexOf(k) ?? -1; if (i >= 0 && !count[k]) return -100 + i; return (count[k] ?? 0) * 3 + (e.kind === 'uscita' ? (opts.curious ?? 0.5) * 4 : 0) + rnd(); };
    es.sort((a, b) => score(a) - score(b));
    let done = false;
    for (const e of es) {
      const r2 = e.r ?? 1.9; let path = null;
      const cells: [number, number][] = []; for (let z = Math.floor(e.z - r2); z <= e.z + r2; z++) for (let x = Math.floor(e.x - r2); x <= e.x + r2; x++) if (Math.hypot(x - e.x, z - e.z) <= r2 && !ses.level.blocked(x, z)) cells.push([x, z]);
      for (const [x, z] of cells) { path = ses.level.path(here, { x, z }); if (path) break; }
      if (!path) continue;
      const k = `${ses.s.map}/${e.id}`; count[k] = (count[k] ?? 0) + 1;
      let hit: EntityDef | undefined;
      for (const p of path) { ses.s.pos = { ...p, rot: 0 }; hit = ses.trigger(p.x, p.z); if (hit && (hit !== lastTrig || hit === e)) break; hit = undefined; }
      const go = hit ?? e; lastTrig = hit; done = true;
      if (go.once) ses.s.consumed[`ent:${ses.s.map}/${go.id}`] = true;
      await talk(go.node!);
      break;
    }
    if (!done) throw new Error(`Nessuna meta raggiungibile in ${ses.s.map} (${JSON.stringify(here)}): ${log.trail.slice(-12).join(' ')}`);
  }
  return log;
}
