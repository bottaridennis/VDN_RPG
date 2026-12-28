import { die, rollDice, type RngState } from './rng';
import type { Ability, CheckDef, GameState, HeroDef, HeroId, RollEntry, Skill } from './types';
import { evalCond } from './conditions';
import { HERO } from './data';

export const SKILL_ABILITY: Record<Skill, Ability> = {
  acrobazia: 'des', addestrare: 'sag', arcano: 'int', atletica: 'for', furtivita: 'des', indagare: 'int', inganno: 'car',
  intimidire: 'car', intrattenere: 'car', intuizione: 'sag', medicina: 'sag', natura: 'int', percezione: 'sag',
  persuasione: 'car', rapidita: 'des', religione: 'int', sopravvivenza: 'sag', storia: 'int',
};
export const SKILL_NAME: Record<Skill, string> = {
  acrobazia: 'Acrobazia', addestrare: 'Addestrare animali', arcano: 'Arcano', atletica: 'Atletica', furtivita: 'Furtività',
  indagare: 'Indagare', inganno: 'Inganno', intimidire: 'Intimidire', intrattenere: 'Intrattenere', intuizione: 'Intuizione',
  medicina: 'Medicina', natura: 'Natura', percezione: 'Percezione', persuasione: 'Persuasione', rapidita: 'Rapidità di mano',
  religione: 'Religione', sopravvivenza: 'Sopravvivenza', storia: 'Storia',
};
export const ABILITY_NAME: Record<Ability, string> = { for: 'Forza', des: 'Destrezza', cos: 'Costituzione', int: 'Intelligenza', sag: 'Saggezza', car: 'Carisma' };

/** Livello 6: una sola soglia, al capitolo VIII, e soltanto per chi si è davvero preparato. */
const SIX: Record<HeroId, (h: HeroDef, s: GameState) => Partial<HeroDef>> = {
  aldren: h => ({ hp: 58, abilities: { ...h.abilities, for: 18 }, features: [...h.features, 'Aumento dei punteggi: Forza 18'], attacks: ['Spada lunga a due mani +7, 1d10+4'] }),
  myros: h => ({ hp: 52, features: [...h.features, 'Aura di Protezione: +3 ai tiri salvezza entro 3 m'], resources: { ...h.resources, imposizione: { ...h.resources.imposizione, max: 30 } } }),
  vala: h => ({ hp: 32, slots: [4, 3, 3], features: [...h.features, 'Divinazione Esperta: una divinazione restituisce uno slot inferiore'] }),
  jhoren: (h, s) => ({ hp: 38, slots: [4, 3, 3], features: [...h.features, ...(s.flags.sa_benedizione ? ['Segreti Magici: Benedizione, imparata da Myros'] : []), ...(s.flags.sa_controincantesimo ? ['Segreti Magici: Controincantesimo, imparato da Vala'] : [])], spells: [...h.spells, ...(s.flags.sa_benedizione ? ['Benedizione'] : []), ...(s.flags.sa_controincantesimo ? ['Controincantesimo'] : [])] }),
};
/** Scheda effettiva: quella di base, più ciò che il personaggio ha imparato durante la storia. */
export function defOf(s: GameState, id: HeroId): HeroDef { const h = HERO[id]; return s.heroes[id].level >= 6 ? { ...h, level: 6, ...SIX[id](h, s) } : h; }

export const mod = (score: number) => Math.floor((score - 10) / 2);
export const profBonus = (level: number) => 2 + Math.floor((level - 1) / 4);

export function skillMod(h: HeroDef, level: number, skill: Skill): number {
  const pb = profBonus(level);
  const base = mod(h.abilities[SKILL_ABILITY[skill]]);
  if (h.expertise.includes(skill)) return base + pb * 2;
  if (h.skills.includes(skill)) return base + pb;
  if (h.jackOfAllTrades) return base + Math.floor(pb / 2);
  return base;
}
export function saveMod(h: HeroDef, level: number, ab: Ability): number {
  return mod(h.abilities[ab]) + (h.saves.includes(ab) ? profBonus(level) : 0);
}
export const spellDc = (h: HeroDef, level: number) => 8 + profBonus(level) + (h.spellAbility ? mod(h.abilities[h.spellAbility]) : 0);
export const spellAtk = (h: HeroDef, level: number) => profBonus(level) + (h.spellAbility ? mod(h.abilities[h.spellAbility]) : 0);

export type Mode = 'normale' | 'vantaggio' | 'svantaggio';
export function combineMode(adv: boolean, dis: boolean): Mode {
  return adv === dis ? 'normale' : adv ? 'vantaggio' : 'svantaggio';
}
/** d20 con eventuale vantaggio; un Portento sostituisce l'intero tiro, dichiarato prima. */
export function d20(rng: RngState, mode: Mode, portent?: number): { dice: number[]; kept: number } {
  if (portent !== undefined) return { dice: [portent], kept: portent };
  const a = die(rng, 20);
  if (mode === 'normale') return { dice: [a], kept: a };
  const b = die(rng, 20);
  return { dice: [a, b], kept: mode === 'vantaggio' ? Math.max(a, b) : Math.min(a, b) };
}
export function winChance(modv: number, dc: number, mode: Mode): number {
  const need = Math.min(20, Math.max(1, dc - modv));
  const p = Math.min(1, Math.max(0, (21 - need) / 20)) * (dc - modv > 20 ? 0 : 1);
  if (mode === 'vantaggio') return 1 - (1 - p) ** 2;
  if (mode === 'svantaggio') return p * p;
  return p;
}
export function chanceWord(p: number): string {
  return p >= 0.85 ? 'quasi certo' : p >= 0.65 ? 'favorevole' : p >= 0.45 ? 'incerto' : p >= 0.25 ? 'rischioso' : 'disperato';
}

export interface CheckPlan { actor: HeroId; name: string; what: string; mod: number; dc: number; mode: Mode; notes: string[]; chance: number }
/** CD, modificatore e vantaggi sono fissati qui, PRIMA dell'estrazione. */
export function planCheck(s: GameState, c: CheckDef): CheckPlan {
  const actor = c.actor === 'leader' ? s.leader : c.actor;
  const def = defOf(s, actor);
  const lvl = s.heroes[actor].level;
  const aura = c.save && s.party.includes('myros') && s.heroes.myros.level >= 6 && s.heroes.myros.hp > 0 ? 3 : 0;
  const m = aura + (c.skill ? skillMod(def, lvl, c.skill) : c.save ? saveMod(def, lvl, c.save) : mod(def.abilities[c.ability ?? 'sag']));
  const notes: string[] = aura ? ['Aura di Protezione di Myros: +3'] : [];
  let dc = c.dc;
  for (const d of c.dcMod ?? []) if (evalCond(s, d.if)) { dc += d.delta; notes.push(`${d.why} (CD ${d.delta > 0 ? '+' : ''}${d.delta})`); }
  const adv = c.adv ? evalCond(s, c.adv) : false;
  const dis = c.dis ? evalCond(s, c.dis) : false;
  if (adv) notes.push(`Vantaggio: ${c.advWhy ?? 'circostanza favorevole'}`);
  if (dis) notes.push(`Svantaggio: ${c.disWhy ?? 'circostanza avversa'}`);
  const mode = combineMode(adv, dis);
  const what = c.skill ? SKILL_NAME[c.skill] : c.save ? `Tiro salvezza su ${ABILITY_NAME[c.save]}` : `Prova di ${ABILITY_NAME[c.ability ?? 'sag']}`;
  return { actor, name: def.name, what, mod: m, dc, mode, notes, chance: winChance(m, dc, mode) };
}
export interface CheckOptions { portentIndex?: number; inspiration?: boolean }
export interface CheckResult { dice: number[]; kept: number; mod: number; bonus: number; total: number; dc: number; success: boolean; entry: RollEntry }

export function logRoll(s: GameState, e: Omit<RollEntry, 'id'>): RollEntry {
  const entry = { id: ++s.rollCounter, ...e };
  s.rolls.push(entry);
  if (s.rolls.length > 600) s.rolls.splice(0, s.rolls.length - 600);
  return entry;
}
export function canInspire(s: GameState, actor: HeroId): boolean {
  return actor !== 'jhoren' && s.party.includes('jhoren') && s.heroes.jhoren.hp > 0 && (s.heroes.jhoren.resources.ispirazione ?? 0) > 0;
}
export const canPortent = (s: GameState) => s.party.includes('vala') && s.heroes.vala.hp > 0 && s.heroes.vala.portent.length > 0;

export function rollCheck(s: GameState, event: string, p: CheckPlan, o: CheckOptions = {}): CheckResult {
  let substitution: string | undefined;
  let portent: number | undefined;
  if (o.portentIndex !== undefined && canPortent(s)) {
    portent = s.heroes.vala.portent.splice(o.portentIndex, 1)[0];
    if (portent !== undefined) substitution = `Portento di Vala: ${portent}`;
  }
  const r = d20(s.rng, p.mode, portent);
  let bonus = 0, extra: string | undefined;
  if (o.inspiration && canInspire(s, p.actor)) {
    s.heroes.jhoren.resources.ispirazione--;
    bonus = die(s.rng, 8);
    extra = `Ispirazione Bardica +${bonus}`;
  }
  const total = r.kept + p.mod + bonus;
  const success = total >= p.dc; // 1 e 20 naturali non sono automatici nelle prove (regole 2014)
  const entry = logRoll(s, { event, actor: p.name, kind: p.what, dice: r.dice, sides: 20, mode: p.mode, mod: p.mod, total, dc: p.dc, success, substitution, extra });
  return { dice: r.dice, kept: r.kept, mod: p.mod, bonus, total, dc: p.dc, success, entry };
}

export function damageHero(s: GameState, id: HeroId, expr: string, type: string, event: string, half = false, floor1 = true): number {
  const r = rollDice(s.rng, expr);
  let amount = half ? Math.floor(r.total / 2) : r.total;
  const h = s.heroes[id];
  const absorbed = Math.min(h.tempHp, amount);
  h.tempHp -= absorbed;
  // fuori dal combattimento un incidente di scena non uccide: lascia a 1 PF
  const before = h.hp;
  h.hp = Math.max(floor1 ? Math.min(1, h.hp) : 0, h.hp - (amount - absorbed));
  amount = before - h.hp + absorbed;
  logRoll(s, { event, actor: HERO[id].name, kind: `Danni ${type}${half ? ' (dimezzati)' : ''}`, dice: r.rolls, sides: Number(/d(\d+)/.exec(expr)?.[1] ?? 1), mode: 'normale', mod: r.bonus, total: amount, effect: `PF ${h.hp}/${h.maxHp}` });
  return amount;
}

export function shortRest(s: GameState): string[] {
  const out: string[] = [];
  for (const id of s.party) {
    const h = s.heroes[id], d = defOf(s, id);
    if (h.hp <= 0) h.hp = 1;
    let used = 0, healed = 0;
    while (h.hp < h.maxHp && h.hitDice > 0 && h.maxHp - h.hp >= 4) {
      const r = Math.max(1, die(s.rng, d.hitDie) + mod(d.abilities.cos));
      h.hitDice--; used++; const b = h.hp; h.hp = Math.min(h.maxHp, h.hp + r); healed += h.hp - b;
    }
    for (const [k, v] of Object.entries(d.resources)) if (v.recover === 'breve') h.resources[k] = v.max;
    if (used) out.push(`${d.name}: ${used} Dadi Vita, +${healed} PF`);
    if (id === 'vala' && (h.resources.recupero_arcano ?? 0) > 0) {
      // Recupero Arcano: metà livello (arrotondato per eccesso) in livelli di slot
      let pts = Math.ceil(h.level / 2), any = 0;
      for (let l = 3; l >= 1; l--) while (pts >= l && h.slots[l - 1] < d.slots[l - 1]) { h.slots[l - 1]++; pts -= l; any++; }
      if (any) { h.resources.recupero_arcano = 0; out.push(`Vala: Recupero Arcano, ${any} slot`); }
    }
  }
  s.time += 60;
  logRoll(s, { event: 'riposo_breve', actor: 'Gruppo', kind: 'Riposo breve (1 ora)', dice: [], sides: 0, mode: 'normale', mod: 0, total: 0, effect: out.join(' · ') || 'Risorse a riposo breve recuperate' });
  return out;
}
export function longRest(s: GameState) {
  for (const id of s.party) {
    const h = s.heroes[id], d = defOf(s, id);
    h.hp = h.maxHp; h.tempHp = 0; h.slots = [...d.slots];
    h.hitDice = Math.min(h.level, h.hitDice + Math.max(1, Math.floor(h.level / 2)));
    for (const [k, v] of Object.entries(d.resources)) h.resources[k] = v.max;
    h.effects = [];
    if (id === 'vala') h.portent = [die(s.rng, 20), die(s.rng, 20)];
  }
  s.time += 480;
}
