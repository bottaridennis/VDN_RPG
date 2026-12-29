import { THEMES } from '../render/themes';
import { Stage, type Quality } from '../render/stage';
import { CombatUi } from '../ui/combat';
import { Dialogue, Hud } from '../ui/hud';
import { askReaction, confirmBox, ending, journal, saves, settings, type Panel, chapterName } from '../ui/panels';
import { HOLLOW, Character, LOOKS, type Actor } from '../render/characters';
import { arrow, chart, mark } from '../ui/mappa';
import type { Segno } from '../ui/segni';
import { h, img, moveFocus, topLayer } from '../ui/dom';
import { Session } from './session';
import { Sound } from './audio';
import { loadSettings, saveSettings } from './settings';
import { newGame, START_NODE } from '../core/state';
import { randomSeed } from '../core/rng';
import { pack, SaveStore } from '../core/save';
import { HERO, MAPS, QUESTS } from '../core/data';
import { COND_NAME, type ActionView, type Combat, type CombatEvent, type Unit } from '../core/combat';
import type { Signals } from '../core/effects';
import type { EntityDef, GameState, HeroId } from '../core/types';

type P = { x: number; z: number };
const never = () => new Promise<never>(() => {});

/** Suoni legati a momenti precisi del racconto. */
const CUE: Record<string, string> = { C01_CUORE: 'cuore', C03_CUORE_RITORNO: 'cuore', C03_CONTATTO: 'campana', C03_CATENA: 'catena', C03_FUGA: 'crollo', C02_VARCO: 'oscuro', C02_LIBRO: 'pagina', C02_RITORNO: 'pagina', C02_MANO: 'oscuro', C02_MANO_VINTA: 'catena', C01_CAMPO_REGISTRO: 'pagina', C02_RIFIUTO: 'campana', C04_CAMPANA: 'campana', C05_CAMPANILE: 'campana', C05_BRONZO_PERSO: 'campana', C05_REGISTRI: 'pagina', C05_CENERE: 'pagina', C06_CASSA: 'oscuro', C06_CARICO: 'pagina', C06_GRATA_SU: 'catena', C06_GRATA_META: 'catena', C06_VESPRI: 'campana', C07_PAGINE: 'pagina', C07_LASTRA: 'cuore', C07_MAPPA: 'pagina', C08_FORMULA: 'pagina', C08_COPIE: 'pagina', C10_ONDA: 'oscuro', C11_CUORE: 'cuore', C11_SPEZZA: 'catena', C11_RITO_LETTO: 'cuore', C11_DEPOSTO: 'cuore', C11_PORTA: 'oscuro', C11_USCITA: 'crollo', C12_REGISTRI: 'pagina', C13_DIARIO: 'pagina' };

export class Game {
  set = loadSettings(); sound = new Sound(); store = new SaveStore(localStorage); stage: Stage; hud: Hud; dlg: Dialogue; cui: CombatUi; ses?: Session; mode: 'titolo' | 'esplora' | 'dialogo' | 'scontro' | 'fine' = 'titolo'; gen = 0;
  private keys = new Set<string>(); private panel?: Panel; private title?: HTMLElement; private veilEl = h('div', { class: 'veil', hidden: true }); private last = performance.now(); private trail: P[] = []; private lens: number[] = []; private folV: number[] = []; private fol: number[] = []; private auto?: { path: P[]; then?: EntityDef }; private pace = 0.35; /** ultima direzione voluta, per fermarsi in un paio di decimi */ private dir?: P; private look = 0; private prevTrig?: string; private seen: Set<string>; private pad: boolean[] = []; private padRepeat = 0; private nearE?: EntityDef; private partner?: P;
  c?: Combat; private armed?: ActionView; busy = false; private cur: P = { x: 0, z: 0 }; private hover?: P; private plates = new Map<string, HTMLElement>(); private reach = new Set<string>(); private tgt: Unit[] = []; fast = false; frames = 0; dt = 0.016;
  constructor(canvas: HTMLCanvasElement) {
    this.seen = new Set(JSON.parse(localStorage.getItem('vdn-rpg.suggerimenti') ?? '[]'));
    this.stage = new Stage(canvas, this.q()); document.getElementById('ui')!.append(this.veilEl);
    this.hud = new Hud({ journal: () => this.openJournal(), menu: () => this.openMenu(), log: () => this.toggleLog() }); this.hud.onLeader = id => this.lead(id); this.hud.prompt.addEventListener('click', () => this.interact());
    this.dlg = new Dialogue(() => this.set, k => this.sound.play(k));
    this.cui = new CombatUi({ act: a => this.arm(a), end: () => this.endTurn(), retreat: () => void this.retreat(), hover: u => { this.hover = u ? { x: u.x, z: u.z } : undefined; } });
    this.apply(); this.bind(canvas); this.openTitle(); requestAnimationFrame(() => this.loop());
  }
  private q(): Quality { const q = this.set.quality; return { shadows: q !== 'bassa', post: q === 'alta' ? 2 : q === 'media' ? 1 : 0, scale: q === 'bassa' ? 0.75 : 1, grass: q === 'alta' ? 1 : q === 'media' ? 0.6 : 0.25 }; }
  apply() { const s = this.set, r = document.documentElement; r.style.setProperty('--k', String(s.text)); r.classList.toggle('contrast', s.contrast); r.classList.toggle('still', s.still); r.classList.toggle('punt', s.punt && !s.contrast); this.sound.set(s.vol); this.stage.still = s.still; this.stage.flashOk = s.flash; const q = this.q(); if (q.post !== this.stage.q.post || q.shadows !== this.stage.q.shadows || q.scale !== this.stage.q.scale) this.stage.setQuality(q); saveSettings(s); }

  // --- titolo e menu ---
  openTitle() {
    this.gen++; this.mode = 'titolo'; this.closePanels(); this.dlg.close(); this.cui.show(); this.hud.root.hidden = true; this.ses = undefined; this.c = undefined; this.clearPlates(); this.title?.remove(); this.sound.ambience([]); this.sound.music('tema-principale');
    const latest = this.store.latest(); const b = (t: string, f: () => void, off = false) => h('button', { onclick: () => { this.sound.play('conferma'); f(); }, disabled: off }, t);
    this.title = h('div', { class: 'title layer' }, img('00-cover', 'cover'), h('div', { class: 'shade' }), h('div', { class: 'nebbia' }), h('div', { class: 'menu' }, h('p', { class: 'by' }, 'Dal romanzo di Dennis Bottari'), h('h1', null, 'Le Valli', h('br'), 'di Nebbia'), h('p', { class: 'sub' }, 'Dodici capitoli e un epilogo'), h('i', { class: 'fregio' }), h('nav', null, latest ? b('Continua', () => this.load(latest)) : '', b('Nuova partita', () => void this.newRun()), b('Carica', () => this.openSaves('carica'), !latest), b('Impostazioni', () => this.openSettings())), h('p', { class: 'dim' }, 'Tastiera, mouse o controller. Le partite restano su questo dispositivo.')));
    this.title.dataset.z = '1'; document.getElementById('ui')!.append(this.title); (this.title.querySelector('nav button:not([disabled])') as HTMLElement).focus();
  }
  async newRun(seed = randomSeed()) { if (this.store.list().some(x => x.slot === 'auto' && x.meta) && this.store.list().filter(x => x.meta).length === 1 && !(await confirmBox('Cominciare una nuova partita?', 'Il salvataggio automatico verrà sostituito. Per conservare quello attuale, caricalo e salvalo in uno slot, oppure esportalo.', 'Comincia', true))) return; this.begin(newGame(seed)); await this.veil('Capitolo I', 'Il punto in cui la strada finisce'); void this.talk(START_NODE); }
  begin(s: GameState) {
    this.gen++; this.closePanels(); this.title?.remove(); this.title = undefined; this.dlg.close(); this.cui.show(); this.clearPlates(); this.c = undefined; this.stage.bias = 0.7; this.hud.root.classList.remove('fight', 'quiet'); this.busy = false; this.armed = undefined; this.ses = new Session(s); this.hud.root.hidden = false; this.hud.log.hidden = true; this.showMap(); this.mode = 'esplora'; this.hud.update(s, this.goal());
  }
  nuovaPartita(seed: string) { return newGame(seed); }
  /** Modelli che hanno bisogno di un ritratto ripreso dal 3D (tools/busti.mjs). */
  modelli() { return [...Object.keys(LOOKS).filter(k => !HERO[k as HeroId]), 'braccio', 'braccio_ladro', 'lama']; }
  load(slot: string) {
    try {
      const { state, recovered } = this.store.load(slot); this.begin(state); if (recovered) this.hud.toast('Il file principale era danneggiato: ripristinata l’ultima copia valida.', 'nota'); this.sound.play('pagina');
      if (state.ending) { void this.finish(); return; } const m = MAPS[state.map], at = Object.values(m.spawns).some(p => Math.hypot(p.x - state.pos.x, p.z - state.pos.z) < 7);
      if (!state.history.length && !state.consumed[`enter:${START_NODE}`]) void this.talk(START_NODE); else if (m.intro && !state.consumed[`enter:${m.intro}`] && at) void this.talk(m.intro);
    } catch (e) { this.hud.toast((e as Error).message, 'male'); this.sound.play('fallimento'); }
  }
  save(slot: string) { if (!this.ses || this.mode !== 'esplora') return false; this.store.save(this.ses.s, slot); return true; }
  private autosave() { try { if (this.ses) this.store.save(this.ses.s, 'auto'); } catch { this.hud.toast('Salvataggio automatico non riuscito: spazio esaurito nel browser.', 'male'); } }
  private closePanels() { this.panel?.close(); this.panel = undefined; document.querySelectorAll('.panel').forEach(e => e.remove()); }
  private swap(p: Panel) { this.panel?.close(); this.panel = p; this.keys.clear(); this.auto = undefined; }
  private back() { this.panel?.close(); this.panel = undefined; this.sound.play('ui'); if (this.title) (this.title.querySelector('nav button:not([disabled])') as HTMLElement).focus(); else { const o = topLayer(); (o?.querySelector('button.opt:not(.off), button.go, button') as HTMLElement)?.focus(); if (!o) (document.activeElement as HTMLElement)?.blur(); } }
  openSaves(m: 'salva' | 'carica') { this.swap(saves(this.store, m, { state: this.ses?.s, onLoad: x => this.load(x), onSaved: () => { this.hud.toast('Partita salvata', 'bene'); this.sound.play('conferma'); }, close: () => this.back(), toast: (t, k) => this.hud.toast(t, k) })); }
  openSettings() { this.swap(settings(this.set, () => this.apply(), () => this.back())); }
  openJournal(tab = 'missioni') { if (!this.ses || this.mode === 'titolo' || this.mode === 'fine') return; this.sound.play('pagina'); this.swap(journal(this.ses.s, tab, () => this.bigMap(), () => this.back())); }
  openMenu() {
    if (!this.ses || this.mode === 'fine') return; const free = this.mode === 'esplora'; const why = this.mode === 'scontro' ? 'Non si salva durante uno scontro' : 'Si salva quando il gruppo è libero di muoversi'; const b = (t: string, f: () => void, off = false, ti = '') => h('button', { onclick: f, disabled: off, title: ti }, t);
    const el = h('div', { class: 'panel layer pause' }, h('div', { class: 'box' }, h('small', null, `${chapterName(this.ses.s.chapter)} · ${MAPS[this.ses.s.map].name}`), h('h2', null, 'Pausa'), h('i', { class: 'fregio' }), h('div', { class: 'col' }, b('Riprendi', () => this.back()), b('Salva', () => this.openSaves('salva'), !free, why), b('Carica', () => this.openSaves('carica')), b('Impostazioni', () => this.openSettings()), b('Torna al titolo', async () => { if (free) this.autosave(); if (free || await confirmBox('Tornare al titolo?', 'Si riprenderà dall’ultimo salvataggio automatico, appena prima di questo momento.', 'Torna al titolo', true)) this.openTitle(); })), !free && h('p', { class: 'dim' }, why + '.')));
    el.dataset.z = '35'; document.getElementById('ui')!.append(el); this.swap({ el, close: () => el.remove() }); (el.querySelector('button') as HTMLElement).focus();
  }
  private toggleLog() { this.hud.log.hidden = !this.hud.log.hidden; if (!this.hud.log.hidden) this.hud.renderLog(this.c?.s ?? this.ses!.s); this.sound.play('ui'); }
  private async veil(a: string, b: string, ms = 2300) { this.veilEl.replaceChildren(h('div', null, h('small', null, a), h('i', { class: 'fregio' }), h('h2', null, b))); this.veilEl.hidden = false; this.veilEl.classList.remove('via'); await this.wait(this.set.still ? ms * 0.7 : ms); this.veilEl.classList.add('via'); await this.wait(500); this.veilEl.hidden = true; }
  private wait(ms: number) { const g = this.gen; return new Promise<void>(r => setTimeout(() => { if (g === this.gen) r(); }, this.fast ? 1 : ms)); }
  private tip(id: string, text: string) { if (!this.set.tutorial || this.seen.has(id)) return; this.seen.add(id); try { localStorage.setItem('vdn-rpg.suggerimenti', JSON.stringify([...this.seen])); } catch { /* non essenziale */ } const t = this.hud.tip; t.replaceChildren(h('span', null, text), h('button', { onclick: () => { t.hidden = true; } }, 'Capito')); t.classList.toggle('lato', this.mode === 'scontro' && innerWidth >= 1150 && innerHeight >= 680 && this.set.text <= 1.1); t.hidden = false; setTimeout(() => { if (t.firstChild?.textContent === text) t.hidden = true; }, 14000); }

  // --- mappa e attori ---
  private goal() { const s = this.ses!.s, k = ['epilogo', 'alba', 'ultima', 'valli', 'marcia', 'diario', 'biblioteca', 'ferro', 'censimento', 'nomi', 'anello'].find(x => s.quests[x]); return k ? QUESTS[k].stages[s.quests[k]] ?? '' : ''; }
  showMap() {
    const S = this.ses!, m = S.level.def; this.stage.load(S.level, S.s); if (S.s.flags.fine_cielo && THEMES[m.theme].outdoor) this.stage.openEye(1); this.sound.music(m.music); this.sound.ambience(m.ambience); this.prevTrig = undefined; this.auto = undefined; this.stage.yaw = this.stage.yawT = Math.PI / 4; this.resetParty(); this.syncEntities(); this.stage.focus.copy(this.stage.leadPos);
  }
  private order(): HeroId[] { const s = this.ses!.s; return [s.leader, ...s.party.filter(p => p !== s.leader)]; }
  /** Fila iniziale dietro la guida, lungo celle davvero percorribili. */
  private resetParty() {
    const S = this.ses!, s = S.s, o = this.cell(), r = S.level.reach(o, 4, (x, z) => S.entities().some(e => e.kind === 'npc' && Math.round(e.x) === x && Math.round(e.z) === z)); let best = -1, bc = -1e9; const fx = Math.sin(s.pos.rot), fz = Math.cos(s.pos.rot);
    for (const [i, v] of r) { const x = i % S.level.w, z = Math.floor(i / S.level.w), w = v.cost * 2 - ((x - o.x) * fx + (z - o.z) * fz); if (w > bc) { bc = w; best = i; } }
    const p: P[] = []; while (best !== -1) { p.push({ x: best % S.level.w, z: Math.floor(best / S.level.w) }); best = r.get(best)!.prev; } this.trail = p.length ? p : [o]; if (Math.hypot(o.x - s.pos.x, o.z - s.pos.z) > 0.01) this.trail.push({ x: s.pos.x, z: s.pos.z });
    this.lens = [0]; for (let i = 1; i < this.trail.length; i++) this.lens.push(this.lens[i - 1] + Math.hypot(this.trail[i].x - this.trail[i - 1].x, this.trail[i].z - this.trail[i - 1].z)); this.fol = []; this.folV = [];
    for (const id of [...this.stage.actors.keys()]) if (id.startsWith('p:') && !s.party.includes(id.slice(2) as HeroId)) this.stage.removeActor(id);
    this.order().forEach((id, i) => { const L = Math.max(0, this.lens.at(-1)! - i * 1.15), q = i ? this.along(L) : s.pos; const a = this.stage.actor('p:' + id, id, q.x, q.z, s.pos.rot); this.stage.place('p:' + id, q.x, q.z); a.yaw = s.pos.rot; a.speed = 0; a.pose = 'libero'; a.stow(false); a.setGlow(); if (i) this.fol[i] = L; }); this.gear(); this.stage.leadPos.set(s.pos.x, this.stage.y(s.pos.x, s.pos.z), s.pos.z);
  }
  private gear() { const loc = this.ses!.s.heart.location; for (const [w, n, l] of [['aldren', 'sacchetto', 'aldren'], ['jhoren', 'gabbia', 'gabbia_jhoren']] as const) this.stage.actors.get('p:' + w)?.root.traverse(o => { if (o.name === n) o.visible = loc === l; }); }
  private along(L: number): P & { r: number } { let i = 1; while (i < this.lens.length - 1 && this.lens[i] < L) i++; const a = this.trail[i - 1], b = this.trail[i] ?? a, k = this.lens[i] > this.lens[i - 1] ? Math.max(0, Math.min(1, (L - this.lens[i - 1]) / (this.lens[i] - this.lens[i - 1]))) : 1; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, r: Math.atan2(b.x - a.x, b.z - a.z) }; }
  private syncEntities() {
    const S = this.ses!; const es = S.entities().filter(e => e.model), want = new Set(es.map(e => 'e:' + e.id)); for (const id of [...this.stage.actors.keys()]) if ((id.startsWith('e:') && !want.has(id)) || id.startsWith('u:')) this.stage.removeActor(id);
    for (const e of es) { const a = this.stage.actor('e:' + e.id, e.model!, e.x, e.z, e.rot ?? 0); a.pose = (e.pose as 'libero') ?? 'libero'; } const id = S.s.party.map(p => 'p:' + p).join(); if ([...this.stage.actors.keys()].filter(k => k.startsWith('p:')).length !== S.s.party.length || S.s.party.some(p => !this.stage.actors.has('p:' + p)) || !id) this.resetParty(); this.stage.refresh(S.s); this.gear();
  }
  private lead(id: HeroId) { const S = this.ses; if (!S || this.mode !== 'esplora' || S.s.leader === id || !S.s.party.includes(id)) return; const a = this.stage.actors.get('p:' + id)!, o = this.stage.actors.get('p:' + S.s.leader)!; const p = a.root.position.clone(), rot = a.yaw; S.setLeader(id); if (S.s.leader !== id) return; S.s.pos = { x: p.x, z: p.z, rot }; void o; this.resetParty(); this.sound.play('ui'); }

  // --- racconto ---
  private signal(sig: Signals) { for (const n of sig.notices) this.hud.toast(n, /^(Perso|Ricordo sacr|.*−)/.test(n) ? 'male' : ''); for (const k of sig.sfx) this.sound.play(k); if (this.ses) { this.syncEntities(); this.hud.update(this.ses.s, this.goal()); if (!this.hud.log.hidden) this.hud.renderLog(this.ses.s); } }
  async talk(id?: string) {
    const S = this.ses!, g = this.gen; this.mode = 'dialogo'; this.auto = undefined; this.hud.prompt.hidden = true; for (const a of this.stage.actors.values()) a.speed = 0; this.stage.spot(); this.hud.root.classList.add('quiet');
    while (id) {
      const sig = S.open(id), v = S.node!; this.signal(sig); if (CUE[v.node.id]) this.sound.play(CUE[v.node.id]); const eye = v.node.id === 'C02_RIFIUTO' || (v.node.id === 'C10_ONDA' && !S.s.flags.onda_passata) || v.node.id === 'C11_CIELO' || (v.node.id === 'C02_RESTA' && !S.s.flags.legati); if (eye) this.stage.openEye(1); if (v.node.cam) this.stage.dialogue(eye ? 'occhio' : v.node.cam, this.partner); this.dlg.setArt(v.node.art);
      for (const l of v.lines) { this.speak(l.who); await this.dlg.say(l.who, l.text); if (g !== this.gen) return; } this.speak(); let next: string | undefined, s2 = sig;
      if (sig.ending || sig.goto || sig.combat) next = v.node.next;
      else if (!v.choices.length) next = v.node.next;
      else {
        if (v.choices.some(c => c.plan)) this.tip('prove', 'Accanto a una prova vedi chi la tenta, la difficoltà e la probabilità, già fissate. Il dado si lancia una volta sola: anche un fallimento porta avanti la storia.');
        const { c, o } = await this.dlg.choose(v, S.s); if (g !== this.gen) return; const uses = c.plan ? o : {}; const r = S.choose(c.def.id, uses); if (r.check) await this.dlg.roll(r); if (g !== this.gen) return; this.signal(r.signals); if (r.text) await this.dlg.say(undefined, r.text); if (g !== this.gen) return; next = r.next; s2 = r.signals;
      }
      if (s2.ending || S.s.ending) { await this.finish(); return; }
      if (s2.goto) { const ch = S.s.chapter; this.dlg.close(); this.stage.dialogue(undefined); const intro = S.enterMap(s2.goto.map, s2.goto.spawn), m = MAPS[S.s.map]; this.partner = undefined; const p = this.veil(S.s.chapter !== ch ? chapterName(S.s.chapter) : m.subtitle, m.name, 1700); this.showMap(); this.hud.update(S.s, this.goal()); if (!next && !s2.combat) this.autosave(); await p; if (g !== this.gen) return; next = next ?? intro; }
      if (s2.combat) { next = await this.fight(s2.combat); if (g !== this.gen) return; }
      id = next;
    }
    S.close(); this.dlg.close(); this.stage.dialogue(undefined); this.hud.root.classList.remove('quiet'); this.partner = undefined; this.mode = 'esplora'; this.keys.clear(); (document.activeElement as HTMLElement)?.blur(); this.syncEntities(); this.autosave(); this.hud.update(S.s, this.goal());
    this.tip('muovi', 'Muoviti con WASD o cliccando sul terreno. Q ed E ruotano la camera. I segni indicano chi puoi interpellare, che cosa esaminare e dove passare: avvicinati e premi F.');
  }
  private speak(who?: string) { for (const [k, a] of this.stage.actors) { const on = !!who && (k === 'p:' + who || a.model === who); a.talking = on; if (on && this.partner && k.startsWith('p:')) a.face(this.partner.x, this.partner.z); }
    // chi ascolta guarda chi parla; chi parla guarda l’interlocutore
    const all = [...this.stage.actors.values()], sp = all.find(a => a.talking), lead = this.stage.actors.get('p:' + this.ses?.s.leader), eye = (a?: Actor) => a && a.root.position.clone().setY(a.root.position.y + 1.42 * (LOOKS[a.model]?.height ?? 1)); const other = sp === lead ? all.find(a => a !== sp && this.partner && Math.hypot(a.root.position.x - this.partner.x, a.root.position.z - this.partner.z) < 0.6) : lead;
    for (const a of all) a.gaze = this.mode !== 'dialogo' ? undefined : a === sp ? eye(other) : sp && a.root.position.distanceTo(sp.root.position) < 7 ? eye(sp) : undefined; }
  private async finish() { const S = this.ses!; this.mode = 'fine'; this.dlg.close(); this.stage.dialogue('gruppo'); this.hud.root.hidden = true; S.s.playSeconds = Math.round(S.s.playSeconds); this.autosave(); this.closePanels(); this.panel = ending(S.s, { title: () => this.openTitle(), load: () => { this.openSaves('carica'); }, exportSave: () => { const a = h('a', { href: URL.createObjectURL(new Blob([pack(S.s, '1')], { type: 'application/json' })), download: 'valli-di-nebbia-partita-conclusa.json' }); a.click(); this.hud.toast('Partita esportata', 'bene'); } }); this.panel.close = () => {}; }

  private interact(e = this.nearE) {
    const S = this.ses; if (!S || this.mode !== 'esplora' || !e?.node || this.panel) return; this.autosave(); this.sound.play('ui'); this.partner = { x: e.x, z: e.z }; const l = this.stage.actors.get('p:' + S.s.leader); if (Math.hypot(e.x - S.s.pos.x, e.z - S.s.pos.z) > 0.2) l?.face(e.x, e.z); const n = this.stage.actors.get('e:' + e.id); if (n && n.pose === 'libero') n.face(S.s.pos.x, S.s.pos.z); if (e.kind === 'oggetto') void l?.play(/cass(a|etto)\b|baule/i.test(e.label ?? '') ? 'apri' : /impronte|solchi|mucchi|corda|schegge|sassi|sollevare|bronzo|punta di carta|penna|tavoletta|spigolo|orlo$/i.test(e.label ?? '') ? 'raccogli' : 'interagisci');
    S.use(e); void this.talk(e.node);
  }
  /** Il suono e la polvere partono quando il piede del capofila tocca terra, non a distanza fissa. */
  private passo = () => { const S = this.ses; if (!S || this.mode !== 'esplora') return; const { x, z } = S.s.pos, lv = S.level, c = lv.ch[lv.idx(Math.round(x), Math.round(z))]; this.sound.play(c === ',' ? 'passo_erba' : c === 'm' ? 'passo_fango' : c === 'o' ? 'passo_legno' : 'passo_pietra'); if (c === ':' && !this.fast) this.stage.dust(x, z); };
  private explore(dt: number) {
    const S = this.ses!, s = S.s, lv = S.level, st = this.stage; let mx = 0, mz = 0; if (!this.panel) { const k = this.keys; if (k.has('KeyW') || k.has('ArrowUp')) mz++; if (k.has('KeyS') || k.has('ArrowDown')) mz--; if (k.has('KeyD') || k.has('ArrowRight')) mx++; if (k.has('KeyA') || k.has('ArrowLeft')) mx--; mx += this.axis[0]; mz -= this.axis[1]; }
    const L = Math.hypot(mx, mz), lead = st.actors.get('p:' + s.leader)!; let dx = 0, dz = 0, coast = false; const speed = 3.5 * this.pace;
    if (L > 0.15) { this.auto = undefined; const m = Math.min(1, L) * speed * dt / L, y = st.yaw; dx = (mx * Math.cos(y) - mz * Math.sin(y)) * m; dz = (-mx * Math.sin(y) - mz * Math.cos(y)) * m; this.dir = { x: dx / (speed * dt), z: dz / (speed * dt) }; }
    else if (this.auto && !this.panel) { this.dir = undefined; const t = this.auto.path[0]; if (!t) { const e = this.auto.then; this.auto = undefined; if (e) { this.interact(e); return; } } else { const x = t.x - s.pos.x, z = t.z - s.pos.z, d = Math.hypot(x, z); if (d < 0.08) this.auto.path.shift(); else { const m = Math.min(d, speed * dt * (this.auto.path.length > 1 ? 1 : Math.min(1, 0.35 + d))) / d; dx = x * m; dz = z * m; } } }
    else if (this.dir && !this.panel && !this.fast && this.pace > 0.4) { coast = true; const m = 3.5 * (this.pace - 0.3) * dt; dx = this.dir.x * m; dz = this.dir.z * m; }
    const p = dx || dz ? lv.slide(s.pos, dx, dz, 0.3) : s.pos, moved = Math.hypot(p.x - s.pos.x, p.z - s.pos.z);
    if (this.auto && (dx || dz) && moved < 0.002) { const t = this.auto.path[0]; if (t && Math.hypot(t.x - s.pos.x, t.z - s.pos.z) < 0.5) this.auto.path.shift(); else this.auto = undefined; }
    if (moved > 1e-4) { const rot = Math.atan2(p.x - s.pos.x, p.z - s.pos.z); s.pos = { x: p.x, z: p.z, rot }; lead.yaw = rot; const q = this.trail.at(-1)!; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d > 0.12) { this.trail.push({ x: p.x, z: p.z }); this.lens.push(this.lens.at(-1)! + d); if (this.trail.length > 400) { this.trail.splice(0, 200); this.lens.splice(0, 200); } } if (lead instanceof Character) lead.onStep = this.passo; }
    // si parte e ci si ferma con un po’ di peso
    if (coast) this.pace -= dt * 6; else this.pace = dx || dz ? Math.min(1, this.pace + dt * 5) : 0.35; if (!dx && !dz) this.dir = undefined;
    if ((this.look -= dt) < 0) { this.look = 0.35; const q = this.nearE, at = q && q.node ? st.leadPos.clone().set(q.x, st.y(q.x, q.z) + (q.model ? 1.35 : 0.7), q.z) : undefined; for (const [k, a] of st.actors) a.gaze = k.startsWith('p:') ? at : a.root.position.distanceTo(st.leadPos) < 4 && a.pose === 'libero' ? st.leadPos.clone().setY(st.leadPos.y + 1.4) : undefined; }
    lead.speed = moved > 1e-4 ? moved / dt : 0; st.place('p:' + s.leader, s.pos.x, s.pos.z); const end = this.lens.at(-1)! + Math.hypot(s.pos.x - this.trail.at(-1)!.x, s.pos.z - this.trail.at(-1)!.z);
    this.order().forEach((id, i) => { if (!i) return; const a = st.actors.get('p:' + id); if (!a) return; if (a instanceof Character) a.onStep = undefined; const cur = this.fol[i] ?? 0, want = Math.max(cur, end - i * 1.15), gap = want - cur, u = this.folV[i] = (this.folV[i] ?? 0) + (Math.min(6, gap * 7) - (this.folV[i] ?? 0)) * Math.min(1, dt * 12), v = Math.min(gap, dt * Math.max(u, 0.5)); this.fol[i] = cur + v; const q = this.along(this.fol[i]); st.place('p:' + id, q.x, q.z); a.speed = v / dt > 0.2 ? v / dt : 0; if (a.speed) a.yaw = q.r; });
    st.leadPos.copy(lead.root.position); st.focus.lerp(st.leadPos, Math.min(1, dt * 9));
    this.nearE = S.near(s.pos.x, s.pos.z); const pr = this.hud.prompt, e = this.nearE; if (e?.node && !this.panel) { const t = e.label ?? 'Esamina'; if (pr.dataset.t !== t) { pr.dataset.t = t; pr.replaceChildren(h('kbd', null, 'F'), t); } pr.hidden = false; } else pr.hidden = true;
    st.spot(e?.node ? { x: e.x, z: e.z, r: e.kind === 'npc' ? 0.46 : 0.4, color: e.kind === 'uscita' ? '#9fe8c8' : '#ffd78a' } : undefined);
    const t = S.trigger(s.pos.x, s.pos.z); if (t && t.id !== this.prevTrig && t.node && !this.panel) { this.prevTrig = t.id; this.partner = undefined; S.use(t); void this.talk(t.node); return; } this.prevTrig = t?.id;
    s.playSeconds += dt;
  }
  /** Punto del mondo su cui poggia il segnale: sopra la testa di chi parla, oppure sulla cosa stessa. */
  private point(e: EntityDef): [number, number, number] {
    const st = this.stage, a = st.actors.get('e:' + e.id); if (a) { const p = a.root.position; return [p.x, p.y + 1.8 * (LOOKS[a.model]?.height ?? 1) * (e.pose === 'seduto' ? 0.64 : e.pose === 'ginocchio' ? 0.78 : 1) + 0.16, p.z]; }
    const [x, z, up] = e.segno ?? [e.x, e.z, 0.9]; return [x, st.y(x, z) + up, z];
  }
  private news = new Map<string, boolean>(); private newsT = 0;
  /** Già letto fino in fondo? Il conto si rifà tre volte al secondo, non a ogni fotogramma. */
  private old(e: EntityDef): boolean { if (performance.now() - this.newsT > 350) { this.newsT = performance.now(); this.news.clear(); } let v = this.news.get(e.id); if (v === undefined) this.news.set(e.id, v = this.ses!.seen(e)); return v; }
  /** Dopo il disegno, con la camera già ferma al suo posto: segni sullo schermo e nome di ciò che si ha davanti. */
  private signs() {
    const S = this.ses!, st = this.stage, u = this.hud.signs; if (this.mode !== 'esplora' || this.panel) { u.show([]); return; }
    const { x, z } = S.s.pos;
    const es: Segno[] = []; for (const e of S.signs()) { const d = Math.hypot(e.x - x, e.z - z), on = e === this.nearE; if (d > 11 && !on) continue; const p = st.screen(...this.point(e)); if (!p.front || (!on && (p.x < -20 || p.y < -10 || p.x > innerWidth + 20 || p.y > innerHeight + 50))) continue; es.push({ id: e.id, tipo: e.kind === 'npc' ? 'persona' : e.kind === 'uscita' ? 'uscita' : 'oggetto', x: p.x, y: p.y, stato: on ? 'attivo' : d < 5.5 ? 'vicino' : 'lontano', visto: this.old(e) }); }
    const l = st.leadPos, f = st.screen(l.x, l.y, l.z), c = st.screen(l.x, l.y + 1.85 * (LOOKS[S.s.leader]?.height ?? 1), l.z), at = u.show(es, { x: f.x, su: c.y, giu: f.y, w: (f.y - c.y) * 0.2 }, st.still);
    const pr = this.hud.prompt; if (at && !pr.hidden) { const w = pr.offsetWidth / 2 + 8, y = Math.round(Math.max(pr.offsetHeight + 8, Math.min(innerHeight - 150, at.y - 52))), k = this.hud.corner.getBoundingClientRect(), R = y - pr.offsetHeight < k.bottom ? k.left : innerWidth; pr.style.left = `${Math.round(Math.max(w, Math.min(R - w, at.x)))}px`; pr.style.top = `${y}px`; }
  }
  /** Cella libera più vicina alla guida: accanto a un muro l’arrotondamento cadrebbe nella roccia. */
  cell(q: P = this.ses!.s.pos): P { const l = this.ses!.level, a = { x: Math.round(q.x), z: Math.round(q.z) }; if (!l.blocked(a.x, a.z)) return a; let b = a, bd = 1e9; for (let z = a.z - 1; z <= a.z + 1; z++) for (let x = a.x - 1; x <= a.x + 1; x++) { const d = Math.hypot(x - q.x, z - q.z); if (!l.blocked(x, z) && d < bd) { bd = d; b = { x, z }; } } return b; }
  /** Persona, cosa o passaggio sotto il puntatore: la figura stessa oppure il suo segnale. */
  private under(px: number, py: number): EntityDef | undefined {
    const id = this.stage.pickActor(px, py), es = this.ses!.entities().filter(e => e.kind !== 'innesco' && e.node); return (id?.startsWith('e:') ? es.find(x => 'e:' + x.id === id) : undefined) ?? es.find(x => { const q = this.stage.screen(...this.point(x)); return Math.hypot(q.x - px, q.y - 20 - py) < 34; });
  }
  private mouse?: P;
  /** Il puntatore dice che cosa farà il clic: mano per interagire, spada o mira per colpire, divieto dove non si può. */
  private aim() {
    const cv = this.stage.r.domElement, m = this.mouse; let k = '';
    if (m && !this.panel) { if (this.mode === 'esplora') k = this.under(m.x, m.z) ? 'mano' : ''; else if (this.mode === 'scontro' && this.c && !this.busy && this.hover && this.c.cur?.side === 'party') { const c = this.c, h = this.hover, u = c.at(h.x, h.z), a = this.armed; k = a ? (a.target === 'cella' ? c.cellOk(a.id, h.x, h.z) : !!u && this.tgt.includes(u)) ? (['attacca', 'lancia'].includes(a.id) ? 'spada' : 'segno') : 'no' : u?.side === 'enemy' ? (['attacca', 'lancia'].some(i => c.targets(i).includes(u)) ? 'spada' : 'no') : ''; } }
    if (cv.dataset.punt !== k) cv.dataset.punt = k;
  }
  private click(px: number, py: number) {
    const S = this.ses!, e = this.under(px, py), g = this.stage.pick(px, py); if (!e && this.stage.pickActor(px, py) === 'p:' + S.s.leader) return;
    const from = this.cell();
    if (e) { if (Math.hypot(e.x - S.s.pos.x, e.z - S.s.pos.z) <= (e.r ?? 1.9)) { this.interact(e); return; } const r = e.r ?? 1.9; let best: P[] | null = null; for (let z = Math.floor(e.z - r); z <= e.z + r; z++) for (let x = Math.floor(e.x - r); x <= e.x + r; x++) if (Math.hypot(x - e.x, z - e.z) <= r * 0.95 && !S.level.blocked(x, z)) { const p = S.level.path(from, { x, z }); if (p && (!best || p.length < best.length)) best = p; } if (best) this.auto = { path: best.slice(1), then: e }; return; }
    if (!g) return; const p = S.level.path(from, { x: Math.round(g.x), z: Math.round(g.z) }); if (p) { this.auto = { path: p.slice(1) }; if (p.length > 1) this.stage.ring(Math.round(g.x), Math.round(g.z), 0.4, '#ffe0a0', 0.5); }
  }

  // --- scontro ---
  private aid(u: Unit) { return u.hero ? 'p:' + u.hero : 'u:' + u.id; }
  private async fight(id: string): Promise<string | undefined> {
    const S = this.ses!, g = this.gen, st = this.stage; this.dlg.close(); st.dialogue(undefined); this.mode = 'scontro'; this.hud.root.classList.add('fight'); this.hud.root.classList.remove('quiet'); this.sound.play('turno');
    const c = this.c = S.startCombat(id, { emit: async e => { await this.show(e); if (g !== this.gen) await never(); }, react: async (u, t, x, o) => { const r = await askReaction(t, x, o); if (g !== this.gen) await never(); return r; } });
    for (const u of c.units) if (u.side === 'enemy' && !u.hero) for (const k of [...st.actors.keys()]) if (k.startsWith('e:') && (st.actors.get(k)!.model === u.model)) st.removeActor(k);
    this.cui.show(c); st.bias = -0.8; st.zoomT = Math.max(st.zoomT, 19); const ps: Promise<void>[] = [];
    for (const u of c.units) { if (u.delay > 0) continue; const k = this.aid(u); const a = st.actor(k, u.model, u.x, u.z, 0); a.pose = 'guardia'; a.gaze = undefined; if (this.fast) a.stow(true); else a.draw(); if (u.hero) { const f = { x: a.root.position.x, z: a.root.position.z }, p = S.level.path(this.cell(f), u); ps.push(st.glide(k, p ? [f, ...p] : [u, u], 5)); if (!p) st.place(k, u.x, u.z); } }
    await Promise.all(ps); for (const u of c.units) { const f = c.foes(u)[0]; if (f && u.delay <= 0) st.actors.get(this.aid(u))?.face(f.x, f.z); }
    const goal = c.enc.goal; if (goal.type === 'fuga') { const cs: P[] = []; for (let z = goal.cells.z; z < goal.cells.z + goal.cells.h; z++) for (let x = goal.cells.x; x < goal.cells.x + goal.cells.w; x++) if (!S.level.blocked(x, z)) cs.push({ x, z }); st.cells('uscita', cs, '#7dffc0', 0.28); }
    this.tip('scontro', 'Clicca una cella azzurra per muoverti, un’azione e poi il bersaglio per agire. L’obiettivo è scritto in alto: non è sempre abbattere tutti. T chiude il turno.');
    this.busy = true; await c.start(); this.busy = false; if (c.cur?.side === 'party') st.focusT = this.frame(c.cur); this.plan();
    await new Promise<void>(r => { const t = setInterval(() => { if (g !== this.gen) clearInterval(t); else if (c.result) { clearInterval(t); r(); } }, 50); }); await this.wait(900);
    const names = { vittoria: c.enc.winText ?? 'Obiettivo raggiunto', sconfitta: 'Lo scontro è perduto', speciale: 'Risolto senza vincere con le armi', resa: 'Si arrendono', ritirata: 'Vi ritirate' }; this.sound.play(c.result === 'sconfitta' ? 'fallimento' : 'successo'); await this.veil(c.enc.name, names[c.result!], 1500);
    const next = S.commitCombat(c); this.c = undefined; st.bias = 0.7; this.cui.show(); this.clearPlates(); for (const k of ['celle', 'bersagli', 'percorso', 'uscita', 'cursore']) st.clearOverlay(k); st.darkness(); this.hud.root.classList.remove('fight'); for (const h2 of ['aldren', 'myros', 'vala', 'jhoren']) if (!S.s.party.includes(h2 as HeroId)) st.removeActor('p:' + h2); this.resetParty(); this.syncEntities(); this.mode = 'dialogo'; this.hud.root.classList.add('quiet'); this.signalHud(); return next;
  }
  private signalHud() { this.hud.update(this.ses!.s, this.goal()); }
  private async show(e: CombatEvent) {
    const st = this.stage, c = this.c!, sp = this.set.still ? 0.6 : 1; this.cui.vita(); const pop = (u: Unit, t: string, cls: string) => { const q = st.screen(u.x, st.y(u.x, u.z) + 1.9, u.z); this.cui.float(q.x, q.y, t, cls); }; const A = (u: Unit) => st.actors.get(this.aid(u)); const look = (u: P) => { st.focusT = { x: u.x, z: u.z }; };
    switch (e.t) {
      case 'round': this.cui.line(`— Round ${e.n} —`, 'nota'); break;
      case 'turn': for (const u of c.units) A(u)?.setGlow(u === e.u ? (u.side === 'party' ? '#ffd78a' : '#ff6a70') : undefined); if (e.u.side === 'party') st.focusT = this.frame(e.u); else look(e.u); this.cur = { x: e.u.x, z: e.u.z }; if (e.u.side === 'party') this.sound.play('turno'); this.cui.update(c, undefined, true); await this.wait(e.u.side === 'party' ? 200 : 480 * sp); break;
      case 'move': look(e.u); if (e.path[0].x === e.path.at(-1)!.x && e.path[0].z === e.path.at(-1)!.z) { this.sound.play('magia'); const a = A(e.u); if (a) st.burst(a.root.position.x, a.root.position.z, 0.9, '#9fd0ff'); st.place(this.aid(e.u), e.u.x, e.u.z); st.burst(e.u.x, e.u.z, 0.9, '#9fd0ff'); await this.wait(250); } else { this.sound.play('passo_pietra'); if (this.fast) st.place(this.aid(e.u), e.u.x, e.u.z); else await st.glide(this.aid(e.u), e.path, HOLLOW[e.u.model] === 1 ? 2.8 : 5.2); } break;
      case 'attack': { const a = A(e.u), b = A(e.target); a?.face(e.target.x, e.target.z); if (e.u.hero && !e.ranged) b?.face(e.u.x, e.u.z); this.sound.play(e.ranged ? 'magia' : 'fendente'); if (this.fast) break; let done: Promise<void> | undefined; await new Promise<void>(r => { done = a?.play(e.ranged ? 'lancio' : 'attacco', undefined, r); if (!a) r(); }); void done; if (e.ranged) await st.bolt(e.u, e.target, '#d8e0ea'); if (e.hit) { if (b && b.pose !== 'terra') b.fallen = e.crit ? 'sbalzo' : 'cade'; this.sound.play(e.crit ? 'critico' : 'colpo'); void b?.play('colpito'); if (a && b) { a.hold = b.hold = this.set.still ? 0 : e.crit ? 0.13 : 0.065; } st.burst(e.target.x, e.target.z, 1, e.crit ? '#ffd080' : '#c04048', e.crit ? 30 : 14); st.shake = Math.max(st.shake, e.crit ? 0.9 : 0.4); if (e.crit) pop(e.target, 'Critico', 'crit'); } else { void b?.play(e.ranged || !LOOKS[b.model]?.weapon || Math.random() < 0.35 ? 'schiva' : 'para'); this.sound.play('mancato'); pop(e.target, 'Mancato', 'miss'); } await this.wait(260 * sp); break; }
      case 'damage': pop(e.u, `−${e.n}`, 'dmg'); this.sound.play('ferita'); await this.wait(330 * sp); break;
      case 'heal': pop(e.u, `+${e.n}`, 'heal'); this.sound.play('cura'); st.burst(e.u.x, e.u.z, 0.5, '#ffe6a0', 20, 1, 0.2); { const a = A(e.u); if (a && a.pose === 'terra') { a.pose = 'guardia'; void a.play('alzati'); } } await this.wait(330 * sp); break;
      case 'cond': if (e.on) { pop(e.u, COND_NAME[e.c], 'cond'); await this.wait(160 * sp); } break;
      case 'spell': { const a = A(e.u); const t = e.target ?? e.cell; if (t && t !== e.u) a?.face(t.x, t.z); this.sound.play(['oscurita', 'comando', 'presenza', 'sussurri', 'blocca_persona'].includes(e.spell) ? 'oscuro' : e.spell === 'fulmine' ? 'crollo' : 'magia'); if (e.spell === 'fulmine') st.ring(e.u.x, e.u.z, 1.6, '#eaf4ff'); st.ring(e.u.x, e.u.z, 1, '#a9c8ff'); if (this.fast) break; await new Promise<void>(r => { void a?.play('lancio', undefined, r); if (!a) r(); }); if (t && t !== e.u) await st.bolt(e.u, t, e.spell === 'fulmine' ? '#f4fbff' : e.u.side === 'party' ? '#9fc8ff' : '#ff8a90'); if (t) st.ring(t.x, t.z, 0.8, '#d0e0ff'); if (e.spell === 'fulmine') for (const u of c.units) { const q = A(u); if (q && u.side !== e.u.side && q.pose !== 'terra') q.fallen = 'sbalzo'; } break; }
      case 'down': case 'out': { const a = A(e.u); if (a) { if (e.u.out === 'arreso') { a.pose = 'ginocchio'; a.stow(false); } else if (e.u.out === 'fuggito') { a.pose = 'svanito'; st.removeActor(this.aid(e.u)); } else { a.pose = 'terra'; this.sound.play('caduta'); void a.play('cadi'); } a.setGlow(); } await this.wait(500 * sp); break; }
      case 'spawn': { const a = st.actor(this.aid(e.u), e.u.model, e.u.x, e.u.z); a.pose = 'guardia'; st.burst(e.u.x, e.u.z, 0.1, '#7a8078', 26, 2.4); this.sound.play('crollo'); look(e.u); await this.wait(480 * sp); break; }
      case 'log': this.cui.line(e.text, e.tone); break; case 'roll': this.cui.line(e.text, 'dado'); if (!this.hud.log.hidden) this.hud.renderLog(c.s); break;
      case 'zone': st.darkness(c.darkness); break; case 'end': this.armed = undefined; break;
    }
    if (this.gen && this.c) { this.hud.update(c.s.party ? this.liveState(c) : c.s, ''); }
  }
  /** Il gruppo mostrato in scontro legge i PF delle unità, non quelli salvati prima. */
  private liveState(c: Combat): GameState { const s = { ...c.s, heroes: { ...c.s.heroes }, map: this.ses!.s.map }; for (const u of c.units) if (u.hero) s.heroes[u.hero] = { ...s.heroes[u.hero], hp: u.hp, tempHp: u.temp }; return s; }
  private plan() {
    const c = this.c; if (!c || c.result) return; const u = c.cur, st = this.stage; st.clearOverlay('celle'); st.clearOverlay('bersagli'); this.reach.clear(); this.tgt = []; if (u.side !== 'party') return;
    if (!this.armed) { const cs: P[] = []; for (const i of c.reachable().keys()) { const x = i % c.level.w, z = Math.floor(i / c.level.w); if ((x !== u.x || z !== u.z) && !c.occ(x, z)) { cs.push({ x, z }); this.reach.add(`${x},${z}`); } } st.cells('celle', cs, '#a9ccff', 0.15); }
    else { const a = this.armed; if (a.target === 'cella') { const cs: P[] = []; for (let z = u.z - a.range; z <= u.z + a.range; z++) for (let x = u.x - a.range; x <= u.x + a.range; x++) if (c.cellOk(a.id, x, z)) { cs.push({ x, z }); this.reach.add(`${x},${z}`); } st.cells('celle', cs, '#b49aff', 0.24); } else { this.tgt = c.targets(a.id); st.cells('bersagli', this.tgt, a.target === 'nemico' ? '#ff5a60' : '#7dffa8', 0.42); if (this.tgt[0]) this.cur = { x: this.tgt[0].x, z: this.tgt[0].z }; } }
    this.cui.update(c, this.armed?.id, this.busy); this.hud.update(this.liveState(c), '');
  }
  private async run(f: () => Promise<unknown>) { if (this.busy || !this.c || this.c.result) return; const g = this.gen; this.busy = true; this.stage.clearOverlay('percorso'); this.stage.clearOverlay('celle'); this.stage.clearOverlay('bersagli'); this.cui.update(this.c, this.armed?.id, true); await f(); if (g !== this.gen) return; this.busy = false; if (this.c && !this.c.result) { const u = this.c.cur; this.stage.focusT = this.frame(u); this.cur = { x: u.x, z: u.z }; this.plan(); } }
  private arm(a: ActionView) {
    if (this.busy || !this.c) return; if (this.armed?.id === a.id) { this.disarm(); return; } this.sound.play('ui');
    if (a.target === 'nessuno') { this.armed = undefined; void this.run(() => this.c!.act(a.id)); return; } if (a.target !== 'cella' && !this.c.targets(a.id).length) { this.cui.say(`${a.label}: nessun bersaglio a portata o in vista. Avvicinati.`); this.armed = undefined; this.plan(); return; }
    this.armed = a; this.plan(); this.cui.say(`${a.label}: scegli ${a.target === 'cella' ? 'una cella' : 'un bersaglio'} (Esc annulla)`);
  }
  private disarm() { this.armed = undefined; this.plan(); }
  private endTurn() { if (!this.busy && this.c?.cur.side === 'party') { this.armed = undefined; void this.run(() => this.c!.endPlayerTurn()); } }
  private async retreat() { if (this.busy || !this.c) return; if (await confirmBox(this.c.enc.retreat!.label, 'Lo scontro si interrompe. Il racconto ne terrà conto.', 'Ritirarsi')) void this.run(() => this.c!.retreat()); }
  private confirmAt(p: P) {
    const c = this.c; if (!c || this.busy || c.cur.side !== 'party') return; const u = c.at(p.x, p.z), a = this.armed;
    if (a) { if (a.target === 'cella') { if (c.cellOk(a.id, p.x, p.z)) { this.armed = undefined; void this.run(() => c.act(a.id, p)); } else this.cui.say('Quella cella non è valida.'); } else if (u && this.tgt.includes(u)) { this.armed = undefined; void this.run(() => c.act(a.id, u)); } else this.cui.say('Non è un bersaglio valido.'); return; }
    if (u && u.side === 'enemy') { const q = ['attacca', 'lancia'].find(i => c.targets(i).includes(u)); if (q) void this.run(() => c.act(q, u)); else this.cui.say(`${u.name} è fuori portata.`); return; }
    if (this.reach.has(`${p.x},${p.z}`)) void this.run(() => c.moveTo(p.x, p.z)); else if (p.x !== c.cur.x || p.z !== c.cur.z) this.cui.say('Troppo lontano per questo turno.');
  }
  private combatFrame() {
    const c = this.c!, st = this.stage, mine = !this.busy && c.cur?.side === 'party' && !c.result; const f = this.hover ?? this.cur;
    for (const u of c.units) { const gone = u.delay > 0 || ['morto', 'fuggito'].includes(u.out); let e = this.plates.get(u.id); if (gone) { e?.remove(); this.plates.delete(u.id); continue; } if (!e) { e = h('div', { class: `plate ${u.side === 'party' ? 'noi' : 'enemy'}` }, h('span', null, u.name), h('i', null, h('u'), h('b'))); this.plates.set(u.id, e); this.cui.root.prepend(e); } const a = st.actors.get(this.aid(u)); if (!a) continue; const p = a.root.position, q = st.screen(p.x, p.y + (u.model === 'lama' ? 1.6 : 2.05), p.z); e.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-100%)`; for (const q of e.lastChild!.childNodes) (q as HTMLElement).style.width = `${u.hp / u.maxHp * 100}%`; e.classList.toggle('hot', f.x === u.x && f.z === u.z); }
    if (mine) {
      const p = this.hover ?? this.cur, key = `${p.x},${p.z},${this.armed?.id},${c.cur.id},${c.cur.x},${c.cur.z}`; if (key !== this.hk) { this.hk = key; if (c.level.inside(p.x, p.z) && !c.level.blocked(p.x, p.z)) st.cells('cursore', [p], '#ffffff', 0.12); else st.clearOverlay('cursore'); const path = !this.armed && this.reach.has(`${p.x},${p.z}`) ? c.pathTo(c.cur, p.x, p.z) : null; if (path) { st.dots('percorso', path, '#cfe2ff'); if (this.hover) this.cui.say(`Spostamento: ${((path.length - 1) * 1.5).toLocaleString('it-IT')} m`); } else st.clearOverlay('percorso'); const t = c.at(p.x, p.z); if (t && t.side === 'enemy') { const id = this.armed?.id ?? 'attacca', w = c.weapon(c.cur, id === 'lancia'); const r = ['attacca', 'lancia'].includes(id) && w ? c.hitChance(c.cur, t, w.bonus, w.ranged) : undefined; this.cui.say(`${t.name} · PF ${t.hp}/${t.maxHp} · CA ${c.ac(t)}${r ? ` · colpire ${Math.round(r.p * 100)}%${r.mode !== 'normale' ? ` (${r.mode}: ${r.why.join(', ')})` : ''}` : ''}${t.def ? ` — ${t.def.note.replace(/\s*\[umano\]/, '')}` : ''}`); } }
    } else { st.clearOverlay('cursore'); this.hk = ''; }
    const t = this.stage.focusT; if (t) { const y = st.y(t.x, t.z); st.focus.x += (t.x - st.focus.x) * Math.min(1, this.dt * 4); st.focus.z += (t.z - st.focus.z) * Math.min(1, this.dt * 4); st.focus.y += (y - st.focus.y) * Math.min(1, this.dt * 4); }
  }
  private hk = '';
  /** A inizio turno l’inquadratura si sposta un poco verso l’avversario più vicino, così resta visibile sopra i comandi. */
  private frame(u: Unit): P { const f = this.c!.foes(u).sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0]; if (!f) return { x: u.x, z: u.z }; const d = Math.hypot(f.x - u.x, f.z - u.z), k = Math.min(0.42, 4 / Math.max(d, 0.1)); return { x: u.x + (f.x - u.x) * k, z: u.z + (f.z - u.z) * k }; }
  private clearPlates() { for (const e of this.plates.values()) e.remove(); this.plates.clear(); }

  // --- comandi ---
  private axis = [0, 0];
  private bind(cv: HTMLCanvasElement) {
    addEventListener('pointerdown', () => this.sound.unlock(), { capture: true }); let drag: { x: number; y: number; yaw: number; far: boolean; b: number } | undefined;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { (document.activeElement as HTMLElement)?.blur?.(); drag = { x: e.clientX, y: e.clientY, yaw: this.stage.yawT, far: false, b: e.button }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointerleave', () => (this.mouse = undefined)); cv.addEventListener('pointermove', e => { this.mouse = e.pointerType === 'mouse' ? { x: e.clientX, z: e.clientY } : undefined; if (drag) { if (Math.abs(e.clientX - drag.x) > 8) drag.far = true; if (drag.far && (drag.b === 2 || e.pointerType === 'touch')) this.stage.yawT = drag.yaw - (e.clientX - drag.x) * 0.006; } if (this.mode === 'scontro' && this.c) { const g = this.pickCell(e.clientX, e.clientY); this.hover = g; } });
    cv.addEventListener('pointerup', e => { const d = drag; drag = undefined; if (!d || (d.far && (d.b === 2 || e.pointerType === 'touch')) || this.panel) return; if (d.b === 2) { if (this.armed) this.disarm(); return; } if (this.mode === 'esplora') this.click(e.clientX, e.clientY); else if (this.mode === 'scontro') { const g = this.pickCell(e.clientX, e.clientY); if (g) { this.cur = g; this.confirmAt(g); } } else if (this.mode === 'dialogo') this.dlg.next(); });
    cv.addEventListener('wheel', e => { this.stage.zoomT = Math.max(9, Math.min(26, this.stage.zoomT + Math.sign(e.deltaY) * 1.4)); }, { passive: true });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear()); addEventListener('keydown', e => this.key(e));
  }
  private pickCell(x: number, y: number): P | undefined { const id = this.stage.pickActor(x, y); if (id) { const u = this.c!.units.find(q => this.aid(q) === id && q.delay <= 0); if (u) return { x: u.x, z: u.z }; } const g = this.stage.pick(x, y); return g && { x: Math.round(g.x), z: Math.round(g.z) }; }
  private key(e: KeyboardEvent) {
    this.sound.unlock(); if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code, top = topLayer(), tag = (e.target as HTMLElement).tagName, arrow = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, [number, number]>)[k]; const dig = /^(Digit|Numpad)([1-9])$/.exec(k);
    if (k === 'Escape') { e.preventDefault(); this.esc(); return; }
    if ((k === 'Enter' || k === 'Space') && (e.repeat || ((e.target as HTMLElement).matches?.('.opt') && performance.now() < this.dlg.readyAt))) { e.preventDefault(); return; }
    if (top) {
      if (arrow && !(tag === 'INPUT' && (e.target as HTMLInputElement).type === 'range' && arrow[0]) && tag !== 'SELECT') { e.preventDefault(); if (top.classList.contains('ending') && arrow[1]) { top.querySelector('.scroll')!.scrollTop += arrow[1] * 90; return; } moveFocus(...arrow, top); return; }
      if (top.classList.contains('dlg')) { if (dig) { this.dlg.pickNumber(+dig[2]); return; } if (k === 'KeyJ') { this.openJournal(); return; } if (k === 'KeyL') { this.toggleLog(); return; } if ((k === 'Space' || k === 'KeyF' || k === 'Enter') && !e.repeat && tag !== 'BUTTON') { e.preventDefault(); this.dlg.next(); } else if (k === 'KeyF' && !e.repeat) (document.activeElement as HTMLElement).click(); }
      if (k === 'KeyJ' && top.classList.contains('journal')) this.back(); return;
    }
    if (k === 'KeyL') { this.toggleLog(); return; } if (k === 'KeyJ') { this.openJournal(); return; } if (k === 'KeyM') { this.openJournal('mappa'); return; } if (k === 'KeyI') { this.openJournal('inventario'); return; }
    if (k === 'KeyQ') { this.stage.yawT -= Math.PI / 4; return; } if (k === 'KeyE') { this.stage.yawT += Math.PI / 4; return; }
    if (this.mode === 'esplora') {
      if (k === 'F5') { e.preventDefault(); return; } if ((k === 'KeyF' || k === 'Space' || k === 'Enter') && !e.repeat) { if (tag === 'BUTTON' && k !== 'KeyF') return; e.preventDefault(); this.interact(); return; } if (dig && +dig[2] <= 4) { const p = this.ses!.s.party[+dig[2] - 1]; if (p) this.lead(p); return; } if (k === 'Tab') { e.preventDefault(); this.nextLead(); return; } if (arrow) e.preventDefault(); this.keys.add(k);
    } else if (this.mode === 'scontro') { if (dig) { const a = this.cui.list[+dig[2] - 1]; if (a?.enabled) this.arm(a); else if (a?.reason) this.cui.say(a.reason); } else if (k === 'KeyT' && !e.repeat) this.endTurn(); else if (arrow) { e.preventDefault(); this.hover = undefined; this.cursor(...arrow); } else if ((k === 'Enter' || k === 'Space') && tag !== 'BUTTON' && !e.repeat) { e.preventDefault(); this.confirmAt(this.cur); } }
  }
  private nextLead() { const s = this.ses!.s, i = s.party.indexOf(s.leader); this.lead(s.party[(i + 1) % s.party.length]); }
  private esc() { const p = topLayer(); if (p?.classList.contains('confirm') || p?.classList.contains('react')) { (p.querySelector('.back') as HTMLElement)?.click(); return; } if (this.mode === 'fine') { if (p && !p.classList.contains('ending')) { p.remove(); } return; } if (this.panel) { this.back(); return; } if (this.mode === 'scontro' && this.armed) { this.disarm(); return; } this.openMenu(); }
  /** Cursore da tastiera o controller, relativo alla camera. */
  private cursor(dx: number, dy: number) { if (this.armed && this.tgt.length) { const i = this.tgt.findIndex(t => t.x === this.cur.x && t.z === this.cur.z), t = this.tgt[(i + (dx + dy > 0 ? 1 : -1) + this.tgt.length) % this.tgt.length]; this.cur = { x: t.x, z: t.z }; } else { const y = this.stage.yaw, x = dx * Math.cos(y) + dy * Math.sin(y), z = -dx * Math.sin(y) + dy * Math.cos(y), n = { x: this.cur.x + Math.round(x * 1.05), z: this.cur.z + Math.round(z * 1.05) }; if (this.c!.level.inside(n.x, n.z)) this.cur = n; } this.stage.focusT = { ...this.cur }; }
  private gamepad(dt: number) {
    const g = navigator.getGamepads?.().find(x => x?.connected); this.axis = [0, 0]; if (!g) return; const dz = (v: number) => (Math.abs(v) > 0.22 ? v : 0), b = g.buttons.map(x => x.pressed), hit = (i: number) => b[i] && !this.pad[i]; const lx = dz(g.axes[0] ?? 0), ly = dz(g.axes[1] ?? 0), rx = dz(g.axes[2] ?? 0), ry = dz(g.axes[3] ?? 0); const top = topLayer(); this.padRepeat -= dt; let nx = (b[15] ? 1 : 0) - (b[14] ? 1 : 0), ny = (b[13] ? 1 : 0) - (b[12] ? 1 : 0); if (!nx && !ny && (top || this.mode === 'scontro')) { if (Math.abs(lx) > 0.6) nx = Math.sign(lx); else if (Math.abs(ly) > 0.6) ny = Math.sign(ly); } const nav = (nx || ny) && this.padRepeat <= 0; if (nav) this.padRepeat = 0.19; if (!nx && !ny) this.padRepeat = 0;
    if (b.some((v, i) => v && !this.pad[i])) this.sound.unlock();
    if (top) { const f = document.activeElement as HTMLInputElement; if (nav) { if (f?.type === 'range' && nx) { nx > 0 ? f.stepUp() : f.stepDown(); f.dispatchEvent(new Event('input')); } else moveFocus(nx, ny, top); } if (hit(0) && !(f?.matches('.opt') && performance.now() < this.dlg.readyAt)) { if (top.contains(f)) f.click(); else moveFocus(0, 1, top); } if (hit(1) || hit(9)) this.esc(); const sc = top.querySelector('.scroll, .jbody, .sheet'); if (sc && ry) sc.scrollTop += ry * 900 * dt; }
    else { this.stage.yawT -= rx * dt * 2.4; this.stage.zoomT = Math.max(9, Math.min(26, this.stage.zoomT + ry * dt * 12)); if (hit(9)) this.openMenu(); if (hit(8)) this.toggleLog(); if (this.mode === 'esplora') { this.axis = [lx, ly]; if (hit(0)) this.interact(); if (hit(2)) this.openJournal(); if (hit(3)) this.nextLead(); } else if (this.mode === 'scontro') { if (nav) { this.hover = undefined; this.cursor(nx, ny); } if (hit(4)) this.cui.move(-1); if (hit(5)) this.cui.move(1); if (hit(2)) { const a = this.cui.list[this.cui.sel]; if (a?.enabled) this.arm(a); } if (hit(0)) this.confirmAt(this.cur); if (hit(1) && this.armed) this.disarm(); if (hit(3)) this.endTurn(); } }
    this.pad = b;
  }
  private marks() { const S = this.ses!; return S.signs().map(e => ({ x: e.x, z: e.z, exit: e.kind === 'uscita', person: e.kind === 'npc', seen: this.old(e) })); }
  private bigMap(): HTMLCanvasElement { const l = this.ses!.level, k = Math.max(8, Math.floor(860 / Math.max(l.w, l.h))), base = chart(l, k), c = h('canvas', { width: base.width, height: base.height, class: 'bigmap' }), g = c.getContext('2d')!; g.drawImage(base, 0, 0); for (const m of this.marks()) mark(g, m, (m.x + 0.5) * k, (m.z + 0.5) * k, k * 0.42); const p = this.ses!.s.pos; g.translate((p.x + 0.5) * k, (p.z + 0.5) * k); g.rotate(-p.rot); arrow(g, k / 11); return c; }

  private loop() {
    requestAnimationFrame(() => this.loop()); const now = performance.now(), dt = this.dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.frames++; this.gamepad(dt); if (!this.ses) return;
    if (this.mode === 'esplora') { if (this.fast) for (let i = 0; i < 12 && this.mode === 'esplora'; i++) this.explore(0.04); else this.explore(dt); } else if (this.mode === 'scontro' && this.c) this.combatFrame(); if (this.mode !== 'esplora') { this.ses.s.playSeconds += dt; this.dir = undefined; this.pace = 0.35; }
    this.stage.frame(dt, !this.fast || this.frames % 20 === 0); this.signs(); if (this.frames % 5 === 0) this.aim(); const s = this.ses.s; if (this.frames % 3 === 0 && !this.hud.root.hidden) { const foes = this.c?.units.filter(u => u.side === 'enemy' && this.c!.alive(u)).map(u => ({ x: u.x, z: u.z, exit: false, foe: true })) ?? this.marks(); const at = this.c?.cur ?? s.pos; this.hud.minimap(this.ses.level, at, this.stage.yaw, foes, s.pos.rot); if (this.mode === 'esplora') this.hud.update(s, this.goal()); }
  }
}
void HERO;
