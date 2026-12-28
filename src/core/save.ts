import type { GameState } from './types';
import { SAVE_VERSION } from './state';
import { MAPS, HERO } from './data';
import { HEROES, HEART_LOCATIONS } from './types';

export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
export interface SaveMeta { slot: string; label: string; place: string; chapter: number; savedAt: string; playSeconds: number; party: string[] }
interface Envelope { app: 'vdn-rpg'; version: number; checksum: string; meta: SaveMeta; state: string }

const PFX = 'vdn-rpg.save.';
export const MANUAL_SLOTS = ['1', '2', '3', '4', '5', '6'];
export const SLOTS = ['auto', ...MANUAL_SLOTS];

function hash(s: string): string {
  let a = 0x811c9dc5, b = 0x1000193;
  for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193); b = Math.imul(b ^ s.charCodeAt(i), 0x85ebca6b); b ^= b >>> 13; }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

type Migration = (s: Record<string, unknown>) => Record<string, unknown>;
/** chiave = versione di partenza. La v0 è il formato dei prototipi, senza `npc`. */
export const MIGRATIONS: Record<number, Migration> = { 0: s => ({ npc: {}, ...s, version: 1 }),
  // v1 si fermava alla fine del capitolo III: gli esiti diventano memoria e la partita riprende sul fiume. Chi era morto resta morto.
  1: s => {
    const e = s.ending as string | undefined; if (!e || e === 'nessun_nome') return { ...s, version: 2 };
    const { ending: _, ...r } = s; const p = MAPS.guado.spawns.arrivo;
    return { ...r, version: 2, flags: { ...(s.flags as object), [`esito_${e}`]: true }, map: 'guado', chapter: 4, pos: { x: p.x, z: p.z, rot: p.rot ?? 0 } };
  },
  // v2 si fermava alla fine del capitolo VI: chi era arrivato all’alba riparte dalle porte di Mythern.
  2: s => {
    const e = s.ending as string | undefined; if (!e || ['nessun_nome', 'registrati'].includes(e)) return { ...s, version: 3 };
    const { ending: _, ...r } = s; const p = MAPS.mythern.spawns.porta;
    return { ...r, version: 3, flags: { ...(s.flags as object), [`esito_${e}`]: true }, quests: { ...(s.quests as object), ferro: 'fuori' }, map: 'mythern', chapter: 7, pos: { x: p.x, z: p.z, rot: p.rot ?? 0 } };
  } };

export function migrate(raw: Record<string, unknown>): GameState {
  let v = Number(raw.version ?? 0);
  if (v > SAVE_VERSION) throw new Error('Salvataggio creato da una versione più recente del gioco.');
  while (v < SAVE_VERSION) { raw = MIGRATIONS[v](raw); v = Number(raw.version); }
  const s = raw as unknown as GameState;
  if (!MAPS[s.map]) throw new Error('Il salvataggio punta a un luogo inesistente.');
  if (!HEART_LOCATIONS.includes(s.heart?.location)) throw new Error('Stato del Cuore non valido.');
  if (!Array.isArray(s.rng) || s.rng.length !== 4 || !s.party?.length || HEROES.some(h => !s.heroes?.[h])) throw new Error('Salvataggio incompleto.');
  return s;
}

export function pack(s: GameState, slot: string, now = new Date()): string {
  const state = JSON.stringify(s);
  const meta: SaveMeta = { slot, label: slot === 'auto' ? 'Salvataggio automatico' : `Salvataggio ${slot}`, place: MAPS[s.map].name, chapter: s.chapter, savedAt: now.toISOString(), playSeconds: Math.round(s.playSeconds), party: s.party.map(h => HERO[h].name) };
  return JSON.stringify({ app: 'vdn-rpg', version: SAVE_VERSION, checksum: hash(state), meta, state } satisfies Envelope);
}
export function unpack(text: string): { state: GameState; meta: SaveMeta } {
  let e: Envelope;
  try { e = JSON.parse(text); } catch { throw new Error('File di salvataggio illeggibile.'); }
  if (e?.app !== 'vdn-rpg' || typeof e.state !== 'string') throw new Error('Questo file non è un salvataggio del gioco.');
  if (hash(e.state) !== e.checksum) throw new Error('Salvataggio danneggiato: il controllo di integrità non corrisponde.');
  return { state: migrate(JSON.parse(e.state)), meta: e.meta };
}

export interface SlotInfo { slot: string; meta?: SaveMeta; error?: string; recovered?: boolean }
export class SaveStore {
  constructor(private kv: KV) {}
  /** Scrive in un'area di prova, la rilegge e solo allora sostituisce; il precedente resta come copia. */
  save(s: GameState, slot: string): void {
    const text = pack(s, slot), k = PFX + slot;
    this.kv.setItem(k + '.tmp', text);
    unpack(this.kv.getItem(k + '.tmp') ?? '');
    const old = this.kv.getItem(k);
    if (old) { try { unpack(old); this.kv.setItem(k + '.bak', old); } catch { /* il precedente era già guasto: si tiene la copia buona */ } }
    this.kv.setItem(k, text);
    this.kv.removeItem(k + '.tmp');
  }
  load(slot: string): { state: GameState; meta: SaveMeta; recovered: boolean } {
    const k = PFX + slot, main = this.kv.getItem(k);
    try { if (!main) throw new Error('Slot vuoto.'); return { ...unpack(main), recovered: false }; }
    catch (err) { const bak = this.kv.getItem(k + '.bak'); if (bak) return { ...unpack(bak), recovered: true }; throw err; }
  }
  list(): SlotInfo[] {
    return SLOTS.map(slot => {
      if (!this.kv.getItem(PFX + slot) && !this.kv.getItem(PFX + slot + '.bak')) return { slot };
      try { const r = this.load(slot); return { slot, meta: r.meta, recovered: r.recovered }; } catch (e) { return { slot, error: (e as Error).message }; }
    });
  }
  latest(): string | undefined { return this.list().filter(x => x.meta).sort((a, b) => b.meta!.savedAt.localeCompare(a.meta!.savedAt))[0]?.slot; }
  delete(slot: string) { for (const x of ['', '.bak', '.tmp']) this.kv.removeItem(PFX + slot + x); }
  export(slot: string): string { const t = this.kv.getItem(PFX + slot); if (!t) throw new Error('Slot vuoto.'); unpack(t); return t; }
  import(slot: string, text: string): SaveMeta { const { state } = unpack(text); this.save(state, slot); return this.load(slot).meta; }
}
