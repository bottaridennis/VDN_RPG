import { CLUES, DUPLICATE_NODES, ENCOUNTERS, ENDINGS, ENEMIES, EPILOGUES, HERO, ITEMS, MAPS, MEMORIES, NODES, QUESTS, SPEAKERS, WITNESSES } from './data';
import { COND_PREFIX } from './conditions';
import { EFFECT_VERBS, isHeartLocation } from './effects';
import { CELL_CHARS, Level } from './level';
import { HEROES, type Cond, type HeroId, type NodeDef } from './types';
import { parseDice } from './rng';
import { SKILL_ABILITY } from './rules';
import { newGame, START_NODE } from './state';

export interface Report { errors: string[]; warnings: string[]; stats: Record<string, number> }

/** Validatore statico: ID, riferimenti, sintassi di condizioni ed effetti, raggiungibilità, geometria. */
export function validate(): Report {
  const errors: string[] = [], warnings: string[] = [];
  const E = (m: string) => errors.push(m), W = (m: string) => warnings.push(m);
  const hero = (h: string, at: string) => { if (!HEROES.includes(h as HeroId)) E(`${at}: personaggio sconosciuto «${h}»`); };
  const setFlags = new Set<string>(['soldati_uccisi', 'corona_uccisi', ...Object.keys(ENEMIES).map(e => `ucciso_${e}`) /* impostato dal combattimento */]), readFlags = new Map<string, string>(), gotClues = new Set<string>(), usedEndings = new Set<string>(), usedCombat = new Set<string>();

  const cond = (c: Cond, at: string): void => {
    if (typeof c !== 'string') { if ('any' in c) c.any.forEach(x => cond(x, at)); else if ('all' in c) c.all.forEach(x => cond(x, at)); else cond(c.not, at); return; }
    const t = c.replace(/^!+/, ''), i = t.indexOf(':'), k = t.slice(0, i), v = t.slice(i + 1);
    if (!(COND_PREFIX as readonly string[]).includes(k)) { E(`${at}: condizione sconosciuta «${c}»`); return; }
    if (k === 'flag') readFlags.set(v.replace(/[<>=].*$/, ''), at);
    if (k === 'clue' && !CLUES[v]) E(`${at}: indizio inesistente «${v}»`);
    if (k === 'item' && !ITEMS[v]) E(`${at}: oggetto inesistente «${v}»`);
    if (k === 'wit' && !WITNESSES[v]) E(`${at}: testimonianza inesistente «${v}»`);
    if (k === 'mem' && !MEMORIES[v.split('=')[0]]) E(`${at}: ricordo inesistente «${v}»`);
    if (k === 'heart' && v !== 'portato' && !isHeartLocation(v)) E(`${at}: posizione del Cuore non valida «${v}»`);
    if (k === 'present' || k === 'leader' || k === 'solo') hero(v, at);
    if (k === 'status') hero(v.split('=')[0], at);
    if (k === 'slot' || k === 'use') hero(v.split('.')[0], at);
    if (k === 'level') hero(v.replace(/[<>=].*$/, ''), at);
    if ((k === 'voci' || k === 'copie') && !/^(>=|<=|=|>|<)\d+$/.test(v)) E(`${at}: conteggio malformato «${v}»`);
    if (k === 'rel' && !/^\w+\.\w+(>=|<=|=|>|<)-?\d+$/.test(v)) E(`${at}: relazione malformata «${v}»`);
    if (k === 'done' && !NODES[v.split('/')[0]]) E(`${at}: riferimento a nodo inesistente «${v}»`);
    if (k === 'done' && v.includes('/') && !NODES[v.split('/')[0]]?.choices?.some(x => x.id === v.split('/')[1])) E(`${at}: scelta inesistente «${v}»`);
  };
  const next = new Map<string, Set<string>>(); // archi del grafo, compresi quelli via mappa e scontro
  const edge = (a: string, b: string) => { if (!next.has(a)) next.set(a, new Set()); next.get(a)!.add(b); };
  const effect = (e: string, at: string, from: string): void => {
    const i = e.indexOf(':'), k = e.slice(0, i), v = e.slice(i + 1);
    if (!(EFFECT_VERBS as readonly string[]).includes(k)) { E(`${at}: effetto sconosciuto «${e}»`); return; }
    switch (k) {
      case 'if': { const q = v.indexOf('?'); if (q < 0) { E(`${at}: «if» senza «?»`); return; } cond(v.slice(0, q), at); return effect(v.slice(q + 1), at, from); }
      case 'set': setFlags.add(v); break;
      case 'add': setFlags.add(v.split('=')[0]); break;
      case 'clue': if (!CLUES[v]) E(`${at}: indizio inesistente «${v}»`); gotClues.add(v); break;
      case 'item+': case 'item-': if (!ITEMS[v]) E(`${at}: oggetto inesistente «${v}»`); break;
      case 'wit': case 'copy': case 'witlose': case 'verify': if (!WITNESSES[v]) E(`${at}: testimonianza inesistente «${v}»`); break;
      case 'mem': { const [id, st] = v.split('='); if (!MEMORIES[id]) E(`${at}: ricordo inesistente «${v}»`); if (!['alterato', 'sacrificato', 'vivo'].includes(st)) E(`${at}: stato di ricordo «${st}»`); break; }
      case 'heart': if (v !== 'noi' && !isHeartLocation(v)) E(`${at}: posizione del Cuore non valida «${v}»`); break;
      case 'quest': { const [q, st] = v.split('='); if (!QUESTS[q]?.stages[st]) E(`${at}: tappa di missione inesistente «${v}»`); break; }
      case 'dmg': case 'dmghalf': { const [h, d, t] = v.split('.'); hero(h, at); try { parseDice(d); } catch (x) { E(`${at}: ${(x as Error).message}`); } if (!t) E(`${at}: tipo di danno mancante`); break; }
      case 'heal': case 'temp': hero(v.split('.')[0], at); break;
      case 'level': case 'libera': hero(v.split('=')[0], at); break;
      case 'bagna': if (!/^\d+$/.test(v)) E(`${at}: numero malformato «${v}»`); break;
      case 'slot': case 'divina': hero(v.split('.')[0], at); break;
      case 'spend': { const [h, r] = v.split('.'); hero(h, at); if (!HERO[h as HeroId]?.resources[r.split('=')[0]]) E(`${at}: risorsa inesistente «${v}»`); break; }
      case 'party': v.split(',').forEach(h => hero(h, at)); break;
      case 'leader': hero(v, at); break;
      case 'status': hero(v.split('=')[0], at); break;
      case 'rel': if (!/^\w+\.\w+[+-]\d+$/.test(v)) E(`${at}: relazione malformata «${v}»`); else v.replace(/[+-]\d+$/, '').split('.').forEach(h => hero(h, at)); break;
      case 'fac': case 'susp': if (!/^(ordine|accademia|reggente|principe|corona|civili)[+-]\d+$/.test(v)) E(`${at}: fazione malformata «${v}»`); break;
      case 'res': case 'time': if (!/^[+-]?\d+$/.test(v)) E(`${at}: numero malformato «${v}»`); break;
      case 'combat': if (!ENCOUNTERS[v]) E(`${at}: scontro inesistente «${v}»`); usedCombat.add(v); edge(from, `#${v}`); break;
      case 'ending': if (!ENDINGS[v]) E(`${at}: finale inesistente «${v}»`); usedEndings.add(v); break;
      case 'goto': { const [m, s] = v.split('@'); if (!MAPS[m]?.spawns[s]) E(`${at}: destinazione inesistente «${v}»`); edge(from, `@${m}`); break; }
    }
  };
  const link = (to: string | undefined, at: string, from: string) => { if (!to) return; if (!NODES[to]) E(`${at}: nodo di arrivo inesistente «${to}»`); edge(from, to); };

  DUPLICATE_NODES.forEach(d => E(`Nodo duplicato: ${d}`));
  for (const n of Object.values(NODES) as NodeDef[]) {
    n.onEnter?.forEach(e => effect(e, n.id, n.id)); link(n.next, n.id, n.id);
    n.route?.forEach(r => { r.if?.forEach(c => cond(c, n.id)); link(r.next, n.id, n.id); });
    if (!n.lines.length) E(`${n.id}: nessuna battuta`);
    for (const l of n.lines) { l.if?.forEach(c => cond(c, n.id)); if (l.who && !SPEAKERS[l.who]) E(`${n.id}: interlocutore sconosciuto «${l.who}»`); }
    const ids = new Set<string>();
    for (const c of n.choices ?? []) {
      const at = `${n.id}/${c.id}`;
      if (ids.has(c.id)) E(`${at}: scelta duplicata`); ids.add(c.id);
      c.requires?.forEach(x => cond(x, at)); c.showIf?.forEach(x => cond(x, at));
      if (c.requires && !c.locked) W(`${at}: requisito senza spiegazione per il giocatore`);
      if (c.actor) hero(c.actor, at);
      if (c.check) {
        if (!c.success || !c.failure) E(`${at}: una prova deve avere entrambi gli esiti`);
        if (c.check.actor !== 'leader') hero(c.check.actor, at);
        if (c.check.skill && !SKILL_ABILITY[c.check.skill]) E(`${at}: abilità sconosciuta`);
        if (c.check.dc < 5 || c.check.dc > 30) E(`${at}: CD fuori scala`);
        if (c.check.adv) cond(c.check.adv, at); if (c.check.dis) cond(c.check.dis, at);
        if (c.repeat) E(`${at}: una prova non può essere ripetibile`);
        if (!c.failure?.next && !c.failure?.effects?.length) W(`${at}: fallimento senza conseguenza`);
      }
      c.effects?.forEach(e => effect(e, at, n.id)); c.success?.effects?.forEach(e => effect(e, at, n.id)); c.failure?.effects?.forEach(e => effect(e, at, n.id));
      link(c.next, at, n.id); link(c.success?.next, at, n.id); link(c.failure?.next, at, n.id);
    }
    // un nodo con sole scelte condizionate può bloccare il giocatore
    if (n.choices?.length && !n.choices.some(c => c.repeat || (!c.requires && !c.showIf && !c.actor)) && !n.route) W(`${n.id}: nessuna scelta sempre disponibile`);
  }
  for (const [f, at] of readFlags) if (!setFlags.has(f)) E(`${at}: legge il flag «${f}» che nessuno imposta`);

  const world = newGame('validatore');
  for (const m of Object.values(MAPS)) {
    const at = `mappa ${m.id}`;
    m.grid.forEach((r, z) => [...r].forEach((c, x) => { if (!CELL_CHARS.has(c)) E(`${at}: cella sconosciuta «${c}» in ${x},${z}`); }));
    if (m.intro) { if (!NODES[m.intro]) E(`${at}: intro inesistente`); edge(`@${m.id}`, m.intro); }
    const lv = new Level(m); lv.refresh(world);
    // per la geometria si ignorano gli ostacoli condizionati (es. la frana, che si può rimuovere)
    lv.propSolid.fill(0);
    for (const p of m.props) if (p.solid && !p.if) for (let z = Math.floor(p.z - p.solid); z <= p.z + p.solid + 1; z++) for (let x = Math.floor(p.x - p.solid); x <= p.x + p.solid + 1; x++) if (lv.inside(x, z) && Math.hypot(x - p.x, z - p.z) <= Math.max(0.5, p.solid)) lv.propSolid[lv.idx(x, z)] = 1;
    const seen = new Set<number>(); const S0 = Object.entries(m.spawns);
    for (const [n, s] of S0) if (lv.blocked(Math.round(s.x), Math.round(s.z))) E(`${at}: spawn «${n}» dentro un ostacolo`);
    const first = S0[0][1], q = [[Math.round(first.x), Math.round(first.z)]]; seen.add(lv.idx(q[0][0], q[0][1]));
    while (q.length) { const [x, z] = q.pop()!; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, nz = z + dz; if ((dx || dz) && lv.canStep(x, z, nx, nz) && !seen.has(lv.idx(nx, nz))) { seen.add(lv.idx(nx, nz)); q.push([nx, nz]); } } }
    for (const [n, s] of S0) if (!seen.has(lv.idx(Math.round(s.x), Math.round(s.z)))) E(`${at}: spawn «${n}» isolato dal resto`);
    const ids = new Set<string>();
    for (const e of m.entities) {
      if (ids.has(e.id)) E(`${at}: entità duplicata ${e.id}`); ids.add(e.id);
      e.if?.forEach(c => cond(c, `${at}/${e.id}`));
      if (!e.node || !NODES[e.node]) E(`${at}/${e.id}: nodo inesistente`); else edge(`@${m.id}`, e.node);
      const r = e.r ?? 1.9; let ok = false;
      for (let z = Math.floor(e.z - r); z <= e.z + r; z++) for (let x = Math.floor(e.x - r); x <= e.x + r; x++) if (Math.hypot(x - e.x, z - e.z) <= r && lv.inside(x, z) && seen.has(lv.idx(x, z))) ok = true;
      if (!ok) E(`${at}/${e.id}: irraggiungibile a piedi`);
    }
    m.props.forEach(p => p.if?.forEach(c => cond(c, `${at}/${p.m}`)));
  }
  for (const c of Object.values(ENCOUNTERS)) {
    const at = `scontro ${c.id}`, m = MAPS[c.map]; if (!m) { E(`${at}: mappa inesistente`); continue; }
    const lv = new Level(m); lv.refresh(world);
    const spot = (p: { x: number; z: number }, w: string) => { if (lv.solid[lv.idx(p.x, p.z)]) E(`${at}: ${w} dentro un muro (${p.x},${p.z})`); };
    c.enemies.forEach((e, i) => { if (!ENEMIES[e.def]) E(`${at}: avversario inesistente ${e.def}`); spot(e, `avversario ${i + 1}`); e.if?.forEach(q => cond(q, at)); });
    c.party.forEach((p, i) => spot(p, `posto ${i + 1}`)); c.reinforce?.spots.forEach((p, i) => spot(p, `rinforzo ${i + 1}`));
    for (const n of [c.onWin, c.onLose, c.onSpecial, c.onSurrender, c.retreat?.next]) if (n) { if (!NODES[n]) E(`${at}: nodo inesistente «${n}»`); edge(`#${c.id}`, n); }
    c.special?.forEach(p => { if (p.at) spot(p.at, `obiettivo ${p.id}`); if (p.actor && !c.onSpecial) E(`${at}: obiettivo senza esito`); });
    if (!usedCombat.has(c.id)) E(`${at}: mai usato`);
  }
  EPILOGUES.forEach(e => e.if.forEach(c => cond(c, `epilogo ${e.id}`)));
  // raggiungibilità dal principio
  const reach = new Set<string>([START_NODE, '@crinale']), st = [...reach];
  while (st.length) for (const n of next.get(st.pop()!) ?? []) if (!reach.has(n)) { reach.add(n); st.push(n); }
  for (const n of Object.keys(NODES)) if (!reach.has(n)) E(`Nodo irraggiungibile: ${n}`);
  for (const n of Object.keys(ENDINGS)) if (!usedEndings.has(n)) E(`Finale irraggiungibile: ${n}`);
  for (const n of Object.keys(CLUES)) if (!gotClues.has(n)) W(`Indizio mai ottenibile: ${n}`);
  const checks = Object.values(NODES).flatMap(n => n.choices ?? []).filter(c => c.check).length;
  return { errors, warnings, stats: { nodi: Object.keys(NODES).length, scelte: Object.values(NODES).reduce((a, n) => a + (n.choices?.length ?? 0), 0), prove: checks, mappe: Object.keys(MAPS).length, scontri: Object.keys(ENCOUNTERS).length, finali: Object.keys(ENDINGS).length, indizi: Object.keys(CLUES).length } };
}
