import { bust, h, img, fmtTime, vita } from './dom';
import { die, icon } from './icons';
import { arrow, chart, mark, type Mark } from './mappa';
import { Segni } from './segni';
import { LOOKS } from '../render/characters';
import { HERO, ITEMS, MAPS, SPEAKERS } from '../core/data';
import type { GameState, HeroId, RollEntry } from '../core/types';
import type { ChoiceView, NodeView, Resolution } from '../core/narrative';
import { canInspire, canPortent, chanceWord, type CheckOptions } from '../core/rules';
import type { Level } from '../core/level';
import type { Settings } from '../game/settings';

const sign = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`);
export const rollText = (r: RollEntry) => { const d = r.dice.length ? `${r.dice.join(' / ')}${r.mode !== 'normale' ? ` (${r.mode})` : ''}` : '—'; return `${d}${r.mod ? ` ${sign(r.mod)}` : ''}${r.extra ? ` · ${r.extra}` : ''}${r.substitution ? ` · ${r.substitution}` : ''} = ${r.total}${r.dc !== undefined ? ` contro ${/Attacco/.test(r.kind) ? 'CA' : 'CD'} ${r.dc}` : ''}`; };

export class Hud {
  root = h('div', { class: 'hud', hidden: true }); corner = h('div', { class: 'corner' }); party = h('div', { class: 'party', role: 'group', 'aria-label': 'Gruppo' }); place = h('div', { class: 'place' }); map = h('canvas', { class: 'minimap', width: 176, height: 176, 'aria-label': 'Minimappa' }); needle = h('span', { class: 'needle' }, 'N'); prompt = h('button', { class: 'prompt', hidden: true }); signs = new Segni(); toasts = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); log = h('div', { class: 'log', hidden: true }); goal = h('div', { class: 'goal' }); tip = h('div', { class: 'tip', hidden: true });
  onLeader?: (id: HeroId) => void; private key = '';
  constructor(btns: { journal: () => void; menu: () => void; log: () => void }) {
    const tools = h('div', { class: 'tools' }, ...([['diario', 'Diario', 'J', btns.journal, 'Diario (J)'], ['d20', 'Dadi', 'L', btns.log, 'Registro dei dadi (L)'], ['menu', 'Menu', 'Esc', btns.menu, 'Menu (Esc)']] as const).map(([i, t, k, f, ti]) => h('button', { onclick: f, title: ti }, icon(i), h('span', null, t), h('kbd', null, k))));
    this.corner.append(h('div', { class: 'mapwrap' }, this.map, this.needle), tools);
    this.root.append(this.signs.root, this.place, this.corner, this.party, this.prompt, this.log, this.goal, this.tip); document.getElementById('ui')!.append(this.root, this.toasts);
  }
  toast(text: string, tone = '') { const e = h('div', { class: `toast ${tone}` }, text); this.toasts.append(e); while (this.toasts.children.length > 6) this.toasts.firstChild!.remove(); setTimeout(() => e.classList.add('via'), 4600); setTimeout(() => e.remove(), 5300); }
  update(s: GameState, goal: string) {
    const key = JSON.stringify([s.party, s.leader, s.party.map(p => { const x = s.heroes[p]; return [x.hp, x.tempHp, x.slots, x.resources, x.portent]; }), s.time, s.map, goal]); if (key === this.key) return; this.key = key; const m = MAPS[s.map];
    this.place.replaceChildren(h('strong', null, m.name), h('i', { class: 'fregio' }), h('span', null, `${m.subtitle} · ${fmtTime(s.time)} dall’alba`)); this.goal.replaceChildren(...(goal ? [h('small', null, 'Obiettivo'), document.createTextNode(goal)] : [])); this.goal.hidden = !goal;
    this.party.replaceChildren(...s.party.map((id, i) => { const x = s.heroes[id], d = HERO[id], pc = Math.round(x.hp / x.maxHp * 100); return h('button', { class: `card ${id === s.leader ? 'lead' : ''}`, onclick: () => this.onLeader?.(id), title: `${d.name}: guida il gruppo (${i + 1})`, 'aria-pressed': String(id === s.leader) }, h('span', { class: 'arco' }, img(d.portrait, 'face'), h('kbd', null, String(i + 1))), h('span', { class: 'who' }, d.name, h('small', null, `${x.hp}/${x.maxHp} PF${x.tempHp ? ` +${x.tempHp}` : ''}`)), vita('h' + id, pc), d.slots.some(Boolean) && h('span', { class: 'slots', title: 'Slot incantesimo' }, ...d.slots.flatMap((mx, l) => mx ? [h('span', null, ...Array.from({ length: mx }, (_, q) => h('i', { class: q < x.slots[l] ? 'on' : '' })))] : [])), id === 'vala' && x.portent.length > 0 && h('span', { class: 'portent', title: 'Dadi di Portento' }, ...x.portent.map(p => h('b', null, String(p)))), id === 'jhoren' && h('span', { class: 'portent', title: 'Ispirazione Bardica' }, h('b', null, `d8×${x.resources.ispirazione}`))); }));
  }
  minimap(level: Level, pos: { x: number; z: number }, yaw: number, marks: Mark[], facing: number) {
    const c = this.map.getContext('2d')!, W = 176, k = 6, base = chart(level, k);
    c.clearRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 2, 0, 7); c.clip(); c.fillStyle = '#d3bf92'; c.fillRect(0, 0, W, W); c.translate(W / 2, W / 2); c.rotate(yaw); c.translate(-(pos.x + 0.5) * k, -(pos.z + 0.5) * k); c.drawImage(base, 0, 0);
    for (const m of marks) mark(c, m, (m.x + 0.5) * k, (m.z + 0.5) * k, 3.6); c.translate((pos.x + 0.5) * k, (pos.z + 0.5) * k); c.rotate(-facing); arrow(c, 1); c.restore(); const a = yaw - Math.PI / 2; this.needle.style.transform = `translate(${Math.cos(a) * 72}px, ${Math.sin(a) * 72}px)`; this.corner.style.setProperty('--nord', `${yaw}rad`);
  }
  renderLog(s: GameState) { this.log.replaceChildren(h('h3', null, 'Registro dei dadi'), h('p', { class: 'dim' }, `Seme della partita: ${s.seed}`), h('ol', null, ...s.rolls.slice(-60).reverse().map(r => h('li', { class: r.success === undefined ? '' : r.success ? 'ok' : 'ko' }, h('b', null, `${r.actor} · ${r.kind}`), h('span', null, rollText(r)), r.effect && h('em', null, r.effect))))); }
}

/** Finestra di dialogo: ritratto, battute, scelte numerate, prova dichiarata prima del tiro. */
export class Dialogue {
  root = h('div', { class: 'dlg layer', hidden: true, role: 'dialog', 'aria-label': 'Dialogo' }); private face = h('div', { class: 'portrait' }); private name = h('div', { class: 'name' }); private text = h('div', { class: 'text', 'aria-live': 'polite' }); private opts = h('div', { class: 'opts' }); private art = h('div', { class: 'art', hidden: true }); private dice = h('div', { class: 'dice layer', hidden: true }); private typing = 0; private full = ''; private advance?: () => void; open = false; /** Prima di questo istante Invio non conferma: evita scelte involontarie. */ readyAt = 0;
  constructor(private set: () => Settings, private sfx: (k: string) => void) { this.root.dataset.z = '10'; this.dice.dataset.z = '20'; this.root.append(this.face, h('div', { class: 'body' }, this.name, this.text, this.opts)); document.getElementById('ui')!.append(this.art, this.root, this.dice); this.root.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('button')) this.next(); }); }
  get choosing() { return this.open && !this.advance; }
  next() { if (this.typing) { clearInterval(this.typing); this.typing = 0; this.text.replaceChildren(...para(this.full)); return; } const a = this.advance; if (a) { this.advance = undefined; a(); } }
  close() { clearInterval(this.typing); this.typing = 0; this.dice.hidden = true; this.open = false; this.root.hidden = true; this.art.hidden = true; this.advance = undefined; this.text.replaceChildren(); this.name.textContent = ''; this.face.replaceChildren(); }
  setArt(a?: string) { if (!a) { this.art.hidden = true; return; } this.art.replaceChildren(img(a)); this.art.hidden = false; }
  say(who: string | undefined, text: string): Promise<void> {
    this.open = true; this.root.hidden = false; this.opts.replaceChildren(); const sp = who ? SPEAKERS[who] : undefined; this.root.classList.toggle('narr', !sp); this.name.textContent = sp?.name ?? ''; this.name.style.color = sp?.color ?? ''; this.face.replaceChildren(...(sp?.portrait ? [img(sp.portrait, '', sp.name)] : sp && LOOKS[who!] ? [bust(who!, undefined, '', sp.name)] : sp ? [h('span', { class: 'sigil' }, icon(who === 'pergamena' ? 'diario' : 'sussurri'))] : [])); this.face.hidden = !sp; this.full = text; clearInterval(this.typing); this.typing = 0;
    if (this.set().still) this.text.replaceChildren(...para(text)); else { let i = 0; this.text.replaceChildren(); const t = document.createTextNode(''); const p = h('p', null, t); this.text.append(p); this.typing = window.setInterval(() => { i += Math.max(1, Math.round(2 * this.set().speed)); t.data = text.slice(0, i); if (i >= text.length) { clearInterval(this.typing); this.typing = 0; this.text.replaceChildren(...para(text)); } }, 16); }
    const b = h('button', { class: 'go', onclick: () => this.next() }, 'Continua', h('kbd', null, 'Invio')); this.opts.append(b); b.focus({ preventScroll: true }); return new Promise(r => { this.advance = r; });
  }
  choose(v: NodeView, s: GameState): Promise<{ c: ChoiceView; o: CheckOptions }> {
    this.root.hidden = false;
    this.readyAt = performance.now() + 450; this.advance = undefined; const o: CheckOptions = {}, set = this.set(); const anyCheck = v.choices.some(c => c.plan && c.enabled);
    return new Promise(res => {
      const extra = h('div', { class: 'aid' }); const draw = () => extra.replaceChildren(...(anyCheck ? [h('span', null, 'Prima di un tiro:'), ...(canPortent(s) ? s.heroes.vala.portent.map((p, i) => h('button', { class: o.portentIndex === i ? 'on' : '', 'aria-pressed': String(o.portentIndex === i), title: 'Vala sostituisce il d20 con questo risultato, già visto all’alba.', onclick: () => { o.portentIndex = o.portentIndex === i ? undefined : i; draw(); } }, `Portento ${p}`)) : []), ...(v.choices.some(c => c.plan && canInspire(s, c.plan.actor)) ? [h('button', { class: o.inspiration ? 'on' : '', 'aria-pressed': String(!!o.inspiration), title: 'Jhoren concede 1d8 da aggiungere alla prova di un compagno.', onclick: () => { o.inspiration = !o.inspiration; draw(); } }, `Ispirazione (${s.heroes.jhoren.resources.ispirazione})`)] : [])] : [])); draw(); if (extra.children.length < 2) extra.replaceChildren();
      this.opts.replaceChildren(...v.choices.map((c, i) => { const p = c.plan; const b = h('button', { class: `opt ${c.enabled ? '' : 'off'}`, 'aria-disabled': String(!c.enabled), onclick: () => { if (!c.enabled) { this.sfx('ui'); return; } this.sfx('conferma'); res({ c, o }); } }, h('kbd', null, String(i + 1)), h('span', { class: 'lab' }, c.def.label, c.def.cost && h('em', { class: 'cost' }, c.def.cost), p && h('span', { class: 'chk' }, h('b', null, `${p.what} · CD ${p.dc}`), h('span', null, `${p.name} ${sign(p.mod)}`), set.chance && h('span', { class: `ch c${Math.floor(p.chance * 4.99)}` }, `${Math.round(p.chance * 100)}% · ${chanceWord(p.chance)}`), ...p.notes.map(n => h('span', { class: n.startsWith('V') ? 'adv' : 'dis' }, n))), !c.enabled && h('span', { class: 'why' }, c.reason ?? ''))); return b; }), extra);
      (this.opts.querySelector('.opt:not(.off)') as HTMLElement)?.focus({ preventScroll: true });
    });
  }
  pickNumber(n: number) { (this.opts.querySelectorAll('.opt')[n - 1] as HTMLElement)?.click(); }
  /** Il risultato è già deciso e registrato: qui lo si mostra soltanto. */
  async roll(r: Resolution): Promise<void> {
    const c = r.check!, p = r.plan!; const faces = c.dice.map(() => h('div', { class: 'd20' }, h('span', null, '?'), die())); const out = h('div', { class: 'res' }); this.dice.replaceChildren(h('div', { class: 'dcard' }, h('h3', null, p.what), h('p', { class: 'dim' }, `${p.name}${p.mode !== 'normale' ? ` · ${p.mode}` : ''}`), h('p', { class: 'cd' }, h('small', null, 'Da raggiungere'), h('b', null, String(c.dc))), h('div', { class: 'faces' }, ...faces), out)); this.dice.hidden = false; this.sfx('dado');
    if (!this.set().still) { const t0 = performance.now(); await new Promise<void>(done => { const id = setInterval(() => { faces.forEach(f => { f.firstChild!.textContent = String(1 + Math.floor(Math.random() * 20)); f.style.transform = `translateY(${-Math.abs(Math.sin((performance.now() - t0) / 90)) * 16}px) rotate(${Math.random() * 90 - 45}deg)`; }); if (performance.now() - t0 > 720) { clearInterval(id); done(); } }, 60); }); }
    faces.forEach((f, i) => { f.firstChild!.textContent = String(c.dice[i]); f.style.transform = ''; if (c.dice.length > 1 && (c.dice[i] !== c.kept || (i === 1 && c.dice[0] === c.dice[1]))) f.classList.add('drop'); f.classList.add(c.success ? 'ok' : 'ko'); }); this.sfx(c.success ? 'successo' : 'fallimento');
    const go = h('button', { class: 'go' }, 'Continua'); out.append(h('p', { class: 'sum' }, `${c.kept} ${sign(c.mod)}${c.bonus ? ` +${c.bonus}` : ''} = `, h('b', null, String(c.total))), c.entry.substitution ? h('p', { class: 'dim' }, c.entry.substitution) : '', h('p', { class: `verdict ${c.success ? 'ok' : 'ko'}` }, c.success ? 'Riesce' : 'Non riesce'), go); go.focus(); await new Promise<void>(d => go.addEventListener('click', () => d(), { once: true })); this.dice.hidden = true;
  }
}
const para = (t: string) => t.split('\n').map(x => h('p', null, x));
export const itemList = (s: GameState) => Object.entries(s.items).filter(([, n]) => n > 0).map(([id, n]) => ({ ...ITEMS[id], n }));
