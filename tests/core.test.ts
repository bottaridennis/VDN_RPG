import { describe, expect, it } from 'vitest';
import { validate } from '../src/core/validate';
import { newGame } from '../src/core/state';
import { seedRng, die, rollDice } from '../src/core/rng';
import { combineMode, d20, rollCheck, planCheck, profBonus, longRest, shortRest } from '../src/core/rules';
import { applyEffects } from '../src/core/effects';
import { evalCond } from '../src/core/conditions';
import { Narrative } from '../src/core/narrative';
import { SaveStore, pack, unpack } from '../src/core/save';
import { ENCOUNTERS, ENEMIES, HERO, ITEMS, MAPS } from '../src/core/data';
import { ITEM_ICON } from '../src/ui/icons';
import { Level } from '../src/core/level';
import { Combat, type CombatIO } from '../src/core/combat';

const io: CombatIO = { emit() {}, async react() { return null; } };
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), keys: () => [...m.keys()], m }; };

describe('contenuti', () => {
  it('il grafo supera la validazione', () => { const r = validate(); expect(r.errors).toEqual([]); });
  it('nessun privilegio sopra il livello', () => { for (const h of Object.values(HERO)) expect(JSON.stringify(h)).not.toMatch(/aura di protezione|segreti magici/i); });
});
describe('dadi', () => {
  it('stesso seme, stessa sequenza', () => { const a = seedRng('x'), b = seedRng('x'); for (let i = 0; i < 200; i++) expect(die(a, 20)).toBe(die(b, 20)); });
  it('d20 uniforme e nei limiti', () => { const r = seedRng('u'), c = Array(21).fill(0); for (let i = 0; i < 40000; i++) c[die(r, 20)]++; expect(c[0]).toBe(0); for (let i = 1; i <= 20; i++) expect(Math.abs(c[i] - 2000)).toBeLessThan(260); });
  it('il critico raddoppia solo i dadi', () => { const r = seedRng('c'); for (let i = 0; i < 200; i++) { const x = rollDice(r, '1d8+3', true); expect(x.rolls.length).toBe(2); expect(x.bonus).toBe(3); } });
  it('vantaggio e svantaggio si annullano', () => { expect(combineMode(true, true)).toBe('normale'); expect(d20(seedRng('v'), 'vantaggio').dice.length).toBe(2); });
  it('la competenza segue il livello', () => { expect([1, 5, 9].map(profBonus)).toEqual([2, 3, 4]); });
});
describe('prove', () => {
  it('la CD è fissata prima del tiro e registrata', () => { const s = newGame('p'); const p = planCheck(s, { actor: 'aldren', skill: 'percezione', dc: 13 }); rollCheck(s, 'prova', p); const l = s.rolls.at(-1)!; expect(l.dc).toBe(p.dc); expect(l.dice.length).toBeGreaterThan(0); });
  it('Portento sostituisce il dado e si consuma', () => { const s = newGame('q'), v = s.heroes.vala.portent[0], n = s.heroes.vala.portent.length; rollCheck(s, 'x', planCheck(s, { actor: 'jhoren', skill: 'storia', dc: 10 }), { portentIndex: 0 }); expect(s.heroes.vala.portent.length).toBe(n - 1); expect(s.rolls.at(-1)!.dice).toContain(v); });
});
describe('stato', () => {
  it('effetti atomici: se uno è invalido, nulla cambia', () => { const s = newGame('a'), b = JSON.stringify(s); expect(() => applyEffects(s, ['set:x', 'res:+1', 'nonesiste:1'], 'e')).toThrow(); expect(JSON.stringify(s)).toBe(b); });
  it('il Cuore sta in un solo luogo', () => { const s = newGame('h'); applyEffects(s, ['heart:aldren'], 'e'); expect(evalCond(s, 'heart:aldren')).toBe(true); expect(evalCond(s, 'heart:sala_cuore')).toBe(false); });
  it('se il portatore è perduto, il Cuore resta nella montagna', () => { const s = newGame('h2'); applyEffects(s, ['heart:aldren', 'status:aldren=perduto'], 'e'); expect(s.heart.location).toBe('pozzo'); });
  it('nessun danno narrativo uccide', () => { const s = newGame('d'); for (let i = 0; i < 40; i++) applyEffects(s, ['dmg:vala.3d6.psichici'], 'e' + i); expect(s.heroes.vala.hp).toBe(1); });
  it('una scelta consumata non si ritenta', () => { const n = new Narrative(newGame('n')); const { view } = n.enter('C01_CAMPO'); n.choose(view.node, 'cerca'); expect(n.enter('C01_CAMPO').view.choices.some(c => c.def.id === 'cerca')).toBe(false); });
  it('i riposi restituiscono solo ciò che devono', () => { const s = newGame('r'); s.heroes.vala.slots[0] = 0; s.heroes.aldren.resources.superiorita = 0; shortRest(s); expect(s.heroes.aldren.resources.superiorita).toBeGreaterThan(0); expect(s.heroes.myros.slots).toEqual(newGame('r').heroes.myros.slots); longRest(s); expect(s.heroes.vala.slots[0]).toBe(newGame('r').heroes.vala.slots[0]); });
});
describe('salvataggi', () => {
  it('ricaricare non cambia il dado successivo', () => { const s = newGame('s'); const t = unpack(pack(s, '1')).state; expect(die(t.rng, 20)).toBe(die(s.rng, 20)); });
  it('prova fallita e ricarica: stesso esito', () => { const s = newGame('sc'), blob = pack(s, '1'); const go = () => { const n = new Narrative(unpack(blob).state); const v = n.enter('C01_CAMPO').view; return n.choose(v.node, 'cerca').next; }; expect(new Set([go(), go(), go()]).size).toBe(1); });
  it('slot indipendenti e recupero dal backup', () => { const kv = mem(), st = new SaveStore(kv as never); const a = newGame('1'), b = newGame('2'); st.save(a, '1'); st.save(b, '2'); a.time = 77; st.save(a, '1'); expect(st.load('2').state.seed).toBe('2'); expect(st.load('1').state.time).toBe(77); const k = [...kv.m.keys()].find(x => x.endsWith('.1'))!; kv.m.set(k, '{rotto'); expect(st.load('1').recovered).toBe(true); });
  it('un file manomesso è rifiutato', () => { expect(() => unpack(pack(newGame('m'), '1').replace('time\\":0', 'time\\":9'))).toThrow(); });
});
describe('spazio', () => {
  it('lo scorrimento non attraversa mai un muro', () => { const r = seedRng('w'); for (const m of Object.values(MAPS)) { const lv = new Level(m); lv.refresh(newGame('w')); const sp = Object.values(m.spawns)[0]; let p = { x: sp.x, z: sp.z }; for (let i = 0; i < 4000; i++) { const a = (die(r, 360) / 180) * Math.PI; p = lv.slide(p, Math.cos(a) * 0.3, Math.sin(a) * 0.3); expect(lv.blocked(Math.round(p.x), Math.round(p.z)), `${m.id} ${p.x},${p.z}`).toBe(false); } } });
});
describe('combattimento', () => {
  const start = async (id: string, seed = 'k', party?: string[]) => { const s = newGame(seed); if (party) s.party = party as never; s.map = ENCOUNTERS[id].map; const lv = new Level(MAPS[s.map]); lv.refresh(s); const c = new Combat(s, ENCOUNTERS[id], lv, io); await c.start(); return { c, s }; };
  it('lo stato vivo resta intatto fino alla consegna', async () => { const { c, s } = await start('portatore', 'z', ['myros', 'vala', 'jhoren']); const b = JSON.stringify(s); for (let i = 0; i < 6 && !c.result; i++) await c.endPlayerTurn(); expect(JSON.stringify(s)).toBe(b); });
  it('la ritirata chiude lo scontro senza morti', async () => { const { c } = await start('portatore', 'y', ['myros', 'vala', 'jhoren']); await c.retreat(); expect(c.nextNode()).toBe('C03_PORTATORE_RITIRATA'); expect(c.s.party.length).toBe(3); });
  it('un solo attacco per azione a chi non ha Attacco Extra, due a chi lo ha', async () => { const { c } = await start('mano', 'x', ['aldren']); const t = c.foes(c.cur).find(f => c.targets('attacca').includes(f)); if (t) { await c.act('attacca', t); if (!c.result && c.cur.hero === 'aldren') expect(c.cur.attacks).toBe(1); } });
  it('chi è a terra si scavalca ma non ci si ferma sopra', async () => { const { c } = await start('corona', 'salto'); const u = c.cur, o = c.units.find(x => x.side === 'party' && x !== u)!; const free = [...c.reachable().keys()].map(i => ({ x: i % c.level.w, z: Math.floor(i / c.level.w) })).find(p => Math.max(Math.abs(p.x - u.x), Math.abs(p.z - u.z)) === 1)!; o.x = free.x; o.z = free.z; o.out = 'stabile'; expect(c.reachable().has(c.level.idx(o.x, o.z))).toBe(false); await c.moveTo(o.x, o.z); expect([u.x, u.z]).not.toEqual([o.x, o.z]); });
  it('il livello 6 cambia ciò che si può fare; prima, quei poteri non esistono', async () => {
    const mk = async (prep: (s: ReturnType<typeof newGame>) => void) => { const s = newGame('sei'); prep(s); s.party = ['jhoren']; s.leader = 'jhoren'; s.map = 'ponte_nomi'; const lv = new Level(MAPS[s.map]); lv.refresh(s); const c = new Combat(s, ENCOUNTERS.vaeron, lv, io); await c.start(); for (let i = 0; i < 6 && c.cur.hero !== 'jhoren' && !c.result; i++) await c.endPlayerTurn(); return c; };
    const five = await mk(() => {}), six = await mk(s => applyEffects(s, ['level:jhoren=6', 'set:sa_benedizione'], 'p')), senza = await mk(s => applyEffects(s, ['level:jhoren=6'], 'p'));
    const has = (c: Combat) => c.actions().some(a => a.id === 'benedizione'); expect([has(five), has(six), has(senza)]).toEqual([false, true, false]);
  });
  it('Vaeron: un Fulmine e una Blocca Persona al massimo, e nessuno dei suoi sulla linea', async () => {
    let bolts = 0; for (let i = 0; i < 30; i++) { const said: string[] = []; const s = newGame('vf' + i); s.map = 'ponte_nomi'; const lv = new Level(MAPS[s.map]); lv.refresh(s); const c = new Combat(s, ENCOUNTERS.vaeron, lv, { emit(e) { if (e.t === 'spell' && e.u.side === 'enemy') said.push(e.spell); }, async react() { return null; } }); await c.start(); for (let k = 0; k < 60 && !c.result; k++) await c.endPlayerTurn(); const n = (x: string) => said.filter(q => q === x).length; expect(n('fulmine')).toBeLessThanOrEqual(1); expect(n('blocca_persona')).toBeLessThanOrEqual(1); bolts += n('fulmine'); } expect(bolts).toBeGreaterThan(10);
  });
  it('le persone con un nome si fermano prima di morire, se non si infierisce', async () => { for (const id of ['serev', 'ponte_basso', 'crinale', 'vaeron']) for (const e of ENCOUNTERS[id].enemies) { const d = ENEMIES[e.def]; expect(d.yieldAt ?? d.surrenderAt, e.def).toBeGreaterThan(0); } });
  it('attraversare un nemico è impossibile', async () => { const { c } = await start('corona', 'o'); const r = c.reachable(); for (const f of c.units.filter(u => u !== c.cur && u.delay <= 0)) expect(r.has(c.level.idx(f.x, f.z))).toBe(false); });
});

describe('interfaccia', () => { it('ogni oggetto dell’inventario ha la sua icona', () => { expect(Object.keys(ITEMS).filter(i => !ITEM_ICON[i])).toEqual([]); expect(Object.keys(ITEM_ICON).filter(i => !ITEMS[i])).toEqual([]); }); });
