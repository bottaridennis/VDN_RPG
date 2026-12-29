import { all } from './conditions';
import { applyEffects, newSignals, type Signals } from './effects';
import { planCheck, rollCheck, type CheckOptions, type CheckPlan, type CheckResult } from './rules';
import type { ChoiceDef, GameState, LineDef, NodeDef } from './types';
import { NODES, NODE_CHAPTER } from './data';

export interface ChoiceView { def: ChoiceDef; index: number; enabled: boolean; reason?: string; plan?: CheckPlan }
export interface NodeView { node: NodeDef; lines: LineDef[]; choices: ChoiceView[] }
export interface Resolution { signals: Signals; next?: string; check?: CheckResult; plan?: CheckPlan; text?: string }

const merge = (a: Signals, b: Signals): Signals => ({ goto: b.goto ?? a.goto, combat: b.combat ?? a.combat, ending: b.ending ?? a.ending, notices: [...a.notices, ...b.notices], sfx: [...a.sfx, ...b.sfx], visual: [...a.visual, ...b.visual] });
const key = (n: string, c: string) => `${n}/${c}`;

/** Macchina a stati del dialogo. Non conosce né il renderer né l'interfaccia. */
export class Narrative {
  /** Nodi già letti nella conversazione in corso: tornandoci non se ne ripete la descrizione. */
  talk = new Set<string>();
  constructor(public s: GameState) {}

  /** Entra in un nodo: gli effetti d'ingresso scattano una sola volta per partita. */
  enter(id: string): { view: NodeView; signals: Signals } {
    let sig = newSignals();
    for (let hop = 0; hop < 32; hop++) {
      const node = NODES[id];
      if (!node) throw new Error(`Nodo inesistente: ${id}`);
      const k = `enter:${id}`;
      if (!this.s.consumed[k]) {
        sig = merge(sig, applyEffects(this.s, node.onEnter, id));
        this.s.consumed[k] = true;
      }
      const r = node.route?.find(x => all(this.s, x.if));
      if (r) { this.s.consumed[id] = true; id = r.next; continue; }
      // «done:sé stesso» è falso alla prima lettura, vero dalla seconda
      const view = this.view(node), again = this.talk.has(id) && NODE_CHAPTER[id] >= 4 && !!node.choices;
      if (again) view.lines = view.lines.filter(l => l.if?.some(c => c === `done:${id}`));
      this.talk.add(id); this.s.consumed[id] = true;
      return { view, signals: sig };
    }
    throw new Error(`Ciclo di instradamento in ${id}`);
  }

  /** Resta qualcosa da leggere o da tentare in questo dialogo? Le scelte che si ripetono («via») non contano. */
  fresh(id: string): boolean {
    for (let hop = 0; hop < 8 && NODES[id]; hop++) {
      const n = NODES[id], r = n.route?.find(x => all(this.s, x.if)); if (r) { id = r.next; continue; }
      if (!this.s.consumed[id] || this.view(n).choices.some(c => c.enabled && !c.def.repeat)) return true;
      if (n.choices || !n.next) return false; id = n.next;
    }
    return false;
  }

  view(node: NodeDef): NodeView {
    const choices: ChoiceView[] = [];
    (node.choices ?? []).forEach((def, index) => {
      if (!all(this.s, def.showIf)) return;
      if (!def.repeat && this.s.consumed[key(node.id, def.id)]) return; // niente «riprova»
      let enabled = all(this.s, def.requires), reason = enabled ? undefined : def.needs?.find(n => !all(this.s, n.if))?.why ?? def.locked ?? 'Manca qualcosa per tentare questa strada.';
      if (def.actor && !(this.s.party.includes(def.actor) && this.s.heroes[def.actor].hp > 0)) return;
      if (def.check && def.check.actor !== 'leader' && !(this.s.party.includes(def.check.actor) && this.s.heroes[def.check.actor].hp > 0)) { enabled = false; reason = 'Chi saprebbe farlo non è qui.'; }
      choices.push({ def, index, enabled, reason, plan: def.check && enabled ? planCheck(this.s, def.check) : undefined });
    });
    return { node, lines: node.lines.filter(l => all(this.s, l.if)), choices };
  }

  choose(node: NodeDef, choiceId: string, opts: CheckOptions = {}): Resolution {
    const v = this.view(node).choices.find(c => c.def.id === choiceId);
    if (!v) throw new Error(`Scelta non disponibile: ${node.id}/${choiceId}`);
    if (!v.enabled) throw new Error(`Scelta bloccata: ${node.id}/${choiceId}`);
    const c = v.def, ev = key(node.id, c.id);
    // transazione: si lavora su una bozza e la si installa tutta insieme
    const live = this.s, draft = structuredClone(live);
    draft.consumed[ev] = true;
    let signals = applyEffects(draft, c.effects, ev);
    let check: CheckResult | undefined, next = c.next, text: string | undefined;
    if (c.check) {
      check = rollCheck(draft, ev, v.plan!, opts);
      const b = check.success ? c.success : c.failure;
      signals = merge(signals, applyEffects(draft, b?.effects, ev));
      next = b?.next ?? next; text = b?.text;
      const e = draft.rolls.find(r => r.id === check!.entry.id);
      if (e) e.effect = signals.notices.join(' · ') || undefined;
    }
    draft.history.push({ node: node.id, choice: c.id, label: c.label, chapter: NODE_CHAPTER[node.id], result: check ? (check.success ? 'successo' : 'fallimento') : undefined, time: draft.time });
    Object.assign(live, draft);
    return { signals, next, check, plan: v.plan, text };
  }
}
