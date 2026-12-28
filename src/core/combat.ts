import { die, rollDice } from './rng';
import { d20, defOf, logRoll, mod, profBonus, saveMod, skillMod, spellAtk, spellDc, combineMode, winChance, SKILL_NAME, ABILITY_NAME, type Mode } from './rules';
import { ENEMIES, HERO } from './data';
import { all } from './conditions';
import { cheb, type Level, type P } from './level';
import { heartFollowsBearer } from './effects';
import type { Ability, EncounterDef, EnemyDef, GameState, HeroId, Skill } from './types';

export type CondId = 'spaventato' | 'paralizzato' | 'prono' | 'afferrato' | 'schivata' | 'disimpegno' | 'esposto' | 'deriso' | 'comandato' | 'scudo_fede' | 'protezione' | 'armatura_magica' | 'ispirato' | 'colpo_iracondo' | 'benedetto';
export const COND_NAME: Record<CondId, string> = { spaventato: 'Spaventato', paralizzato: 'Paralizzato', prono: 'Prono', afferrato: 'Afferrato', schivata: 'Schivata', disimpegno: 'Disimpegno', esposto: 'Esposto', deriso: 'Deriso', comandato: 'Comandato', scudo_fede: 'Scudo della Fede', protezione: 'Protetto', armatura_magica: 'Armatura Magica', ispirato: 'Ispirato', colpo_iracondo: 'Colpo Iracondo', benedetto: 'Benedetto' };
interface Cnd { src?: string; saveDc?: number; save?: Ability; until?: 'fine' | 'inizio'; turns?: number }

export interface Unit {
  id: string; side: 'party' | 'enemy'; hero?: HeroId; def?: EnemyDef; name: string; model: string; x: number; z: number;
  hp: number; maxHp: number; temp: number; baseAc: number; speed: number; init: number; tie: number;
  conds: Partial<Record<CondId, Cnd>>; conc?: { spell: string; cond?: CondId; targets: string[] };
  out: '' | 'morente' | 'stabile' | 'morto' | 'arreso' | 'fuggito'; ds: { s: number; f: number };
  move: number; action: boolean; bonus: boolean; reaction: boolean; attacks: number; bonusSpell: boolean; actionSpell: boolean; delay: number;
}
export type CombatEvent =
  | { t: 'round'; n: number } | { t: 'turn'; u: Unit } | { t: 'move'; u: Unit; path: P[]; forced?: boolean }
  | { t: 'attack'; u: Unit; target: Unit; hit: boolean; crit: boolean; ranged: boolean; name: string } | { t: 'damage'; u: Unit; n: number; type: string } | { t: 'heal'; u: Unit; n: number }
  | { t: 'cond'; u: Unit; c: CondId; on: boolean } | { t: 'spell'; u: Unit; spell: string; target?: Unit; cell?: P } | { t: 'down'; u: Unit } | { t: 'out'; u: Unit } | { t: 'spawn'; u: Unit }
  | { t: 'log'; text: string; tone?: 'bene' | 'male' | 'nota' } | { t: 'roll'; text: string } | { t: 'zone' } | { t: 'end'; result: CombatResult };
export interface ReactOption { id: string; label: string }
export interface CombatIO { emit(e: CombatEvent): Promise<void> | void; react(u: Unit, title: string, text: string, opts: ReactOption[]): Promise<string | null> }
export type CombatResult = 'vittoria' | 'sconfitta' | 'speciale' | 'resa' | 'ritirata';

export type TargetMode = 'nessuno' | 'nemico' | 'alleato' | 'cella';
export interface ActionView { id: string; label: string; cost: 'azione' | 'bonus' | 'libera'; target: TargetMode; range: number; enabled: boolean; reason?: string; help: string; slot?: number }

const M = 1.5;
export const meters = (cells: number) => `${(cells * M).toLocaleString('it-IT')} m`;

export class Combat {
  s: GameState; units: Unit[] = []; order: Unit[] = []; turn = -1; round = 0; result?: CombatResult; special: Record<string, number> = {};
  attempts = new Set<string>(); darkness?: { x: number; z: number; r: number; by: string }; armedPortent?: { value: number; index: number; on: 'alleato' | 'nemico' }; menace = false; nonLethal = true; portentTurn = '';
  spawned = 0; summary = { rounds: 0, downed: [] as string[], dead: [] as string[], slain: 0, surrendered: 0 };

  /** Lavora su una copia dello stato: viene consegnata intera solo a scontro concluso. */
  constructor(live: GameState, public enc: EncounterDef, public level: Level, public io: CombatIO) {
    this.s = structuredClone(live);
    live.party.forEach((id, i) => {
      const h = this.s.heroes[id], d = defOf(this.s, id);
      if (h.hp <= 0) return;
      const at = this.free(enc.party[i] ?? enc.party[0]);
      this.units.push(this.mk({ id, side: 'party', hero: id, name: d.name, model: id, ...at, hp: h.hp, maxHp: h.maxHp, temp: h.tempHp, baseAc: d.ac, speed: d.speed / M, conds: h.effects.includes('armatura_magica') ? { armatura_magica: {} } : {} }));
    });
    enc.enemies.forEach((e, i) => (e.min ?? 0) <= live.party.length && all(live, e.if) && this.addEnemy(e.def, e, e.id ?? `${e.def}_${i + 1}`, e.delay));
  }
  private D(id: HeroId) { return defOf(this.s, id); }
  private mk(p: Partial<Unit>): Unit {
    return { init: 0, tie: 0, temp: 0, conds: {}, out: '', ds: { s: 0, f: 0 }, move: 0, action: false, bonus: false, reaction: true, attacks: 0, bonusSpell: false, actionSpell: false, delay: 0, ...p } as Unit;
  }
  private addEnemy(def: string, at: P, id: string, delay = 0): Unit {
    const d = ENEMIES[def];
    const same = this.enc.enemies.filter(e => e.def === def).length > 1 || this.enc.reinforce?.def === def;
    const n = this.units.filter(u => u.def?.id === def).length + 1;
    const u = this.mk({ id, side: 'enemy', def: d, name: same ? `${d.name} ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][n - 1] ?? n}` : d.name, model: d.model, ...this.free(at), hp: d.hp, maxHp: d.hp, baseAc: d.ac, speed: d.speed / M, delay });
    this.units.push(u); return u;
  }
  /** Nessuna creatura compare dentro muri, oggetti o altre creature. */
  free(at: P): P {
    for (let r = 0; r < 8; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x = at.x + dx, z = at.z + dz;
      if (!this.level.blocked(x, z) && !this.at(x, z)) return { x, z };
    }
    throw new Error('Nessuno spazio libero');
  }
  alive(u: Unit) { return u.out === '' && u.delay <= 0; }
  at(x: number, z: number): Unit | undefined { return this.units.find(u => u.x === x && u.z === z && (u.out === '' || u.out === 'morente' || u.out === 'stabile')); }
  occ = (x: number, z: number) => !!this.at(x, z);
  get cur(): Unit { return this.order[this.turn]; }
  foes(u: Unit) { return this.units.filter(o => o.side !== u.side && this.alive(o)); }
  allies(u: Unit) { return this.units.filter(o => o.side === u.side && this.alive(o)); }
  ac(u: Unit) { let a = u.baseAc; if (u.conds.armatura_magica) a = Math.max(a, 13 + (u.hero ? mod(HERO[u.hero].abilities.des) : 0)); if (u.conds.scudo_fede) a += 2; return a; }
  ability(u: Unit, a: Ability) { return u.hero ? this.D(u.hero).abilities[a] : u.def!.abilities[a]; }
  /** Aura di Protezione: Myros, dal 6° livello, finché è cosciente. */
  private aura(u: Unit) { return u.side === 'party' && this.s.heroes.myros.level >= 6 && this.units.some(m => m.hero === 'myros' && this.alive(m) && cheb(m, u) <= 2) ? 3 : 0; }
  saveBonus(u: Unit, a: Ability) { return u.hero ? saveMod(this.D(u.hero), this.s.heroes[u.hero].level, a) + this.aura(u) : mod(u.def!.abilities[a]) + (u.def!.saveProf?.includes(a) ? u.def!.prof : 0); }
  private inDark(p: P) { return !!this.darkness && cheb(p, this.darkness) <= this.darkness.r; }
  sees(a: Unit, b: Unit) { return this.level.sight(a, b) && !this.inDark(a) && !this.inDark(b); }
  private log(text: string, tone?: 'bene' | 'male' | 'nota') { return this.io.emit({ t: 'log', text, tone }); }

  async start() {
    for (const u of this.units) {
      const m = mod(this.ability(u, 'des')) + (u.hero && HERO[u.hero].jackOfAllTrades ? 1 : 0);
      const r = die(this.s.rng, 20); u.init = r + m; u.tie = mod(this.ability(u, 'des')) * 10 + (u.side === 'party' ? 5 : 0);
      logRoll(this.s, { event: this.enc.id, actor: u.name, kind: 'Iniziativa', dice: [r], sides: 20, mode: 'normale', mod: m, total: u.init });
    }
    this.sortOrder();
    await this.next();
  }
  /** Parità: Destrezza più alta, poi i personaggi, poi ordine di schieramento. */
  private sortOrder() { const i = new Map(this.units.map((u, k) => [u, k])); this.order = [...this.units].sort((a, b) => b.init - a.init || b.tie - a.tie || i.get(a)! - i.get(b)!); }

  async next(): Promise<void> {
    if (this.result) return;
    if (this.turn >= 0) await this.endTurn(this.cur);
    if (await this.checkEnd()) return;
    for (let guard = 0; guard < 200; guard++) {
      this.turn++;
      if (this.turn >= this.order.length || this.round === 0) {
        this.turn = this.round === 0 ? 0 : 0; this.round++; this.summary.rounds = this.round;
        await this.io.emit({ t: 'round', n: this.round });
        await this.roundStart();
        if (await this.checkEnd()) return;
      }
      const u = this.cur;
      if (u.delay > 0 || ['morto', 'arreso', 'fuggito', 'stabile'].includes(u.out)) continue;
      if (u.out === 'morente') { await this.deathSave(u); if (await this.checkEnd()) return; if ((u.out as string) !== '') continue; }
      await this.beginTurn(u);
      if (this.result) return;
      if (u.conds.paralizzato || u.conds.comandato) {
        await this.log(`${u.name} non può agire.`, u.side === 'party' ? 'male' : 'bene');
        if (u.conds.comandato) await this.drop(u, 'comandato');
        await this.endTurn(u); if (await this.checkEnd()) return; continue;
      }
      if (u.side === 'enemy') { await this.ai(u); await this.endTurn(u); if (await this.checkEnd()) return; continue; }
      return; // tocca al giocatore
    }
  }
  private async roundStart() {
    for (const u of this.units) if (u.delay > 0 && --u.delay === 0) { Object.assign(u, this.free(u)); await this.io.emit({ t: 'spawn', u }); }
    const g = this.enc.goal;
    if (g.type === 'libera' && this.round > g.rounds && this.units.some(u => u.id === g.enemy && u.out === '')) { await this.finish('sconfitta'); return; }
    if (g.type === 'resisti' && this.round > g.rounds) { await this.finish('vittoria'); return; }
    // la fuga non aspetta: dal nono round la pietra si apre accanto a chi resta indietro
    if (g.type === 'fuga' && this.round > 8 && this.units.filter(u => u.side === 'enemy' && this.alive(u)).length < 14) {
      const last = this.units.filter(u => u.side === 'party' && u.out === '').sort((a, b) => a.x - b.x)[0];
      if (last) { const u = this.addEnemy(this.enc.reinforce?.def ?? 'braccio_pozzo', last, `inseguitore_${this.round}`); u.init = -10; this.order.push(u); await this.io.emit({ t: 'spawn', u }); await this.log(`${u.name} si apre un varco accanto a ${last.name}.`, 'male'); }
    }
    const r = this.enc.reinforce;
    if (r && this.round > 1 && (this.round - 1) % r.every === 0 && this.spawned < r.max) {
      const spot = r.spots[this.spawned % r.spots.length]; this.spawned++;
      const u = this.addEnemy(r.def, spot, `rinforzo_${this.spawned}`);
      const x = die(this.s.rng, 20); u.init = x + mod(this.ability(u, 'des'));
      this.order.push(u); await this.io.emit({ t: 'spawn', u }); await this.log(`${u.name} emerge dalla pietra.`, 'male');
    }
  }
  private async beginTurn(u: Unit) {
    u.move = u.conds.afferrato ? 0 : u.speed; u.action = true; u.bonus = true; u.reaction = true; u.attacks = 0; u.bonusSpell = false; u.actionSpell = false;
    for (const c of ['schivata', 'disimpegno'] as CondId[]) if (u.conds[c]) await this.drop(u, c);
    for (const v of this.units) if (v.conds.esposto?.src === u.id) await this.drop(v, 'esposto');
    if (u.conds.prono && u.speed > 0 && u.side === 'enemy') { u.move = Math.floor(u.move / 2); await this.drop(u, 'prono'); }
    this.menace = false;
    await this.io.emit({ t: 'turn', u });
  }
  private async endTurn(u: Unit) {
    if (u.out !== '') return;
    if (u.conds.deriso) await this.drop(u, 'deriso');
    for (const [c, d] of Object.entries(u.conds) as [CondId, Cnd][]) if (d.saveDc && d.save) {
      if (c === 'spaventato' && d.src && !this.canSpotSource(u, d.src)) { /* il TS si ripete comunque a fine turno */ }
      if (await this.save(u, d.save, d.saveDc, `Liberarsi: ${COND_NAME[c]}`)) await this.drop(u, c);
    }
  }
  private canSpotSource(u: Unit, id: string) { const v = this.units.find(x => x.id === id); return !!v && this.level.sight(u, v); }

  // --- condizioni ---
  async put(u: Unit, c: CondId, d: Cnd = {}) {
    if (u.def?.condImmune?.includes(c)) { await this.log(`${u.name} è immune: ${COND_NAME[c]}.`, 'nota'); return false; }
    u.conds[c] = d; if (c === 'afferrato') u.move = 0;
    await this.io.emit({ t: 'cond', u, c, on: true }); return true;
  }
  async drop(u: Unit, c: CondId) { if (!u.conds[c]) return; delete u.conds[c]; await this.io.emit({ t: 'cond', u, c, on: false }); }
  async breakConc(u: Unit, why: string) {
    const k = u.conc; if (!k) return; u.conc = undefined;
    if (k.cond) for (const t of k.targets) { const v = this.units.find(x => x.id === t); if (v) await this.drop(v, k.cond); }
    if (this.darkness?.by === u.id) { this.darkness = undefined; await this.io.emit({ t: 'zone' }); }
    await this.log(`${u.name} perde la concentrazione (${why}).`, u.side === 'party' ? 'male' : 'bene');
  }
  private async concentrate(u: Unit, spell: string, cond: CondId | undefined, targets: string[]) { if (u.conc) await this.breakConc(u, 'nuovo incantesimo'); u.conc = { spell, cond, targets }; }

  // --- tiri ---
  private takePortent(side: 'party' | 'enemy'): number | undefined {
    const a = this.armedPortent; if (!a || (a.on === 'alleato') !== (side === 'party')) return;
    const v = this.units.find(u => u.hero === 'vala'); if (!v || !this.alive(v)) { this.armedPortent = undefined; return; }
    this.armedPortent = undefined;
    const i = this.s.heroes.vala.portent.indexOf(a.value); if (i < 0) return;
    this.s.heroes.vala.portent.splice(i, 1); this.portentTurn = `${this.round}/${this.turn}`;
    return a.value;
  }
  async save(u: Unit, a: Ability, dc: number, why: string): Promise<boolean> {
    const auto = u.conds.paralizzato && (a === 'for' || a === 'des');
    const m = this.saveBonus(u, a), p = auto ? undefined : this.takePortent(u.side);
    const r = auto ? { dice: [], kept: 0 } : d20(this.s.rng, 'normale', p);
    let total = r.kept + m; let extra: string | undefined;
    if (!auto && u.conds.benedetto) { const b = die(this.s.rng, 4); total += b; extra = `Benedizione +${b}`; }
    if (!auto && total < dc && u.conds.ispirato && total + 8 >= dc) { const b = die(this.s.rng, 8); total += b; extra = [extra, `Ispirazione +${b}`].filter(Boolean).join(', '); await this.drop(u, 'ispirato'); }
    const ok = !auto && total >= dc;
    logRoll(this.s, { event: this.enc.id, actor: u.name, kind: `TS ${ABILITY_NAME[a]} · ${why}`, dice: r.dice, sides: 20, mode: 'normale', mod: m, total, dc, success: ok, substitution: p !== undefined ? `Portento: ${p}` : undefined, extra });
    await this.io.emit({ t: 'roll', text: `${u.name} · TS ${ABILITY_NAME[a]}: ${auto ? 'fallimento automatico' : `${r.kept}${m >= 0 ? '+' : ''}${m}${extra ? ` (${extra})` : ''} = ${total}`} contro CD ${dc} → ${ok ? 'riuscito' : 'fallito'}${p !== undefined ? ' (Portento)' : ''}` });
    return ok;
  }
  attackMode(u: Unit, t: Unit, ranged: boolean): { mode: Mode; why: string[] } {
    let adv = false, dis = false; const why: string[] = [];
    const A = (x: string) => { adv = true; why.push(`+ ${x}`); }, D = (x: string) => { dis = true; why.push(`− ${x}`); };
    const near = cheb(u, t) <= 1;
    if (t.conds.paralizzato) A('bersaglio paralizzato');
    if (t.conds.prono) near ? A('bersaglio prono') : D('bersaglio prono a distanza');
    if (t.conds.esposto && (t.conds.esposto.src === u.id || this.units.find(x => x.id === t.conds.esposto!.src)?.side === u.side)) A('bersaglio distratto');
    if (t.conds.schivata && !t.conds.paralizzato) D('il bersaglio schiva');
    if (t.conds.protezione && (u.def?.note.includes('[aberrazione]') || u.def?.note.includes('[non-morto]'))) D('Protezione dal Male e dal Bene');
    if (u.conds.spaventato) D('spaventato'); if (u.conds.prono) D('prono'); if (u.conds.deriso) D('deriso');
    if (ranged && this.foes(u).some(f => cheb(f, u) <= 1 && !f.conds.paralizzato)) D('nemico adiacente');
    if (!this.sees(u, t)) D('non vede il bersaglio'); if (!this.sees(t, u)) A('attaccante non visto');
    return { mode: combineMode(adv, dis), why };
  }
  hitChance(u: Unit, t: Unit, bonus: number, ranged: boolean) { const cov = ranged ? this.level.cover(u, t, this.occ) : 0; const { mode, why } = this.attackMode(u, t, ranged); const p = Math.max(0.05, Math.min(0.95, winChance(bonus, this.ac(t) + cov, 'normale'))); return { p: mode === 'vantaggio' ? 1 - (1 - p) ** 2 : mode === 'svantaggio' ? p * p : p, mode, why, ac: this.ac(t) + cov }; }

  async damage(t: Unit, n: number, type: string, crit = false): Promise<number> {
    if (t.def?.immune?.includes(type)) n = 0; else if (t.def?.resist?.includes(type)) n = Math.floor(n / 2);
    if (t.out === 'morente' || t.out === 'stabile') { if (n > 0) { t.out = 'morente'; t.ds.f += crit ? 2 : 1; await this.log(`${t.name} subisce danni a 0 PF: ${t.ds.f} tiri contro la morte falliti.`, 'male'); if (t.ds.f >= 3) await this.die(t); } return n; }
    const ab = Math.min(t.temp, n); t.temp -= ab; const real = n - ab, over = real - t.hp;
    t.hp = Math.max(0, t.hp - real);
    await this.io.emit({ t: 'damage', u: t, n, type });
    if (t.hp <= 0) {
      if (t.side === 'enemy') { const human = !!t.def!.note.includes('[umano]'); t.out = 'morto'; if (human && !this.nonLethal) { this.summary.slain++; this.s.flags[this.enc.id === 'corona' ? 'corona_uccisi' : 'soldati_uccisi'] = true; this.s.flags[`ucciso_${t.def!.id}`] = true; } await this.breakConc(t, 'abbattuto'); await this.releaseBy(t); await this.io.emit({ t: 'out', u: t }); await this.log(`${t.name} ${human ? (this.nonLethal ? 'perde i sensi' : 'muore') : 'si dissolve'}.`, 'bene'); await this.morale(); }
      else {
        await this.breakConc(t, 'a 0 PF'); this.summary.downed.push(t.id);
        if (!this.enc.nonLethal && over >= t.maxHp) await this.die(t);
        else { t.out = 'morente'; t.ds = { s: 0, f: 0 }; t.conds = {}; await this.io.emit({ t: 'down', u: t }); await this.log(`${t.name} cade a 0 PF.`, 'male'); }
      }
    } else if (t.def?.yieldAt && t.hp <= t.def.yieldAt) {
      t.out = 'arreso'; this.summary.surrendered++; await this.breakConc(t, 'resa'); await this.releaseBy(t); await this.io.emit({ t: 'out', u: t }); await this.log(`${t.name} abbassa le mani.`, 'bene'); await this.morale();
    } else if (t.conc && n > 0) {
      const dc = Math.max(10, Math.floor(n / 2));
      if (!(await this.save(t, 'cos', dc, 'Concentrazione'))) await this.breakConc(t, 'ferita');
    }
    return n;
  }
  private async releaseBy(src: Unit) { for (const v of this.units) if (v.conds.afferrato?.src === src.id) { await this.drop(v, 'afferrato'); } }
  private async die(t: Unit) { t.out = 'morto'; t.hp = 0; this.summary.dead.push(t.id); await this.io.emit({ t: 'out', u: t }); await this.log(`${t.name} è morto.`, 'male'); }
  private async deathSave(u: Unit) {
    if (this.enc.nonLethal) return;
    const r = die(this.s.rng, 20);
    if (r === 20) { u.out = ''; u.hp = 1; await this.log(`${u.name}: 20 naturale. Riapre gli occhi con 1 PF.`, 'bene'); await this.io.emit({ t: 'heal', u, n: 1 }); }
    else { if (r >= 10) u.ds.s++; else u.ds.f += r === 1 ? 2 : 1; await this.log(`${u.name} · tiro contro la morte ${r}: ${u.ds.s} successi, ${u.ds.f} fallimenti.`, r >= 10 ? 'nota' : 'male'); if (u.ds.f >= 3) await this.die(u); else if (u.ds.s >= 3) { u.out = 'stabile'; await this.log(`${u.name} è stabile.`, 'bene'); } }
    logRoll(this.s, { event: this.enc.id, actor: u.name, kind: 'Tiro salvezza contro la morte', dice: [r], sides: 20, mode: 'normale', mod: 0, total: r, dc: 10, success: r >= 10 });
  }
  async heal(t: Unit, n: number) { if (t.out === 'morto') return; const b = t.hp; t.hp = Math.min(t.maxHp, t.hp + n); if (t.hp > 0 && (t.out === 'morente' || t.out === 'stabile')) { t.out = ''; t.ds = { s: 0, f: 0 }; await this.put(t, 'prono'); t.move = 0; } await this.io.emit({ t: 'heal', u: t, n: t.hp - b }); }

  private async strike(u: Unit, t: Unit, atk: { name: string; bonus: number; dmg: string; type: string; ranged: boolean; rider?: string }, opp = false): Promise<boolean> {
    const { mode } = this.attackMode(u, t, atk.ranged);
    const cover = atk.ranged ? this.level.cover(u, t, this.occ) : 0;
    const p = this.takePortent(u.side), r = d20(this.s.rng, mode, p);
    let total = r.kept + atk.bonus; const extra: string[] = [];
    const nat = r.kept, auto = nat === 20, miss = nat === 1; let ac = this.ac(t) + cover;
    const H = u.hero ? this.s.heroes[u.hero] : undefined;
    if (u.conds.benedetto) { const b = die(this.s.rng, 4); total += b; extra.push(`Benedizione +${b}`); }
    const beats = () => auto || (!miss && total >= ac);
    if (!beats() && !miss && H) {
      const need = ac - total; const opts: ReactOption[] = [];
      if (u.hero === 'aldren' && H.resources.superiorita > 0 && need <= 8) opts.push({ id: 'precisione', label: `Attacco di Precisione (+1d8, restano ${H.resources.superiorita} dadi)` });
      if (u.hero === 'myros' && H.resources.incanalare > 0 && need <= 10) opts.push({ id: 'guidato', label: 'Colpo Guidato (+10, Incanalare Divinità)' });
      if (u.conds.ispirato && need <= 8) opts.push({ id: 'ispirazione', label: 'Usa Ispirazione Bardica (+1d8)' });
      const c = opts.length ? await this.io.react(u, 'Il colpo sta per mancare', `${atk.name}: ${total}, non basta.`, opts) : null;
      if (c === 'precisione') { H.resources.superiorita--; const b = die(this.s.rng, 8); total += b; extra.push(`Precisione +${b}`); }
      if (c === 'guidato') { H.resources.incanalare--; total += 10; extra.push('Colpo Guidato +10'); }
      if (c === 'ispirazione') { const b = die(this.s.rng, 8); total += b; extra.push(`Ispirazione +${b}`); await this.drop(u, 'ispirato'); }
    }
    if (beats() && !auto && u.side === 'enemy') {
      const j = this.units.find(x => x.hero === 'jhoren' && this.alive(x) && x.reaction && !x.conds.paralizzato);
      if (j && this.s.heroes.jhoren.resources.ispirazione > 0 && total - ac < 8 && cheb(j, u) <= 12 && this.sees(j, u) && !u.def?.condImmune?.includes('affascinato' as CondId)) {
        const c = await this.io.react(j, 'Parole Taglienti', `${u.name} sta per colpire ${t.name} (${total} contro CA ${ac}).`, [{ id: 'si', label: `Sottrai 1d8 (restano ${this.s.heroes.jhoren.resources.ispirazione})` }]);
        if (c === 'si') { j.reaction = false; this.s.heroes.jhoren.resources.ispirazione--; const b = die(this.s.rng, 8); total -= b; extra.push(`Parole Taglienti −${b}`); }
      }
    }
    const hit = beats(), crit = hit && (auto || (!!t.conds.paralizzato && cheb(u, t) <= 1));
    if (t.conds.esposto) await this.drop(t, 'esposto');
    if (u.conds.deriso) await this.drop(u, 'deriso');
    logRoll(this.s, { event: this.enc.id, actor: u.name, kind: `${opp ? 'Attacco di opportunità' : 'Attacco'} · ${atk.name} → ${t.name}`, dice: r.dice, sides: 20, mode, mod: atk.bonus, total, dc: ac, success: hit, substitution: p !== undefined ? `Portento: ${p}` : undefined, extra: extra.join(', ') || undefined, effect: crit ? 'Critico' : undefined });
    await this.io.emit({ t: 'roll', text: `${u.name} → ${t.name}: ${r.dice.join('/')}${atk.bonus >= 0 ? '+' : ''}${atk.bonus}${extra.length ? ` (${extra.join(', ')})` : ''} = ${total} contro CA ${ac}${mode !== 'normale' ? ` · ${mode}` : ''} → ${crit ? 'CRITICO' : hit ? 'colpito' : 'mancato'}` });
    await this.io.emit({ t: 'attack', u, target: t, hit, crit, ranged: atk.ranged, name: atk.name });
    if (!hit) return false;
    const d = rollDice(this.s.rng, atk.dmg, crit); let dmg = d.total; const parts = [`${d.rolls.join('+')}${d.bonus ? (d.bonus > 0 ? '+' : '') + d.bonus : ''}`];
    let after: (() => Promise<void>) | undefined;
    if (H && u.hero === 'aldren' && this.menace && H.resources.superiorita > 0) {
      H.resources.superiorita--; this.menace = false; const b = rollDice(this.s.rng, '1d8', crit).total; dmg += b; parts.push(`Minaccioso ${b}`);
      after = async () => { if (t.out === '' && !(await this.save(t, 'sag', 8 + 3 + mod(this.D('aldren').abilities.for), 'Attacco Minaccioso'))) await this.put(t, 'spaventato', { src: u.id, turns: 1 }); };
    }
    let extraDmg: { n: number; type: string } | undefined;
    if (H && u.hero === 'myros' && !atk.ranged) {
      const lv = [1, 2].filter(l => H.slots[l - 1] > 0);
      if (lv.length) {
        const c = await this.io.react(u, crit ? 'Colpo critico!' : 'Colpo a segno', 'Punizione Divina: consumare uno slot per danni radiosi?', lv.map(l => ({ id: String(l), label: `Slot di ${l}° (+${l + 1}d8 radiosi · restano ${H.slots[l - 1]})` })));
        if (c) { H.slots[+c - 1]--; extraDmg = { n: rollDice(this.s.rng, `${+c + 1}d8`, crit).total, type: 'radiosi' }; parts.push(`Punizione ${extraDmg.n}`); }
      }
      if (u.conds.colpo_iracondo) { const b = rollDice(this.s.rng, '1d6', crit).total; parts.push(`Iracondo ${b} psichici`); await this.drop(u, 'colpo_iracondo'); const old = extraDmg; const psy = t.def?.immune?.includes('psichici') ? 0 : b; if (old) old.n += psy; else extraDmg = { n: psy, type: 'psichici' }; if (!(await this.save(t, 'sag', spellDc(HERO.myros, H.level), 'Colpo Iracondo'))) { if (await this.put(t, 'spaventato', { src: u.id, saveDc: spellDc(HERO.myros, H.level), save: 'sag' }) && u.conc) { u.conc.cond = 'spaventato'; u.conc.targets = [t.id]; } } }
    }
    if (t.hero === 'aldren' && t.reaction && !atk.ranged && this.s.heroes.aldren.resources.superiorita > 0 && this.alive(t) && !t.conds.paralizzato) {
      const c = await this.io.react(t, 'Parata', `${u.name} infligge ${dmg} danni ad Aldren.`, [{ id: 'si', label: `Para (−1d8−1, restano ${this.s.heroes.aldren.resources.superiorita})` }]);
      if (c) { t.reaction = false; this.s.heroes.aldren.resources.superiorita--; const b = die(this.s.rng, 8) + 1; dmg = Math.max(0, dmg - b); parts.push(`Parata −${b}`); }
    }
    logRoll(this.s, { event: this.enc.id, actor: u.name, kind: `Danni · ${atk.name}`, dice: d.rolls, sides: Number(/d(\d+)/.exec(atk.dmg)?.[1] ?? 1), mode: 'normale', mod: d.bonus, total: dmg + (extraDmg?.n ?? 0), extra: parts.slice(1).join(', ') || undefined, effect: atk.type });
    await this.log(`${u.name} colpisce ${t.name}: ${dmg} danni ${atk.type}${extraDmg ? ` + ${extraDmg.n} ${extraDmg.type}` : ''}.`, u.side === 'party' ? 'bene' : 'male');
    await this.damage(t, dmg, atk.type, crit);
    if (extraDmg && t.out === '') await this.damage(t, extraDmg.n, extraDmg.type);
    if (after) await after();
    if (atk.rider && t.out === '') {
      const [kind, dc] = atk.rider.split(':');
      if (kind === 'afferra' && !t.conds.afferrato && !(await this.save(t, 'for', +dc, 'Presa'))) { await this.put(t, 'afferrato', { src: u.id }); await this.log(`${t.name} è afferrato.`, 'male'); }
      if (kind === 'psichici') { const n = rollDice(this.s.rng, '1d6').total; const ok = await this.save(t, 'sag', +dc, atk.name); await this.damage(t, ok ? Math.floor(n / 2) : n, 'psichici'); }
      if (kind === 'terrore' && !(await this.save(t, 'sag', +dc, 'Terrore'))) await this.put(t, 'spaventato', { src: u.id, saveDc: +dc, save: 'sag' });
    }
    return true;
  }

  // --- movimento ---
  /** Chi è a terra non fa da muro: si scavalca, come terreno difficile, ma non ci si può fermare sopra. */
  private fallen = (x: number, z: number) => { const u = this.at(x, z); return !!u && (u.out === 'morente' || u.out === 'stabile'); };
  private wall = (x: number, z: number) => this.occ(x, z) && !this.fallen(x, z);
  private reachAll(u: Unit) { return this.level.reach(u, u.move, this.wall, this.fallen); }
  reachable(u = this.cur) { const r = this.reachAll(u); for (const o of this.units) { const i = this.level.idx(o.x, o.z); if (o !== u && this.occ(o.x, o.z)) r.delete(i); } return r; }
  pathTo(u: Unit, x: number, z: number): P[] | null {
    const r = this.reachAll(u); let i = this.level.idx(x, z); if (!r.has(i) || (this.occ(x, z) && !(x === u.x && z === u.z))) return null;
    const out: P[] = []; while (i !== -1) { out.push({ x: i % this.level.w, z: Math.floor(i / this.level.w) }); i = r.get(i)!.prev; }
    return out.reverse();
  }
  private approachesFear(u: Unit, a: P, b: P) { const src = u.conds.spaventato?.src; const f = src && this.units.find(x => x.id === src); return f && this.alive(f) ? Math.hypot(b.x - f.x, b.z - f.z) < Math.hypot(a.x - f.x, a.z - f.z) - 0.01 : false; }
  async walk(u: Unit, path: P[], free = false): Promise<void> {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], hop: P[] = [a]; let b = path[i], cost = 0, ok = true;
      for (;; b = path[++i]) { const p = hop[hop.length - 1], over = this.fallen(b.x, b.z); cost += (over || this.level.difficult(b.x, b.z) ? 2 : 1) * (u.conds.prono ? 2 : 1); ok &&= this.level.canStep(p.x, p.z, b.x, b.z); hop.push(b); if (!over || i + 1 >= path.length) break; }
      if (!free && u.move < cost) return;
      if (!ok || this.occ(b.x, b.z)) return;
      if (!free && this.approachesFear(u, a, b)) { await this.log(`${u.name} non riesce ad avvicinarsi a ciò che teme.`, 'nota'); return; }
      if (!u.conds.disimpegno) for (const f of this.foes(u)) {
        const reach = f.hero ? 1 : Math.max(1, ...f.def!.attacks.filter(x => !x.range).map(x => x.reach ?? 1));
        if (cheb(f, a) <= reach && cheb(f, b) > reach && f.reaction && !f.conds.paralizzato && !f.conds.comandato && this.sees(f, u)) { await this.opportunity(f, u); if (u.out !== '' || u.conds.afferrato) return; }
      }
      if (!free) u.move -= cost;
      u.x = b.x; u.z = b.z;
      await this.io.emit({ t: 'move', u, path: hop, forced: free });
      if (u.side === 'party' && this.enc.goal.type === 'fuga' && this.inGoal(u)) { u.out = 'fuggito'; await this.io.emit({ t: 'out', u }); await this.log(`${u.name} è in salvo.`, 'bene'); return; }
    }
  }
  inGoal(p: P) { const g = this.enc.goal; return g.type === 'fuga' && p.x >= g.cells.x && p.x < g.cells.x + g.cells.w && p.z >= g.cells.z && p.z < g.cells.z + g.cells.h; }
  private async opportunity(f: Unit, u: Unit) {
    if (f.hero) { const w = this.weapon(f, false); if (!w) return; const c = await this.io.react(f, 'Attacco di opportunità', `${u.name} si allontana da ${f.name}.`, [{ id: 'si', label: `Colpisci con ${w.name}` }]); if (!c) return; f.reaction = false; await this.strike(f, u, w, true); }
    else { const a = f.def!.attacks.find(x => !x.range); if (!a) return; f.reaction = false; await this.strike(f, u, { ...a, ranged: false }, true); }
  }
  weapon(u: Unit, ranged: boolean) {
    const F = mod(this.D('aldren').abilities.for);
    const W: Record<string, [string, number, string, string, boolean][]> = {
      aldren: [['Spada lunga (due mani)', 3 + F, `1d10+${F}`, 'taglienti', false]], myros: [['Spada lunga', 6, '1d8+3', 'taglienti', false]],
      vala: [['Bastone di legno vivo', 2, '1d6-1', 'contundenti', false]], jhoren: [['Pugnale', 5, '1d4+2', 'perforanti', false], ['Pugnale lanciato', 5, '1d4+2', 'perforanti', true]],
    };
    const w = W[u.hero!]?.find(x => x[4] === ranged); return w ? { name: w[0], bonus: w[1], dmg: w[2], type: w[3], ranged } : undefined;
  }

  // --- azioni del giocatore ---
  private slot(u: Unit, min: number): number { const s = this.s.heroes[u.hero!].slots; for (let l = min; l <= s.length; l++) if (s[l - 1] > 0) return l; return 0; }
  actions(u = this.cur): ActionView[] {
    if (!u?.hero || u.out !== '') return [];
    const h = this.s.heroes[u.hero], d0 = this.D(u.hero), r = h.resources, out: ActionView[] = [];
    const add = (id: string, label: string, cost: ActionView['cost'], target: TargetMode, range: number, help: string, ok: string | true = true, slot?: number) => {
      let reason = ok === true ? undefined : ok;
      if (!reason && cost === 'azione' && !u.action) reason = 'Azione già usata.';
      if (!reason && cost === 'bonus' && !u.bonus) reason = 'Azione bonus già usata.';
      out.push({ id, label, cost, target, range, help, enabled: !reason, reason, slot });
    };
    const spell = (id: string, label: string, lv: number, cost: 'azione' | 'bonus', target: TargetMode, range: number, help: string, extra: string | true = true) => {
      const s = this.slot(u, lv); let ok: string | true = extra;
      if (ok === true && !s) ok = `Nessuno slot di ${lv}° o superiore.`;
      // regola 2014: con un incantesimo bonus, nel turno resta solo un trucchetto da un'azione
      if (ok === true && cost === 'azione' && u.bonusSpell) ok = 'Hai già lanciato un incantesimo con l’azione bonus.';
      if (ok === true && cost === 'bonus' && u.actionSpell) ok = 'Hai già lanciato un incantesimo di livello in questo turno.';
      add(id, `${label}${s ? ` · slot ${s}°` : ''}`, cost, target, range, help, ok, s);
    };
    const w = this.weapon(u, false)!;
    const more = u.attacks > 0;
    out.push({ id: 'attacca', label: more ? `Attacca ancora (${u.attacks})` : w.name, cost: 'azione', target: 'nemico', range: 1, enabled: u.action || more, reason: u.action || more ? undefined : 'Azione già usata.', help: `+${w.bonus} a colpire, ${w.dmg} danni ${w.type}.${u.hero === 'aldren' || u.hero === 'myros' ? ' Due attacchi per azione.' : ''}` });
    const w2 = this.weapon(u, true); if (w2) add('lancia', w2.name, 'azione', 'nemico', 4, `+${w2.bonus}, ${w2.dmg}. Gittata ${meters(4)}.`);
    if (u.hero === 'aldren') {
      add('minaccioso', `Attacco Minaccioso${this.menace ? ' (pronto)' : ''}`, 'libera', 'nessuno', 0, `Il prossimo colpo a segno spende un dado di superiorità (${r.superiorita}): +1d8 e TS Saggezza CD ${11 + mod(d0.abilities.for)} o spaventato.`, r.superiorita > 0 ? true : 'Dadi di superiorità esauriti.');
      add('recupera', 'Recuperare Energie', 'bonus', 'nessuno', 0, `Recupera 1d10+${h.level} PF.`, r.recuperare > 0 ? (u.hp < u.maxHp ? true : 'Sei già in forze.') : 'Già usato: serve un riposo.');
      add('impeto', 'Azione Impetuosa', 'libera', 'nessuno', 0, 'Ottieni un’altra azione in questo turno.', r.impeto > 0 ? (u.action ? 'Usa prima la tua azione.' : true) : 'Già usata: serve un riposo.');
    }
    if (u.hero === 'myros') {
      add('imposizione', `Imposizione delle Mani (${r.imposizione} PF)`, 'azione', 'alleato', 1, 'Cura attingendo alla riserva.', r.imposizione > 0 ? true : 'Riserva esaurita.');
      add('presenza', 'Presenza Conquistatrice', 'azione', 'nessuno', 6, `Nemici entro ${meters(6)}: TS Saggezza CD 14 o spaventati.`, r.incanalare > 0 ? true : 'Incanalare Divinità già usato.');
      spell('scudo_fede', 'Scudo della Fede', 1, 'bonus', 'alleato', 12, 'Concentrazione. +2 alla CA.');
      spell('colpo_iracondo', 'Colpo Iracondo', 1, 'bonus', 'nessuno', 0, 'Concentrazione. Prossimo colpo +1d6 psichici, TS Saggezza o spaventato.');
      spell('comando', 'Comando: «Fermo»', 1, 'azione', 'nemico', 12, 'TS Saggezza CD 14 o perde il prossimo turno. Serve che comprenda.');
      spell('blocca_persona', 'Blocca Persona', 2, 'azione', 'nemico', 12, 'Concentrazione. Solo umanoidi: TS Saggezza o paralizzato.');
    }
    if (u.hero === 'vala') {
      add('illusione', 'Illusione Minore', 'azione', 'nemico', 6, 'Trucchetto. Il bersaglio prova Indagare CD 14: se fallisce, il prossimo attacco di un alleato ha vantaggio.');
      spell('armatura_magica', 'Armatura Magica', 1, 'azione', 'alleato', 1, 'CA 13 + Destrezza a chi non porta armatura.', u.conds.armatura_magica ? 'Già attiva.' : true);
      spell('passo_velato', 'Passo Velato', 2, 'bonus', 'cella', 6, `Teletrasporto fino a ${meters(6)} in un punto visibile.`);
      spell('protezione', 'Protezione dal Male e dal Bene', 1, 'azione', 'alleato', 1, 'Concentrazione. Aberrazioni e non morti hanno svantaggio contro il bersaglio.');
      spell('oscurita', 'Oscurità', 2, 'azione', 'cella', 12, 'Concentrazione. Raggio 4,5 m: chi è dentro non vede e non è visto, niente attacchi di opportunità.');
      const used = this.portentTurn === `${this.round}/${this.turn}`;
      h.portent.forEach((v, i) => { for (const on of ['alleato', 'nemico'] as const) add(`portento_${on}_${i}`, `Portento ${v} → prossimo tiro ${on}`, 'libera', 'nessuno', 0, 'Dichiarato prima del tiro: sostituisce il d20 di un attacco o tiro salvezza.', used ? 'Un solo Portento per turno.' : this.armedPortent?.index === i && this.armedPortent.on === on ? 'Già dichiarato.' : true); });
    }
    if (u.hero === 'jhoren') {
      add('beffa', 'Beffa Crudele', 'azione', 'nemico', 12, 'Trucchetto. TS Saggezza CD 13: 2d4 psichici e svantaggio al prossimo attacco.');
      spell('sussurri', 'Sussurri Dissonanti', 1, 'azione', 'nemico', 12, 'TS Saggezza CD 13: 3d6 psichici e fugge; metà se riesce.');
      if (this.s.flags.sa_benedizione && h.level >= 6) spell('benedizione', 'Benedizione', 1, 'azione', 'nessuno', 0, 'Concentrazione. Fino a tre alleati entro 9 m: +1d4 ad attacchi e tiri salvezza. L’ha imparata da Myros.');
      spell('parola_guaritrice', 'Parola Guaritrice', 1, 'bonus', 'alleato', 12, 'Cura 1d4+2 a distanza, anche a chi è a terra.');
      add('ispira', `Ispirazione Bardica (${r.ispirazione})`, 'bonus', 'alleato', 12, 'Un alleato riceve 1d8 da usare in un tiro che sta per fallire.', r.ispirazione > 0 ? true : 'Usi esauriti.');
    }
    for (const sp of this.enc.special ?? []) if ((!sp.actor || sp.actor === u.hero) && (this.special[sp.id] ?? 0) < sp.need && (!sp.at || cheb(u, sp.at) <= 1)) add(`speciale_${sp.id}`, `${sp.label}${sp.need > 1 ? ` (${this.special[sp.id] ?? 0}/${sp.need})` : ''}`, 'azione', 'nessuno', 0, sp.hint);
    if (this.units.some(x => x.def?.note.includes('[umano]'))) add('non_letale', `Colpi non letali: ${this.nonLethal ? 'sì' : 'no'}`, 'libera', 'nessuno', 0, 'In mischia, chi scende a 0 PF perde i sensi invece di morire.');
    if (u.conds.afferrato) add('divincola', 'Divincolarsi', 'azione', 'nessuno', 0, 'Atletica o Acrobazia CD 13 per liberarsi dalla presa.');
    if (u.conds.prono) add('alzati', 'Rialzarsi', 'libera', 'nessuno', 0, 'Costa metà del movimento.', u.move >= Math.floor(u.speed / 2) && u.speed > 0 && !u.conds.afferrato ? true : 'Movimento insufficiente.');
    if (this.units.some(x => x.side === 'party' && x.out === 'morente' && cheb(x, u) <= 1)) add('stabilizza', 'Stabilizzare', 'azione', 'alleato', 1, 'Medicina CD 10 su chi è a 0 PF.');
    add('scatta', 'Scattare', 'azione', 'nessuno', 0, 'Raddoppia il movimento del turno.');
    add('schiva', 'Schivare', 'azione', 'nessuno', 0, 'Gli attacchi contro di te hanno svantaggio fino al tuo prossimo turno.');
    add('disimpegno', 'Disimpegnarsi', 'azione', 'nessuno', 0, 'Il movimento non provoca attacchi di opportunità.');
    add('aiuta', 'Aiutare', 'azione', 'nemico', 1, 'Distrai un nemico adiacente: il prossimo attacco alleato ha vantaggio.');
    return out;
  }
  /** Bersagli validi, con linea di vista e portata reali. */
  targets(id: string, u = this.cur): Unit[] {
    const a = this.actions(u).find(x => x.id === id); if (!a?.enabled) return [];
    if (a.target === 'nemico') return this.foes(u).filter(t => cheb(u, t) <= a.range && (a.range <= 1 ? Math.abs(this.level.hAt(u.x, u.z) - this.level.hAt(t.x, t.z)) < 1.6 : true) && this.level.sight(u, t) && (['attacca', 'lancia', 'aiuta'].includes(id) || this.sees(u, t)));
    if (a.target === 'alleato') return this.units.filter(t => t.side === 'party' && t.out !== 'morto' && t.out !== 'fuggito' && (t === u || (cheb(u, t) <= a.range && this.level.sight(u, t))) && (id !== 'stabilizza' || t.out === 'morente') && (id !== 'ispira' || t !== u) && (id !== 'imposizione' || t.hp < t.maxHp) && (id !== 'parola_guaritrice' || t.hp < t.maxHp) && (id !== 'armatura_magica' || t.hero === 'vala' || t.hero === 'jhoren'));
    return [];
  }
  cellOk(id: string, x: number, z: number, u = this.cur) { const a = this.actions(u).find(q => q.id === id); return !!a?.enabled && a.target === 'cella' && cheb(u, { x, z }) <= a.range && !this.level.blocked(x, z) && this.level.sight(u, { x, z }) && (id !== 'passo_velato' || (!this.occ(x, z) && !this.inDark({ x, z }) && !this.inDark(u))); }

  async moveTo(x: number, z: number) { const u = this.cur; if (u.side !== 'party' || this.result) return; const p = this.pathTo(u, x, z); if (p) { await this.walk(u, p); await this.after(); } }
  private async after() { if (this.result) return; if (await this.checkEnd()) return; if (this.cur.out !== '') await this.next(); }

  async act(id: string, target?: Unit | P): Promise<boolean> {
    const u = this.cur, a = this.actions(u).find(x => x.id === id);
    if (!a?.enabled || this.result) return false;
    const t = target as Unit;
    if ((a.target === 'nemico' || a.target === 'alleato') && !this.targets(id).includes(t)) return false;
    if (a.target === 'cella' && (!target || !this.cellOk(id, target.x, target.z))) return false;
    const h = this.s.heroes[u.hero!], d = this.D(u.hero!), dc = d.spellAbility ? spellDc(d, h.level) : 0;
    if (id === 'attacca') { if (u.attacks > 0) u.attacks--; else { u.action = false; u.attacks = u.hero === 'aldren' || u.hero === 'myros' ? 1 : 0; } }
    else if (a.cost === 'azione') { u.action = false; u.attacks = 0; } else if (a.cost === 'bonus') u.bonus = false;
    if (a.slot) { h.slots[a.slot - 1]--; if (a.cost === 'bonus') u.bonusSpell = true; else u.actionSpell = true; await this.io.emit({ t: 'spell', u, spell: id, target: a.target === 'cella' ? undefined : t, cell: a.target === 'cella' ? (target as P) : undefined }); await this.log(`${u.name} lancia ${a.label.split(' · ')[0]}.`, 'nota'); }
    switch (id) {
      case 'attacca': await this.strike(u, t, this.weapon(u, false)!); break;
      case 'lancia': await this.strike(u, t, this.weapon(u, true)!); break;
      case 'minaccioso': this.menace = !this.menace; break;
      case 'non_letale': this.nonLethal = !this.nonLethal; break;
      case 'recupera': h.resources.recuperare--; await this.heal(u, rollDice(this.s.rng, `1d10+${h.level}`).total); break;
      case 'impeto': h.resources.impeto--; u.action = true; await this.log(`${u.name}: Azione Impetuosa.`, 'bene'); break;
      case 'imposizione': { const n = Math.min(h.resources.imposizione, t.maxHp - t.hp); h.resources.imposizione -= n; await this.io.emit({ t: 'spell', u, spell: id, target: t }); await this.heal(t, n); break; }
      case 'presenza': h.resources.incanalare--; await this.io.emit({ t: 'spell', u, spell: id }); for (const f of this.foes(u)) if (cheb(u, f) <= 6 && this.sees(f, u) && !(await this.save(f, 'sag', dc, 'Presenza Conquistatrice'))) await this.put(f, 'spaventato', { src: u.id, saveDc: dc, save: 'sag' }); break;
      case 'scudo_fede': await this.concentrate(u, id, 'scudo_fede', [t.id]); await this.put(t, 'scudo_fede'); break;
      case 'colpo_iracondo': await this.concentrate(u, id, 'colpo_iracondo', [u.id]); await this.put(u, 'colpo_iracondo'); break;
      case 'comando': if (t.def!.note.includes('[non comprende]')) await this.log(`${t.name} non comprende l’ordine.`, 'nota'); else if (!(await this.save(t, 'sag', dc, 'Comando'))) await this.put(t, 'comandato'); break;
      case 'blocca_persona': if (!t.def!.note.includes('[umano]')) await this.log(`${t.name} non è un umanoide: l’incantesimo non trova presa.`, 'nota'); else { await this.concentrate(u, id, 'paralizzato', [t.id]); if (await this.save(t, 'sag', dc, 'Blocca Persona')) await this.breakConc(u, 'il bersaglio resiste'); else await this.put(t, 'paralizzato', { saveDc: dc, save: 'sag', src: u.id }); } break;
      case 'illusione': { await this.io.emit({ t: 'spell', u, spell: id, target: t }); const m = mod(this.ability(t, 'int')), r = die(this.s.rng, 20); const ok = r + m >= dc; logRoll(this.s, { event: this.enc.id, actor: t.name, kind: 'Indagare · Illusione Minore', dice: [r], sides: 20, mode: 'normale', mod: m, total: r + m, dc, success: ok }); if (ok) await this.log(`${t.name} non si lascia ingannare.`, 'nota'); else await this.put(t, 'esposto', { src: u.id }); break; }
      case 'armatura_magica': await this.put(t, 'armatura_magica'); if (!this.s.heroes[t.hero!].effects.includes('armatura_magica')) this.s.heroes[t.hero!].effects.push('armatura_magica'); break;
      case 'passo_velato': if (u.conds.afferrato) await this.drop(u, 'afferrato'); u.x = target!.x; u.z = target!.z; await this.io.emit({ t: 'move', u, path: [u, u], forced: true }); break;
      case 'protezione': await this.concentrate(u, id, 'protezione', [t.id]); await this.put(t, 'protezione'); break;
      case 'oscurita': await this.concentrate(u, id, undefined, []); this.darkness = { x: target!.x, z: target!.z, r: 3, by: u.id }; await this.io.emit({ t: 'zone' }); break;
      case 'beffa': case 'sussurri': {
        if (id === 'beffa') await this.io.emit({ t: 'spell', u, spell: id, target: t });
        const ok = await this.save(t, 'sag', dc, a.label.split(' · ')[0]);
        const r = rollDice(this.s.rng, id === 'beffa' ? '2d4' : `${2 + a.slot!}d6`);
        logRoll(this.s, { event: this.enc.id, actor: u.name, kind: `Danni · ${a.label.split(' · ')[0]}`, dice: r.rolls, sides: id === 'beffa' ? 4 : 6, mode: 'normale', mod: 0, total: r.total, effect: ok ? (id === 'beffa' ? 'nessun danno' : 'dimezzati') : 'psichici' });
        const n = ok ? (id === 'beffa' ? 0 : Math.floor(r.total / 2)) : r.total; if (n) await this.damage(t, n, 'psichici');
        if (!ok && t.out === '') { if (id === 'beffa') await this.put(t, 'deriso'); else if (t.reaction && t.speed > 0) { t.reaction = false; await this.flee(t, u); } } break;
      }
      case 'benedizione': { const ts = this.allies(u).filter(x => cheb(x, u) <= 6).sort((p, q) => Number(q.hero === 'aldren' || q.hero === 'myros') - Number(p.hero === 'aldren' || p.hero === 'myros')).slice(0, 2 + a.slot!); await this.concentrate(u, id, 'benedetto', ts.map(x => x.id)); for (const x of ts) await this.put(x, 'benedetto'); break; }
      case 'parola_guaritrice': await this.heal(t, rollDice(this.s.rng, `${a.slot}d4+2`).total); break;
      case 'ispira': h.resources.ispirazione--; await this.put(t, 'ispirato'); break;
      case 'divincola': { const m = Math.max(skillMod(d, h.level, 'atletica'), skillMod(d, h.level, 'acrobazia')); if (await this.check(u, 'Divincolarsi', m, 13)) { await this.drop(u, 'afferrato'); u.move = u.speed; } break; }
      case 'alzati': u.move -= Math.floor(u.speed / 2); await this.drop(u, 'prono'); break;
      case 'stabilizza': if (await this.check(u, 'Medicina', skillMod(d, h.level, 'medicina'), 10)) { t.out = 'stabile'; await this.log(`${t.name} è stabile.`, 'bene'); } break;
      case 'scatta': u.move += u.conds.afferrato ? 0 : u.speed; await this.log(`${u.name} scatta.`); break;
      case 'schiva': await this.put(u, 'schivata'); break;
      case 'disimpegno': await this.put(u, 'disimpegno'); break;
      case 'aiuta': await this.put(t, 'esposto', { src: u.id }); break;
      default:
        if (id.startsWith('portento_')) { const [, on, i] = id.split('_'); this.armedPortent = { value: h.portent[+i], index: +i, on: on as 'alleato' }; await this.log(`Vala ha già visto questo istante: ${h.portent[+i]}.`, 'nota'); }
        else if (id.startsWith('speciale_')) {
          const sp = this.enc.special!.find(x => `speciale_${x.id}` === id)!;
          const m = sp.save ? this.saveBonus(u, sp.save) : skillMod(d, h.level, sp.skill as Skill);
          if (await this.check(u, `${sp.label} · ${sp.save ? `TS ${ABILITY_NAME[sp.save]}` : SKILL_NAME[sp.skill as Skill]}`, m, sp.dc)) { this.special[sp.id] = (this.special[sp.id] ?? 0) + 1; if (this.enc.specialAll ? this.enc.special!.every(x => (this.special[x.id] ?? 0) >= x.need) : this.special[sp.id] >= sp.need) { await this.finish('speciale'); return true; } }
        }
    }
    await this.after();
    return true;
  }
  private async check(u: Unit, kind: string, m: number, dc: number) {
    const p = this.takePortent('party'), r = d20(this.s.rng, 'normale', p), ok = r.kept + m >= dc;
    logRoll(this.s, { event: this.enc.id, actor: u.name, kind, dice: r.dice, sides: 20, mode: 'normale', mod: m, total: r.kept + m, dc, success: ok, substitution: p !== undefined ? `Portento: ${p}` : undefined });
    await this.io.emit({ t: 'roll', text: `${u.name} · ${kind}: ${r.kept}${m >= 0 ? '+' : ''}${m} = ${r.kept + m} contro CD ${dc} → ${ok ? 'riuscita' : 'fallita'}` });
    return ok;
  }
  private async flee(t: Unit, from: Unit) {
    t.move = t.conds.afferrato ? 0 : t.speed; const r = this.reachable(t); let best = this.level.idx(t.x, t.z), bd = cheb(t, from);
    for (const i of r.keys()) { const c = { x: i % this.level.w, z: Math.floor(i / this.level.w) }, dd = Math.hypot(c.x - from.x, c.z - from.z); if (dd > bd) { bd = dd; best = i; } }
    const p = this.pathTo(t, best % this.level.w, Math.floor(best / this.level.w)); if (p) await this.walk(t, p); t.move = 0;
  }
  async endPlayerTurn() { if (this.cur?.side === 'party' && !this.result) await this.next(); }
  async retreat() { if (this.enc.retreat && !this.result) await this.finish('ritirata'); }

  // --- avversari ---
  private async ai(u: Unit) {
    const d = u.def!; let foes = this.foes(u);
    if (!foes.length) return;
    if (d.spells?.length && u.action && await this.cast(u)) return;
    const n = d.multiattack ?? 1;
    for (let i = 0; i < n; i++) {
      foes = this.foes(u); if (!foes.length || u.out !== '') return;
      const melee = d.attacks.find(a => !a.range), ranged = d.attacks.find(a => a.range);
      const score = (f: Unit) => cheb(u, f) + (d.ai === 'arpiona' && f.conds.afferrato ? 3 : 0) + f.hp / 100;
      const inReach = melee ? foes.filter(f => cheb(u, f) <= (melee.reach ?? 1) && this.level.sight(u, f)).sort((a, b) => score(a) - score(b))[0] : undefined;
      if (inReach && melee) { await this.strike(u, inReach, { ...melee, ranged: false }); continue; }
      if (ranged && (d.ai === 'guardia' || !melee || d.ai === 'notaio' || d.ai === 'incantatore' || u.speed === 0 || u.conds.afferrato)) { const t = foes.filter(f => cheb(u, f) <= ranged.range! && this.level.sight(u, f)).sort((a, b) => score(a) - score(b))[0]; if (t) { await this.strike(u, t, { ...ranged, ranged: true }); continue; } }
      if (melee && !d.rooted && u.move > 0) {
        const cand = foes.map(f => ({ f, p: this.level.path(u, f, { adjacent: true, occupied: (x, z) => this.occ(x, z) && !(x === u.x && z === u.z), pass: this.fallen }) })).filter(c => c.p).sort((a, b) => a.p!.length - b.p!.length)[0];
        if (cand) { await this.walk(u, cand.p!); if (u.out === '' && cheb(u, cand.f) <= (melee.reach ?? 1)) { await this.strike(u, cand.f, { ...melee, ranged: false }); continue; } }
        if (ranged) { const t = this.foes(u).find(f => cheb(u, f) <= ranged.range! && this.level.sight(u, f)); if (t) { await this.strike(u, t, { ...ranged, ranged: true }); continue; } }
      }
      return;
    }
  }
  /** Controincantesimo: lo conoscono Vala e, se glielo ha insegnato lei, Jhoren. */
  private async counter(u: Unit, spell: string, on: string): Promise<boolean> {
    for (const id of ['vala', 'jhoren'] as HeroId[]) {
      const v = this.units.find(x => x.hero === id), H = this.s.heroes[id];
      if (!v || !this.alive(v) || !v.reaction || v.conds.paralizzato || cheb(v, u) > 12 || !this.sees(v, u) || !H.slots[2] || (id === 'jhoren' && !(H.level >= 6 && this.s.flags.sa_controincantesimo))) continue;
      const c = await this.io.react(v, 'Controincantesimo', `${u.name} sta lanciando ${spell} ${on}.`, [{ id: 'si', label: `${v.name} interrompe (slot 3°, restano ${H.slots[2]})` }]);
      if (c) { v.reaction = false; H.slots[2]--; await this.io.emit({ t: 'spell', u: v, spell: 'controincantesimo', target: u }); await this.log(`${v.name} spezza la formula a metà parola.`, 'bene'); return true; }
    }
    return false;
  }
  private lineFrom(a: P, b: P, len: number): P[] { const L = Math.max(Math.abs(b.x - a.x), Math.abs(b.z - a.z)), out: P[] = []; for (let i = 1; i <= len; i++) { const p = { x: Math.round(a.x + (b.x - a.x) * i / L), z: Math.round(a.z + (b.z - a.z) * i / L) }; if (!this.level.inside(p.x, p.z) || !this.level.sight(a, p)) break; out.push(p); } return out; }
  /** Ogni incantesimo è lanciato una volta sola per scontro: gli slot degli avversari sono pochi e dichiarati. */
  private async cast(u: Unit): Promise<boolean> {
    const d = u.def!, dc = d.spellDc!, once = (k: string) => !this.special[`${u.id}_${k}`] && d.spells!.includes(k), foes = this.foes(u).filter(f => this.sees(u, f) && cheb(u, f) <= 12);
    if (once('fulmine') && foes.length) {
      const best = foes.map(f => { const l = this.lineFrom(u, f, 20); return { f, l, hit: this.units.filter(x => this.alive(x) && l.some(p => p.x === x.x && p.z === x.z)) }; }).filter(o => !o.hit.some(x => x.side === 'enemy')).sort((a, b) => b.hit.length - a.hit.length)[0];
      if (best && (best.hit.length > 1 || this.round > 1)) {
        this.special[`${u.id}_fulmine`] = 1; u.action = false; await this.io.emit({ t: 'spell', u, spell: 'fulmine', target: best.f }); await this.log(`${u.name} traccia una linea nell’aria: Fulmine.`, 'male');
        if (await this.counter(u, 'Fulmine', `lungo una linea che passa per ${best.hit.map(x => x.name).join(', ')}`)) return true;
        const r = rollDice(this.s.rng, '8d6'); logRoll(this.s, { event: this.enc.id, actor: u.name, kind: 'Danni · Fulmine', dice: r.rolls, sides: 6, mode: 'normale', mod: 0, total: r.total, effect: 'fulmine' });
        for (const x of best.hit) { const ok = await this.save(x, 'des', dc, 'Fulmine'); await this.damage(x, ok ? Math.floor(r.total / 2) : r.total, 'fulmine'); }
        return true;
      }
    }
    if (once('blocca_persona') && !u.conc) {
      const t = foes.filter(f => !f.conds.paralizzato).sort((a, b) => b.maxHp - a.maxHp)[0]; if (!t) return false;
      this.special[`${u.id}_blocca_persona`] = 1; u.action = false;
      await this.io.emit({ t: 'spell', u, spell: 'blocca_persona', target: t }); await this.log(`${u.name} pronuncia una formula contro ${t.name}: Blocca Persona.`, 'male');
      if (await this.counter(u, 'Blocca Persona', `su ${t.name}`)) return true;
      if (!(await this.save(t, 'sag', dc, 'Blocca Persona'))) { u.conc = { spell: 'blocca_persona', cond: 'paralizzato', targets: [t.id] }; await this.put(t, 'paralizzato', { saveDc: dc, save: 'sag', src: u.id }); }
      return true;
    }
    return false;
  }
  /** Le persone hanno paura: cedono quando il loro gruppo si spezza. */
  private async morale() {
    const men = this.units.filter(u => u.def?.surrenderAt); if (!men.length) return;
    const down = men.filter(u => u.out === 'morto' || (u.out === 'arreso' && u.def?.yieldAt)).length;
    if (down >= men[0].def!.surrenderAt!) for (const m of men) if (m.out === '') { m.out = 'arreso'; this.summary.surrendered++; await this.breakConc(m, 'resa'); await this.io.emit({ t: 'out', u: m }); await this.log(`${m.name} getta l’arma.`, 'bene'); }
  }

  private async checkEnd(): Promise<boolean> {
    if (this.result) return true;
    const party = this.units.filter(u => u.side === 'party'), foes = this.units.filter(u => u.side === 'enemy');
    const standing = party.filter(u => u.out === ''), safe = party.filter(u => u.out === 'fuggito');
    const g = this.enc.goal;
    if (g.type === 'libera') { const h = foes.find(u => u.id === g.enemy); if (h && h.out !== '') { await this.finish('vittoria'); return true; } }
    if (g.type === 'fuga' && safe.length && (safe.length >= g.need || !standing.length)) { if (!standing.length || party.every(u => u.out === 'fuggito' || u.out === 'morto')) { await this.finish('vittoria'); return true; } }
    if (!standing.length && !safe.length) { await this.finish('sconfitta'); return true; }
    if (g.type !== 'fuga' && (g.type !== 'resisti' || !this.enc.reinforce) && foes.every(u => u.out !== '')) { await this.finish(foes.some(u => u.out === 'arreso') ? 'resa' : 'vittoria'); return true; }
    if (g.type === 'fuga' && foes.every(u => u.out !== '' && u.delay <= 0) && !this.enc.reinforce) { await this.finish('vittoria'); return true; }
    return false;
  }
  private async finish(r: CombatResult) {
    if (this.result) return; this.result = r;
    for (const u of this.units) if (u.hero) {
      const h = this.s.heroes[u.hero];
      // chi è a terra quando gli altri fuggono resta indietro: è perduto, non resuscita
      const abandoned = this.enc.goal.type === 'fuga' && r === 'vittoria' && (u.out === 'morente' || u.out === 'stabile'), taken = abandoned && !!this.enc.captive;
      if (taken) { h.hp = 1; h.status = 'prigioniero'; }
      else if (u.out === 'morto' || (abandoned && !this.enc.nonLethal) || (r === 'sconfitta' && !this.enc.nonLethal && this.enc.goal.type !== 'libera')) { if (abandoned) this.summary.dead.push(u.id); h.hp = 0; h.status = 'morto'; }
      else h.hp = Math.max(1, u.hp);
      h.tempHp = u.temp;
      if (h.portent.length !== this.s.heroes[u.hero].portent.length) h.portent = this.s.heroes[u.hero].portent;
    }
    heartFollowsBearer(this.s);
    this.s.party = this.s.party.filter(p => !['morto', 'prigioniero'].includes(this.s.heroes[p].status));
    if (!this.s.party.includes(this.s.leader) && this.s.party[0]) this.s.leader = this.s.party[0];
    this.s.time += Math.max(1, Math.ceil(this.round / 10));
    await this.io.emit({ t: 'end', result: r });
  }
  nextNode(): string { const e = this.enc; switch (this.result) { case 'vittoria': return e.onWin; case 'speciale': return e.onSpecial ?? e.onWin; case 'resa': return e.onSurrender ?? e.onWin; case 'ritirata': return e.retreat!.next; default: return e.onLose; } }
  spellAttack(u: Unit) { return spellAtk(this.D(u.hero!), this.s.heroes[u.hero!].level); }
  prof(u: Unit) { return u.hero ? profBonus(this.s.heroes[u.hero].level) : u.def!.prof; }
}
