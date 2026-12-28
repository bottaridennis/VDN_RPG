import { describe, expect, it } from 'vitest';
import { play, type BotLog, type Pick } from './bot';
import { newGame } from '../src/core/state';
import { applyEffects } from '../src/core/effects';
import { all, evalCond } from '../src/core/conditions';
import { defOf } from '../src/core/rules';
import { epilogues } from '../src/core/epilogues';
import { Session } from '../src/game/session';
import { NODES } from '../src/core/data';
import { HEROES, type GameState, type HeroId } from '../src/core/types';
const route = (m: Record<string, string | string[]>): Pick => (_s, n, cs) => { for (const x of ([] as string[]).concat(m[n] ?? [])) if (cs.some(c => c.def.id === x)) return x; return undefined; };
/** Lo stato con cui si può uscire davvero dal capitolo VI. */
const aMythern = (s: GameState) => { s.chapter = 7; s.time = 20000; applyEffects(s, ['heart:noi', 'quest:ferro=fuori', 'set:esito_carte_salve', 'wit:nomi_borgo', 'wit:rilevatrice', 'clue:doppio_vincolo'], 'prova'); };
type O = { setup?: (s: GameState) => void; order?: string[]; tries?: number; map?: [string, string, string] };
async function da(name: string, ok: (l: BotLog) => boolean, m: Record<string, string | string[]>, o: O = {}) {
  const [map, spawn, node] = o.map ?? ['mythern', 'porta', 'C07_ARRIVO'];
  for (let i = 0; i < (o.tries ?? 60); i++) { let l; try { l = await play(`${name}-${i}`, route(m), { order: o.order, limit: 1500, from: { map, spawn, node, setup: s => { aMythern(s); o.setup?.(s); } } }); } catch (e) { if (/bloccata|Troppi/.test((e as Error).message)) continue; throw e; } if (ok(l)) return l; }
  throw new Error(`Percorso non raggiunto: ${name}`);
}
const fini = (s: GameState) => ['fine_testimone', 'fine_molti', 'fine_corone', 'fine_cielo'].filter(f => s.flags[f]);
const rito = { C11_CAVITA: ['leggere', 'tenere', 'raccontare', 'deporre'], C11_VAERON: ['tavolette', 'eraine', 'confessa', 'convinci', 'fermalo'], C11_POZZO: ['cala', 'via'] };
const voci = { C08_FORNAIA: 'scarpe', C08_BARCAIOLI: 'due', C09_VECCHIO: 'acqua', C09_SENTI: 'scrivi', C09_NOTTE: 'scrivi', C10_DONNA: 'scrivi', C11_PERGAMENE: 'ascolta', C10_ONDA: 'pagine', C08_COPIE: 'molte', C08_FORMULA: ['piega', 'insieme', 'studente'] };
const giro = ['sala_ardesia/lastra7', 'biblioteca/volume', 'vasche/tavolo8', 'vasche/fornaia', 'vasche/barcaiolo', 'vasche/copie8', 'pianura/vecchio', 'pianura/senti', 'mulino_vecchio/dera9', 'valli_rovesciate/smarrita', 'sala_voci/voci', 'ponte_nomi/vaeron11'];
describe('capitoli VII–XII ed epilogo', () => {
  it('A · qualcuno resta, chiunque sia, e fuori lo si racconta', async () => {
    for (const h of ['vala', 'aldren'] as HeroId[]) { const l = await da('resta-' + h, x => x.ending === 'testimone' && x.s.heroes[h].status === 'custode', { ...rito, C11_PORTA: h }); expect(l.s.party).not.toContain(h); expect(fini(l.s)).toEqual(['fine_testimone']); expect(l.visited.has('C12_UDIENZA') && l.visited.has('C13_DIARIO')).toBe(true); expect(epilogues(l.s).filter(e => e.g === h).map(e => e.id)).toEqual([h[0] + '_cust']); }
  });
  it('A · Jhoren resta soltanto se qualcosa nella storia gliene ha dato ragione', async () => {
    const no = new Session(newGame('no')); aMythern(no.s); applyEffects(no.s, ['set:rito_porta', 'set:vaeron11_risolto'], 'p'); no.enterMap('ponte_nomi', 'inizio'); no.open('C11_PORTA'); expect(no.node!.choices.some(c => c.def.id === 'jhoren')).toBe(false);
    const l = await da('resta-jhoren', x => x.ending === 'testimone' && !!x.s.flags.resta_jhoren, { ...rito, ...voci, C11_PORTA: 'jhoren' }, { order: giro }); expect(l.s.heroes.jhoren.status).toBe('custode');
  });
  it('A · dividere il peso fra molti: servono voci, copie e formula, e non resta nessuno', async () => { const l = await da('molti', x => x.ending === 'molti_nomi', { ...rito, ...voci, C11_PORTA: ['tutti', 'nessuno'] }, { order: giro, tries: 120 }); expect(Object.values(l.s.witnesses).filter(w => !w.lost).length).toBeGreaterThanOrEqual(5); expect(HEROES.some(h => l.s.heroes[h].status === 'custode')).toBe(false); expect(evalCond(l.s, 'clue:formula')).toBe(true); }, 60000);
  it('A · resta Myros soltanto se si è raccontato per intero; resta Vaeron soltanto se è dalla vostra parte', async () => {
    const m = await da('resta-myros', x => !!x.s.flags.resta_myros, { ...rito, C11_PORTA: 'myros' }, { tries: 100, setup: s => applyEffects(s, ['set:myros_intero'], 'p') }); expect(m.s.heroes.myros.status).toBe('custode'); expect(m.ending).toBe('testimone');
    const v = await da('resta-vaeron', x => !!x.s.flags.resta_vaeron, { ...rito, C11_PORTA: 'vaeron' }, { tries: 160 }); expect(v.s.flags.vaeron_alleato).toBe(true); expect(v.s.party.length).toBeGreaterThan(0); expect(v.ending).toBe('testimone');
  }, 60000);
  it('A · da soli si può restare: fuori parlano soltanto le copie', async () => { const l = await da('solo', x => !!x.s.flags.resta_solo, { ...rito, C11_PORTA: 'solo' }, { tries: 160, setup: s => applyEffects(s, ['status:aldren=perduto', 'status:myros=morto', 'status:vala=morto'], 'p') }); expect(l.ending).toBe('testimone'); expect(epilogues(l.s).length).toBeGreaterThan(0); }, 60000);
  it('i rami rari si aprono davvero: il permesso di Serev, la prova dei molti fallita', async () => { await da('permesso', x => x.visited.has('C09_PONTE_PERMESSO'), { C09_PONTE: 'permesso', C09_BIVIO: 'ponte' }, { setup: s => applyEffects(s, ['item+:permesso_serev'], 'p') }); const l = await da('molti-no', x => x.visited.has('C11_MOLTI_NO') && !!x.ending, { ...rito, ...voci, C11_PORTA: ['tutti', 'nessuno'] }, { order: giro, tries: 160 }); expect(l.ending).not.toBe('molti_nomi'); }, 60000);
  it('B · il Cuore è arrivato prima di voi: Vaeron lo ha con sé sul Ponte', async () => { const l = await da('vaeron-primo', x => !!x.ending && x.visited.has('C11_PORTA'), { ...rito, C11_PORTA: ['vala', 'aldren', 'nessuno'] }, { setup: s => applyEffects(s, ['heart:vaeron', 'set:cuore_ceduto'], 'p') }); expect(l.visited.has('C11_CUORE')).toBe(false); expect(l.s.heart.location).not.toBe('vaeron'); });
  it('B · dare a Vaeron ciò che chiede chiude la storia in un altro modo', async () => { const l = await da('corone', x => x.ending === 'due_corone', { ...rito, C11_VAERON: 'patto' }); expect(l.combats.vaeron).toBeUndefined(); expect(l.visited.has('C11_PORTA')).toBe(false); expect(epilogues(l.s).find(e => e.g === 'vaeron')?.id).toBe('va_pot'); });
  it('C · catena spezzata, civili lasciati, nessuna voce: la storia continua lo stesso', async () => { const l = await da('rovina', x => !!x.s.flags.civili_abbandonati && x.ending === 'cielo_aperto', { C09_BIVIO: 'campi', C11_CAVITA: ['improvvisa', 'tacere', 'spezza'], C11_VAERON: ['fermalo'], C08_FORNAIA: 'via', C08_BARCAIOLI: 'via', C08_COPIE: 'via' }, { setup: s => { s.witnesses = {}; applyEffects(s, ['set:catena_rotta', 'quest:patto=rotto'], 'p'); } }); expect(fini(l.s)).toEqual(['fine_cielo']); expect(epilogues(l.s).find(e => e.g === 'dera')?.id).toMatch(/d_(abb|persi)/); });
  it('D · chi ha parlato con Ruel e con Vaeron non se li ritrova contro', async () => {
    const l = await da('parole', x => !!x.s.flags.ruel_parla && !!x.s.flags.vaeron_alleato && !!x.ending, { ...rito, C09_BIVIO: 'ponte', C11_PORTA: ['vaeron', 'vala', 'nessuno'] }, { tries: 160 }); expect(l.combats.ponte_basso).toBeUndefined(); expect(l.combats.vaeron).toBeUndefined(); for (const f of ['ucciso_ruel', 'ucciso_vaeron', 'ruel_battuto', 'vaeron_vinto']) expect(l.s.flags[f]).toBeFalsy();
  }, 60000);
  it('E · chi è morto non parla, non sceglie, non torna, in nessun nodo di nessun capitolo', () => {
    let aperti = 0; for (const via of HEROES) { const s = newGame('assente'); aMythern(s); applyEffects(s, [`status:${via}=morto`], 'p'); const ses = new Session(s);
      for (const n of Object.values(NODES)) { const c = Number(n.id.slice(1, 3)); if (c < 7) continue; const t = new Session(structuredClone(ses.s)); try { t.open(n.id); } catch { continue; } const v = t.node; if (!v) continue; aperti++; for (const x of v.lines) expect(x.who, n.id).not.toBe(via); for (const ch of v.choices) if (ch.enabled) expect(ch.def.actor, n.id).not.toBe(via); expect(t.s.heroes[via].status, n.id).toBe('morto'); expect(t.s.party).not.toContain(via); } } expect(aperti).toBeGreaterThan(1000);
  });
  it('E · con una sola persona si arriva in fondo', async () => { const l = await da('uno', x => !!x.ending && x.visited.has('C11_PONTE'), { ...rito, C11_PORTA: ['solo', 'nessuno'] }, { setup: s => applyEffects(s, ['status:aldren=perduto', 'status:myros=morto', 'status:jhoren=morto'], 'p') }); expect(['testimone', 'cielo_aperto', 'due_corone', 'molti_nomi', 'nessun_nome']).toContain(l.ending); });
  it('livello 6: soltanto dopo l’addestramento, e soltanto per chi si è addestrato', async () => {
    const s = newGame('liv'); expect(HEROES.map(h => defOf(s, h).level)).toEqual([5, 5, 5, 5]); applyEffects(s, ['level:vala=6'], 'p'); expect(HEROES.map(h => defOf(s, h).level)).toEqual([5, 5, 6, 5]);
    for (let i = 0; i < 12; i++) { const l = await play('liv' + i, undefined, { from: { map: 'mythern', spawn: 'porta', node: 'C07_ARRIVO', setup: aMythern }, stop: x => x.chapter >= 9 }); const six = HEROES.filter(h => l.s.heroes[h].level >= 6); if (!l.trail.some(t => t === 'C08_CORTILE')) expect(six).toEqual([]); if (!l.s.flags.settimane) expect(six).toEqual([]); }
  });
  it('un solo finale, un solo destino per ciascuno, mai due versioni', async () => {
    for (let i = 0; i < 40; i++) { const l = await play('destini' + i, undefined, { from: { map: 'mythern', spawn: 'porta', node: 'C07_ARRIVO', setup: aMythern } }); if (['nessun_nome', 'registrati'].includes(l.ending!)) continue; const ep = epilogues(l.s); if (l.ending === 'testimone') expect(HEROES.filter(h => l.s.heroes[h].status === 'custode').length + Number(!!l.s.flags.resta_vaeron), JSON.stringify(l.s.flags)).toBe(1); else expect(HEROES.some(h => l.s.heroes[h].status === 'custode')).toBe(false); if (!l.s.flags.resta_solo) { expect(fini(l.s), l.trail.slice(-60).join(' ')).toHaveLength(1); expect(ep.some(e => e.g === 'vaeron'), JSON.stringify(l.s.flags)).toBe(true); for (const h of HEROES) expect(ep.filter(e => e.g === h), h).toHaveLength(1); } expect(new Set(ep.map(e => e.g)).size).toBe(ep.length); for (const e of ep) expect(all(l.s, e.if)).toBe(true); }
  }, 60000);
  it('stesso seme, stesse scelte, stessa storia: i dadi non cambiano ricaricando', async () => { const f = { map: 'mythern', spawn: 'porta', node: 'C07_ARRIVO', setup: aMythern }; const a = await play('uguale', undefined, { from: f }), b = await play('uguale', undefined, { from: f }); expect(b.trail).toEqual(a.trail); expect(b.s.rolls).toEqual(a.s.rolls); });
});
