import { describe, expect, it } from 'vitest';
import { play, type BotLog, type Pick } from './bot';
const route = (m: Record<string, string | string[]>): Pick => (_s, n, cs) => { for (const x of ([] as string[]).concat(m[n] ?? [])) if (cs.some(c => c.def.id === x)) return x; return undefined; };
/** Ogni percorso è cercato su più semi: gli esiti dipendono anche dai dadi, e nessuno viene addomesticato. Un copione rigido può incaponirsi su «via»: in quel caso si passa al seme successivo. */
async function until(name: string, ok: (l: BotLog) => boolean, m: Record<string, string | string[]>, tries = 60, order?: string[]) { for (let i = 0; i < tries; i++) { let l; try { l = await play(`${name}-${i}`, route(m), { order, limit: 1200 }); } catch (e) { if (/bloccata|Troppi/.test((e as Error).message)) continue; throw e; } if (ok(l)) return l; } throw new Error(`Percorso non raggiunto: ${name}`); }
/** Esito del capitolo III: resta scritto nello stato e la storia prosegue a valle. */
const find = (esito: string, m: Record<string, string | string[]>, tries = 60, order?: string[]) => until(esito, l => !!l.s.flags[`esito_${esito}`], m, tries, order);
const calm = { C03_CATENA: 'via', C03_PORTATORE_ATTACCO: 'abbassa', C03_PORTATORE: ['via'], C02_DONNA_HUB: 'addio' };
describe('partite intere, camminando sulla mappa', () => {
  it('percorso vicino al romanzo: la catena regge', async () => { const l = await find('catena_regge', { ...calm, C01_CUORE: ['ascolta', 'prendi'], C03_OFFERTA: ['risata', 'via'] }, 60, ['eco_laendor/lenzuolo']); expect(l.s.memories.aldren_risata.state).toBe('sacrificato'); });
  it('spezzare la catena: niente custode, fuga, forse chi resta indietro', async () => { const l = await find('vincolo_spezzato', { ...calm, C03_CATENA: 'spezza', C03_OFFERTA: ['catena'] }); expect(l.combats.fuga).toBe('vittoria'); expect(l.s.flags.catena_rotta).toBe(true); });
  it('abbandonare Aldren: non torna più, nemmeno tre capitoli dopo', async () => { const l = await find('senza_aldren', { C02_DONNA_HUB: 'resta', C03_RICHIAMO: 'abbandona', C03_PORTATORE_ATTACCO: 'abbassa' }); expect(l.s.party).not.toContain('aldren'); expect(l.s.heroes.aldren.status).toBe('perduto'); });
  it('cercare un’altra via', async () => { const l = await find('ritorno_senza_patto', { ...calm, C03_OFFERTA: 'cerca' }); expect(l.s.time).toBeGreaterThan(180); });
  it('offrire il nome: patto debole', async () => { await find('patto_debole', { ...calm, C03_OFFERTA: 'nome' }); });
  it('dividere il debito in quattro', async () => { const l = await find('patto_a_piu_voci', { ...calm, C01_NICCHIA: 'studia', C02_PRECETTORE: 'chiedi', C02_LIBRO: 'meta', C03_INCISIONE: ['corda', 'mani'], C03_OMBRA: 'studia', C03_ELMO_SPECCHIO: ['nome', 'illusione'], C03_OFFERTA: ['insieme', 'via'], C03_COLLETTIVO: 'formula', C03_ATTESA: 'aldren', C03_MUTO: 'compagni' }, 90, ['discesa/nicchia', 'eco_precettori/precettore', 'ponte/incisione', 'ponte/ombra', 'ponte/elmo']); expect(l.visited.has('C03_COLLETTIVO')).toBe(true); });
  it('il Cuore lasciato nella sala attira la Corona', async () => { let seen = 0; for (let i = 0; i < 25; i++) { const l = await play('corona' + i, route({ ...calm, C01_CUORE: 'lascia', C03_VOCI: ['vai', 'ignora'] }), { order: ['galleria/cunicolo'] }); if (l.visited.has('C03_AGENTI') || l.s.heart.location === 'corona') seen++; } expect(seen).toBeGreaterThan(5); });
});

