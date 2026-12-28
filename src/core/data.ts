import { HEROES } from './types';
import type { Cond, EncounterDef, LineDef, EnemyDef, HeroDef, HeroId, MapDef, NodeDef } from './types';
import { expandMap } from './mapgen';
import heroes from '../../data/heroes.json';
import codex from '../../data/codex.json';
import enemies from '../../data/enemies.json';

const g = <T>(m: Record<string, unknown>) => Object.values(m) as T[];
/** Nei JSON una battuta è "chi| testo", solo "testo" (narratore) oppure ["cond;cond", "chi| testo"]. */
type RawLine = string | [string | Cond[], string];
type RawNode = Omit<NodeDef, 'lines'> & { lines: RawLine[] };
const line = (r: RawLine): LineDef => {
  const [cond, t] = Array.isArray(r) ? r : [undefined, r];
  const m = /^(\w+)\|\s*([\s\S]*)$/.exec(t);
  return { who: m?.[1], text: m ? m[2] : t, if: typeof cond === 'string' ? cond.split(';') : cond };
};
/** Dal capitolo IV chiunque può mancare: chi non c'è non parla e non compare fra chi può tentare una prova. */
const absent = (n: NodeDef): NodeDef => ({ ...n, lines: n.lines.map(l => (HEROES.includes(l.who as HeroId) ? { ...l, if: [...(l.if ?? []), `present:${l.who}`] } : l)) });
/** Una porta resta una porta: una scelta che porta soltanto altrove, senza prova, non si consuma. */
const doors = (n: NodeDef): NodeDef => (n.choices ? { ...n, choices: n.choices.map(c => (!c.check && c.effects?.length && c.effects.every(e => /^(goto|time):/.test(e)) ? { ...c, repeat: true } : c)) } : n);
const dialogueFiles = g<{ id: string; chapter: number; nodes: RawNode[] }>(import.meta.glob('../../data/dialogues/*.json', { eager: true, import: 'default' }))
  .map(f => ({ ...f, nodes: f.nodes.map(n => ({ ...n, lines: n.lines.map(line) }) as NodeDef).map(n => (f.chapter < 4 ? n : absent(n))).map(doors) }));
const mapFiles = g<MapDef>(import.meta.glob('../../data/maps/*.json', { eager: true, import: 'default' }));
const encounterFiles = g<EncounterDef>(import.meta.glob('../../data/encounters/*.json', { eager: true, import: 'default' }));

export const HERO = Object.fromEntries((heroes as unknown as HeroDef[]).map(h => [h.id, h])) as Record<HeroId, HeroDef>;
export const ENEMIES = Object.fromEntries((enemies as unknown as EnemyDef[]).map(h => [h.id, h])) as Record<string, EnemyDef>;
export const DIALOGUES = dialogueFiles;
export const NODES: Record<string, NodeDef> = {};
export const NODE_CHAPTER: Record<string, number> = {};
export const DUPLICATE_NODES: string[] = [];
for (const f of dialogueFiles) for (const n of f.nodes) { if (NODES[n.id]) DUPLICATE_NODES.push(n.id); NODES[n.id] = n; NODE_CHAPTER[n.id] = f.chapter; }
export const MAPS: Record<string, MapDef> = Object.fromEntries(mapFiles.map(m => [m.id, expandMap(m)]));
export const ENCOUNTERS: Record<string, EncounterDef> = Object.fromEntries(encounterFiles.map(e => [e.id, e]));

export interface ClueDef { title: string; kind: 'fatto' | 'ipotesi' | 'contraddizione'; text: string }
export interface ItemDef { name: string; text: string }
export interface WitnessDef { title: string; voice: string; kind: 'fatto' | 'voce' | 'ipotesi'; text: string; keeper: string }
export interface MemoryDef { owner: HeroId; title: string; text: string; lost: string; cost: string }
export interface QuestDef { title: string; stages: Record<string, string> }
export interface SpeakerDef { name: string; portrait?: string; color?: string }
export interface EndingDef { title: string; subtitle: string; text: string[]; art: string; failure?: boolean }
const c = codex as unknown as { clues: Record<string, ClueDef>; items: Record<string, ItemDef>; witnesses: Record<string, WitnessDef>; memories: Record<string, MemoryDef>; quests: Record<string, QuestDef>; speakers: Record<string, SpeakerDef>; endings: Record<string, EndingDef>; epilogues: { id: string; g: string; if: string[]; who: string; text: string }[] };
export const CLUES = c.clues, ITEMS = c.items, WITNESSES = c.witnesses, MEMORIES = c.memories, QUESTS = c.quests, SPEAKERS = c.speakers, ENDINGS = c.endings, EPILOGUES = c.epilogues;
