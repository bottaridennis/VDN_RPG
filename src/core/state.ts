import { die, seedRng } from './rng';
import { HEROES, type GameState, type HeroId, type HeroState } from './types';
import { HERO } from './data';

export const SAVE_VERSION = 3;
export const START_NODE = 'C01_ALBA';

export function newGame(seed: string): GameState {
  const rng = seedRng(seed);
  const heroes = {} as Record<HeroId, HeroState>;
  for (const id of HEROES) {
    const d = HERO[id];
    heroes[id] = {
      id, level: d.level, hp: d.hp, maxHp: d.hp, tempHp: 0, slots: [...d.slots], hitDice: d.level, status: 'presente', effects: [],
      resources: Object.fromEntries(Object.entries(d.resources).map(([k, v]) => [k, v.max])),
      portent: id === 'vala' ? [die(rng, 20), die(rng, 20)] : [],
    };
  }
  return {
    version: SAVE_VERSION, seed, rng, playSeconds: 0, time: 0, chapter: 1,
    map: 'crinale', pos: { x: 5, z: 32, rot: 2.3 }, leader: 'aldren', party: [...HEROES], heroes,
    relations: { 'aldren.myros': 1, 'aldren.vala': 1, 'aldren.jhoren': 1, 'myros.vala': 0, 'jhoren.vala': 2, 'jhoren.myros': 0 },
    flags: {}, clues: [], items: { corda: 1, torce: 1, gabbia_vuota: 1, diario: 1 }, witnesses: {}, memories: {},
    heart: { location: 'sala_cuore', note: 'inizio' },
    factions: { ordine: { rep: 0, susp: 0 }, accademia: { rep: 0, susp: 0 }, reggente: { rep: 0, susp: 0 }, principe: { rep: 0, susp: 0 }, corona: { rep: 0, susp: 0 }, civili: { rep: 0, susp: 0 } },
    resonance: 0, quests: {}, npc: {}, consumed: {}, rolls: [], history: [], rollCounter: 0,
  };
}
