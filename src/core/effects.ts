import { HEART_CARRIED, HEROES, HEART_LOCATIONS, type FactionId, type GameState, type HeartLocation, type HeroId } from './types';
import { evalCond, relKey } from './conditions';
import { damageHero, defOf, longRest, shortRest } from './rules';
import { CLUES, HERO, ITEMS, MEMORIES, QUESTS, WITNESSES } from './data';

/** Segnali verso il runtime (cambio mappa, scontro, finale): mai gestiti dal contenuto. */
export interface Signals { goto?: { map: string; spawn: string }; combat?: string; ending?: string; notices: string[]; sfx: string[]; visual: string[] }
export const newSignals = (): Signals => ({ notices: [], sfx: [], visual: [] });

export const EFFECT_VERBS = ['set', 'unset', 'add', 'clue', 'item+', 'item-', 'rel', 'res', 'time', 'heart', 'dmg', 'dmghalf', 'heal', 'mem', 'wit', 'witlose', 'copy', 'verify', 'fac', 'susp', 'slot', 'spend', 'goto', 'combat', 'party', 'leader', 'status', 'quest', 'rest', 'npc', 'ending', 'note', 'sfx', 'fx', 'chapter', 'if', 'temp', 'level', 'divina', 'libera', 'copytutte', 'bagna'] as const;

/** Applica gli effetti a una COPIA e poi la installa: una scelta è atomica o non avviene. */
export function applyEffects(s: GameState, effects: string[] | undefined, event: string): Signals {
  const sig = newSignals();
  if (!effects?.length) return sig;
  const draft = structuredClone(s);
  for (const e of effects) run(draft, e, event, sig);
  heartFollowsBearer(draft);
  Object.assign(s, draft);
  return sig;
}

function run(s: GameState, e: string, event: string, sig: Signals): void {
  const i = e.indexOf(':');
  const verb = e.slice(0, i), v = e.slice(i + 1);
  switch (verb) {
    case 'if': { // if:condizione?effetto
      const q = v.indexOf('?');
      if (evalCond(s, v.slice(0, q))) run(s, v.slice(q + 1), event, sig);
      return;
    }
    case 'set': s.flags[v] = true; return;
    case 'unset': delete s.flags[v]; return;
    case 'add': { const [k, n] = v.split('='); s.flags[k] = Number(s.flags[k] ?? 0) + Number(n); return; }
    case 'clue': if (!s.clues.includes(v)) { s.clues.push(v); sig.notices.push(`Diario · ${CLUES[v].title}`); } return;
    case 'item+': s.items[v] = (s.items[v] ?? 0) + 1; sig.notices.push(`Ottenuto · ${ITEMS[v].name}`); return;
    case 'item-': if (s.items[v]) { if (--s.items[v] <= 0) delete s.items[v]; sig.notices.push(`Perso · ${ITEMS[v].name}`); } return;
    case 'rel': { const m = /^(\w+)\.(\w+)([+-]\d+)$/.exec(v)!; const k = relKey(m[1], m[2]); s.relations[k] = Math.max(-5, Math.min(5, (s.relations[k] ?? 0) + +m[3])); return; }
    case 'res': { const b = s.resonance; s.resonance = Math.max(0, Math.min(4, s.resonance + Number(v))); if (s.resonance > b) sig.notices.push('La risonanza dell’Anello cresce'); if (s.resonance < b) sig.notices.push('La risonanza si attenua'); return; }
    case 'time': s.time += Number(v); return;
    case 'heart': s.heart = { location: v === 'noi' ? bearerFor(s) : v as HeartLocation, note: event }; return; // «noi»: chi può portarlo
    case 'verify': if (s.witnesses[v]) s.witnesses[v].verified = true; return;
    case 'dmg': case 'dmghalf': { const [h, d, t] = v.split('.'); const n = damageHero(s, h as HeroId, d, t, event, verb === 'dmghalf'); sig.notices.push(`${HERO[h as HeroId].name} · −${n} PF (${t})`); sig.sfx.push('ferita'); return; }
    case 'heal': { const [h, n] = v.split('.'); const x = s.heroes[h as HeroId]; x.hp = Math.min(x.maxHp, x.hp + +n); return; }
    case 'temp': { const [h, n] = v.split('.'); const x = s.heroes[h as HeroId]; x.tempHp = Math.max(x.tempHp, +n); return; }
    case 'mem': { const [id, st] = v.split('='); const m = MEMORIES[id]; s.memories[id] = { id, owner: m.owner, state: st as 'vivo', source: event, cost: m.cost }; sig.notices.push(`Ricordo ${st} · ${m.title}`); return; }
    case 'wit': { const w = WITNESSES[v]; s.witnesses[v] = { id: v, consent: true, copies: 1, keeper: w.keeper, verified: false, lost: false }; sig.notices.push(`Testimonianza · ${w.title}`); return; }
    case 'witlose': if (s.witnesses[v]) { s.witnesses[v].lost = true; sig.notices.push(`Testimonianza perduta · ${WITNESSES[v].title}`); } return;
    case 'copy': if (s.witnesses[v]) s.witnesses[v].copies++; return;
    case 'fac': { const m = /^(\w+)([+-]\d+)$/.exec(v)!; s.factions[m[1] as FactionId].rep += +m[2]; return; }
    case 'susp': { const m = /^(\w+)([+-]\d+)$/.exec(v)!; const f = s.factions[m[1] as FactionId]; f.susp = Math.max(0, f.susp + +m[2]); return; }
    case 'slot': { const [h, l] = v.split('.'); const sl = s.heroes[h as HeroId].slots; const j = sl.findIndex((n, k) => k + 1 >= +l && n > 0); if (j < 0) throw new Error(`Slot assente: ${e} (${event})`); sl[j]--; return; }
    case 'spend': { const [h, q] = v.split('.'), [r, n] = q.split('='); const x = s.heroes[h as HeroId].resources, k = Number(n ?? 1); if (!(x[r] >= k)) throw new Error(`Risorsa assente: ${e} (${event})`); x[r] -= k; return; }
    case 'party': setParty(s, v.split(',') as HeroId[]); return;
    case 'leader': s.leader = v as HeroId; return;
    case 'status': { const [h, st] = v.split('='); const id = h as HeroId; s.heroes[id].status = st as 'morto'; if (st === 'morto') s.heroes[id].hp = 0; if (st === 'prigioniero') sig.notices.push(`${HERO[id].name} resta nelle loro mani`); if (st !== 'presente') { s.party = s.party.filter(x => x !== id); if (s.leader === id && s.party[0]) s.leader = s.party[0]; } return; }
    case 'quest': { const [q, st] = v.split('='); if (s.quests[q] !== st) { s.quests[q] = st; sig.notices.push(`Missione · ${QUESTS[q].title}`); } return; }
    case 'rest': if (v === 'breve') { sig.notices.push('Riposo breve · un’ora', ...shortRest(s)); } else longRest(s); return;
    case 'npc': { const [id, st] = v.split('='); s.npc[id] = st; return; }
    case 'goto': { const [m, sp] = v.split('@'); sig.goto = { map: m, spawn: sp }; return; }
    case 'combat': sig.combat = v; return;
    case 'ending': s.ending = v; sig.ending = v; return;
    case 'note': sig.notices.push(v); return;
    case 'sfx': sig.sfx.push(v); return;
    case 'fx': sig.visual.push(v); return;
    case 'level': { const [h, n] = v.split('='), id = h as HeroId, x = s.heroes[id]; if (x.level >= +n) return; const a = defOf(s, id); x.level = +n; const b = defOf(s, id); x.maxHp = b.hp; x.hp += b.hp - a.hp; x.hitDice++; x.slots = x.slots.map((k, j) => k + b.slots[j] - a.slots[j]); for (const r of Object.keys(b.resources)) x.resources[r] += b.resources[r].max - a.resources[r].max; sig.notices.push(`${HERO[id].name} raggiunge il livello ${n}`); return; }
    // Divinazione Esperta (Vala, 6°): lo slot speso per divinare ne restituisce uno inferiore già usato
    case 'divina': { run(s, `slot:${v}`, event, sig); const l = +v.split('.')[1], x = s.heroes.vala, d = defOf(s, 'vala'); if (x.level >= 6) for (let j = l - 2; j >= 0; j--) if (x.slots[j] < d.slots[j]) { x.slots[j]++; sig.notices.push(`Divinazione Esperta · Vala recupera uno slot di ${j + 1}°`); break; } return; }
    case 'libera': { const id = v as HeroId, x = s.heroes[id]; if (x.status !== 'prigioniero') return; x.status = 'separato'; x.hp = Math.max(x.hp, Math.ceil(x.maxHp / 2)); setParty(s, [...s.party, id]); sig.notices.push(`${HERO[id].name} è di nuovo con voi`); return; }
    case 'copytutte': for (const w of Object.values(s.witnesses)) if (!w.lost) w.copies++; sig.notices.push('Testimonianze · una copia in più di ciascuna'); return;
    // ciò che esiste in una copia sola si perde per primo, a partire dall’ultimo raccolto; il resto perde soltanto una copia
    case 'bagna': { const ws = Object.values(s.witnesses).filter(w => !w.lost).reverse().sort((a, b) => a.copies - b.copies).slice(0, Number(v)); for (const w of ws) if (w.copies > 1) w.copies--; else { w.lost = true; sig.notices.push(`Testimonianza perduta · ${WITNESSES[w.id].title}`); } return; }
    case 'chapter': s.chapter = Number(v); return;
  }
  throw new Error(`Effetto sconosciuto: ${e} (${event})`);
}

/** Forma il gruppo con chi è davvero disponibile: morti e perduti non rientrano mai. */
export function setParty(s: GameState, ids: HeroId[]) {
  const ok = (h: HeroId) => !['morto', 'perduto', 'prigioniero', 'custode'].includes(s.heroes[h].status);
  const next = ids.filter(ok);
  for (const h of HEROES) if (ok(h)) s.heroes[h].status = next.includes(h) ? 'presente' : 'separato';
  s.party = next;
  if (!next.includes(s.leader) && next[0]) s.leader = next[0];
}
export const isHeartLocation = (x: string) => (HEART_LOCATIONS as string[]).includes(x);
/** Chi può portare il Cuore, nell'ordine in cui il gruppo si affida. */
export const bearerFor = (s: GameState): HeartLocation => { const p = (['aldren', 'jhoren', 'vala', 'myros'] as HeroId[]).find(h => s.party.includes(h) && s.heroes[h].hp > 0); return p === 'jhoren' ? 'gabbia_jhoren' : (p ?? 'pozzo') as HeartLocation; };
/** Il Cuore è unico. Nella montagna, se chi lo porta cade, il pozzo lo reclama; fuori passa a chi resta, oppure a chi cattura. */
export function heartFollowsBearer(s: GameState) {
  const bearer: HeroId | undefined = s.heart.location === 'aldren' ? 'aldren' : s.heart.location === 'gabbia_jhoren' ? 'jhoren' : HEART_CARRIED.includes(s.heart.location) ? s.heart.location as HeroId : undefined;
  if (bearer && s.heroes[bearer].status === 'prigioniero') { s.heart = { location: 'vaeron', note: `${bearer}_catturato` }; return; }
  if (bearer && s.chapter >= 4 && ['morto', 'perduto', 'custode'].includes(s.heroes[bearer].status)) { s.heart = { location: bearerFor(s), note: `${bearer}_caduto` }; return; }
  if (bearer && ['morto', 'perduto'].includes(s.heroes[bearer].status)) s.heart = { location: 'pozzo', note: `${bearer}_perduto` };
}
