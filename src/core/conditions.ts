import { HEART_CARRIED, HEROES, type Cond, type GameState, type HeroId } from './types';

/** Linguaggio di condizioni dichiarativo. Ogni prefisso è controllato dal validatore. */
export const COND_PREFIX = ['flag', 'clue', 'item', 'present', 'leader', 'status', 'heart', 'mem', 'wit', 'rel', 'fac', 'susp', 'res', 'time', 'slot', 'use', 'npc', 'quest', 'done', 'hp', 'solo', 'party', 'const', 'level', 'voci', 'copie'] as const;

function cmp(a: number, expr: string): boolean {
  const m = /^(>=|<=|=|>|<)(-?\d+)$/.exec(expr);
  if (!m) throw new Error(`Confronto non valido: ${expr}`);
  const b = +m[2];
  return m[1] === '>=' ? a >= b : m[1] === '<=' ? a <= b : m[1] === '>' ? a > b : m[1] === '<' ? a < b : a === b;
}
export const relKey = (a: string, b: string) => [a, b].sort().join('.');

export function evalCond(s: GameState, c: Cond): boolean {
  if (typeof c !== 'string') {
    if ('any' in c) return c.any.some(x => evalCond(s, x));
    if ('all' in c) return c.all.every(x => evalCond(s, x));
    return !evalCond(s, c.not);
  }
  if (c.startsWith('!')) return !evalCond(s, c.slice(1));
  const i = c.indexOf(':');
  const k = c.slice(0, i), v = c.slice(i + 1);
  switch (k) {
    case 'flag': { const m = /^(\w+)((?:>=|<=|=|>|<)-?\d+)$/.exec(v); return m ? cmp(Number(s.flags[m[1]] ?? 0), m[2]) : !!s.flags[v]; }
    case 'clue': return s.clues.includes(v);
    case 'item': return (s.items[v] ?? 0) > 0;
    case 'present': return s.party.includes(v as HeroId) && s.heroes[v as HeroId].hp > 0;
    case 'leader': return s.leader === v;
    case 'solo': return s.party.length === 1 && s.party[0] === v;
    case 'status': { const [h, st] = v.split('='); return s.heroes[h as HeroId].status === st; }
    case 'heart': return v === 'portato' ? HEART_CARRIED.includes(s.heart.location) : s.heart.location === v;
    case 'mem': { const [id, st] = v.split('='); return (s.memories[id]?.state ?? 'vivo') === st; }
    case 'wit': return !!s.witnesses[v] && !s.witnesses[v].lost;
    case 'rel': { const m = /^(\w+)\.(\w+)(.+)$/.exec(v)!; return cmp(s.relations[relKey(m[1], m[2])] ?? 0, m[3]); }
    case 'fac': { const m = /^(\w+?)([<>=].+)$/.exec(v)!; return cmp(s.factions[m[1] as 'ordine'].rep, m[2]); }
    case 'susp': { const m = /^(\w+?)([<>=].+)$/.exec(v)!; return cmp(s.factions[m[1] as 'ordine'].susp, m[2]); }
    case 'res': return cmp(s.resonance, v);
    case 'time': return cmp(s.time, v);
    case 'slot': { const [h, l] = v.split('.'); return s.party.includes(h as HeroId) && s.heroes[h as HeroId].slots.some((n, j) => j + 1 >= +l && n > 0); }
    case 'use': { const m = /^(\w+)\.(\w+?)(>=\d+)?$/.exec(v)!; return s.party.includes(m[1] as HeroId) && cmp(s.heroes[m[1] as HeroId].resources[m[2]] ?? 0, m[3] ?? '>0'); }
    case 'party': return cmp(s.party.length, v);
    case 'hp': { const m = /^(\w+)([<>=].+)$/.exec(v)!; return cmp(s.heroes[m[1] as HeroId].hp, m[2]); }
    case 'npc': { const [id, st] = v.split('='); return s.npc[id] === st; }
    case 'quest': { const [id, st] = v.split('='); return s.quests[id] === st; }
    case 'level': { const m = /^(\w+?)([<>=].+)$/.exec(v)!; return cmp(s.heroes[m[1] as HeroId].level, m[2]); }
    case 'voci': return cmp(Object.values(s.witnesses).filter(w => !w.lost).length, v);
    case 'copie': return cmp(Object.values(s.witnesses).filter(w => !w.lost && w.copies > 1).length, v);
    case 'done': return !!s.consumed[v];
    case 'const': return v === 'true';
  }
  throw new Error(`Condizione sconosciuta: ${c}`);
}
export const all = (s: GameState, cs?: Cond[]) => !cs || cs.every(c => evalCond(s, c));
export const isHero = (x: string): x is HeroId => (HEROES as string[]).includes(x);
