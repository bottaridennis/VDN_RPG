import { all } from '../core/conditions';
import { applyEffects, type Signals } from '../core/effects';
import { Combat, type CombatIO } from '../core/combat';
import { ENCOUNTERS, MAPS } from '../core/data';
import { Level } from '../core/level';
import { Narrative, type NodeView, type Resolution } from '../core/narrative';
import type { CheckOptions } from '../core/rules';
import type { EntityDef, GameState, HeroId } from '../core/types';

/** Regia del gioco senza grafica: la usano sia il runtime 3D sia i collaudi automatici. */
export class Session {
  narrative: Narrative; level!: Level; node?: NodeView; pendingNode?: string;
  constructor(public s: GameState) { this.narrative = new Narrative(s); this.loadLevel(); this.settle(); }

  /** Un salvataggio può riportare il gruppo dove ora c’è un oggetto, o in un angolo rimasto chiuso: si riparte dalla cella libera più vicina. */
  private settle() {
    const l = this.level, p = this.s.pos, spazio = (i: number) => l.reach({ x: i % l.w, z: Math.floor(i / l.w) }, 1e6, () => false), me = l.idx(Math.round(p.x), Math.round(p.z));
    if (!l.blocked(Math.round(p.x), Math.round(p.z)) && spazio(me).size > 40) return;
    const near = Array.from({ length: l.w * l.h }, (_, i) => i).filter(i => !l.blocked(i % l.w, Math.floor(i / l.w))).map(i => [Math.hypot(i % l.w - p.x, Math.floor(i / l.w) - p.z), i]).sort((a, b) => a[0] - b[0]), no = new Set<number>();
    for (const [, i] of near) { if (no.has(i)) continue; const f = spazio(i); if (f.size > 40) { this.s.pos = { x: i % l.w, z: Math.floor(i / l.w), rot: p.rot }; return; } for (const k of f.keys()) no.add(k); }
  }

  private loadLevel() { this.level = new Level(MAPS[this.s.map]); this.level.refresh(this.s); }

  /** Cambio mappa: restituisce il nodo introduttivo, se non è già stato visto. */
  enterMap(map: string, spawn: string): string | undefined {
    const m = MAPS[map], p = m.spawns[spawn];
    if (!m || !p) throw new Error(`Destinazione inesistente: ${map}@${spawn}`);
    this.s.map = map; this.s.pos = { x: p.x, z: p.z, rot: p.rot ?? 0 }; this.s.chapter = Math.max(this.s.chapter, m.chapter);
    this.loadLevel();
    return m.intro && !this.s.consumed[`enter:${m.intro}`] ? m.intro : undefined;
  }

  entities(): EntityDef[] {
    const ks = this.s.consumed, m = this.s.map;
    return MAPS[m].entities.filter(e => all(this.s, e.if) && !(e.once && ks[`ent:${m}/${e.id}`]));
  }
  /** Oggetto interagibile più vicino alla posizione data. */
  near(x: number, z: number): EntityDef | undefined {
    let best: EntityDef | undefined, bd = 1e9;
    for (const e of this.entities()) {
      if (e.kind === 'innesco') continue;
      const d = Math.hypot(e.x - x, e.z - z), r = e.r ?? 1.9;
      if (d <= r && d < bd) { bd = d; best = e; }
    }
    return best;
  }
  private held = new Map<string, string>();
  /** Un solo segnale per conversazione: fra più figure con lo stesso dialogo vale la più vicina, con un margine perché non salti dall’una all’altra. */
  signs(): EntityDef[] {
    const { x, z } = this.s.pos, act = this.near(x, z), by = new Map<string, EntityDef>(), d = (e: EntityDef) => Math.hypot(e.x - x, e.z - z) - (this.held.get(e.node!) === e.id ? 0.8 : 0);
    for (const e of this.entities()) { if (e.kind === 'innesco' || !e.node) continue; const o = by.get(e.node); if (!o || e === act || (o !== act && d(e) < d(o))) by.set(e.node, e); }
    this.held.clear(); for (const [n, e] of by) this.held.set(n, e.id); return [...by.values()];
  }
  /** Ciò che è già stato letto fino in fondo si attenua; i passaggi restano sempre accesi. */
  seen(e: EntityDef): boolean { return e.kind !== 'uscita' && !!e.node && !this.narrative.fresh(e.node); }
  trigger(x: number, z: number): EntityDef | undefined { return this.entities().find(e => e.kind === 'innesco' && Math.hypot(e.x - x, e.z - z) <= (e.r ?? 1.5)); }

  /** Segna l'innesco come usato; il nodo lo apre la regia, una volta sola. */
  use(e: EntityDef): void { if (e.once) this.s.consumed[`ent:${this.s.map}/${e.id}`] = true; this.level.refresh(this.s); }

  open(id: string): Signals { const r = this.narrative.enter(id); this.node = r.view; this.level.refresh(this.s); return r.signals; }

  choose(id: string, o?: CheckOptions): Resolution { const r = this.narrative.choose(this.node!.node, id, o); this.level.refresh(this.s); return r; }
  close() { this.node = undefined; this.narrative.talk.clear(); }

  startCombat(id: string, io: CombatIO): Combat { return new Combat(this.s, ENCOUNTERS[id], this.level, io); }
  /** Consegna atomica dello stato di fine scontro. */
  commitCombat(c: Combat): string {
    if (!c.result) throw new Error('Scontro ancora in corso');
    Object.assign(this.s, c.s);
    const u = c.units.find(x => x.hero === this.s.leader);
    if (u) this.s.pos = { x: u.x, z: u.z, rot: 0 };
    this.s.history.push({ node: `scontro:${c.enc.id}`, choice: c.result, label: `${c.enc.name}: ${c.result}`, chapter: this.s.chapter, time: this.s.time });
    this.level.refresh(this.s);
    return c.nextNode();
  }
  apply(effects: string[], ev: string) { return applyEffects(this.s, effects, ev); }
  setLeader(h: HeroId) { if (this.s.party.includes(h) && this.s.heroes[h].hp > 0) this.s.leader = h; }
}
