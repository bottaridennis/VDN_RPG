import { h } from './dom';

/** Tre sagome diverse, riconoscibili anche senza colore: tondo per chi parla, rombo per le cose, porta ad arco per i passaggi. */
export type Genere = 'persona' | 'oggetto' | 'uscita';
const G: Record<Genere, string> = {
  persona: '<path class="f" d="M20 2.500a16 16 0 015.500 31L20 41l-5.500-7.500A16 16 0 0120 2.500z"/><path class="t" d="M12 12.500h16v10.500h-8l-4.500 4v-4H12z"/>',
  oggetto: '<path class="f" d="M20 1.500l17 17.500-13 13.500L20 41l-4-8.500L3 19z"/><path class="t" d="M10.500 19s3.800-5.500 9.500-5.500 9.500 5.500 9.500 5.500-3.800 5.500-9.500 5.500-9.500-5.500-9.500-5.500z"/><circle class="p" cx="20" cy="19" r="2.600"/>',
  uscita: '<path class="f" d="M5.500 34V17C5.500 9 12 4.500 20 1.500 28 4.500 34.500 9 34.500 17v17h-10L20 41l-4.500-7z"/><path class="t" d="M13.500 28.500V17c0-4 3-6.500 6.500-8 3.500 1.500 6.500 4 6.500 8v11.500M10.500 28.500h19M20 25v-9M16.500 19.200L20 15.700l3.500 3.500"/>',
};
/** `x`, `y`: punto dello schermo su cui poggia la punta del segno. */
export interface Segno { id: string; tipo: Genere; x: number; y: number; stato: 'lontano' | 'vicino' | 'attivo'; visto: boolean }
/** Sagoma di chi guida sullo schermo: i segni non le si posano mai sopra. */
export interface Sagoma { x: number; su: number; giu: number; w: number }

export class Segni {
  root = h('div', { class: 'segni', 'aria-hidden': 'true' }); private els = new Map<string, { el: HTMLElement; up: number }>();
  /** Aggiorna i segni e restituisce dove poggia quello attivo, già scostato dalla figura. */
  show(es: Segno[], who?: Sagoma, still = false): { x: number; y: number } | undefined {
    const want = new Set(es.map(e => e.id)); for (const [k, q] of this.els) if (!want.has(k)) { q.el.remove(); this.els.delete(k); } let at: { x: number; y: number } | undefined;
    for (const e of es) {
      let q = this.els.get(e.id); if (!q || q.el.dataset.t !== e.tipo) { q?.el.remove(); const el = h('i'); el.innerHTML = `<svg viewBox="0 0 40 42">${G[e.tipo]}</svg>`; el.dataset.t = e.tipo; q = { el, up: 0 }; this.els.set(e.id, q); this.root.append(el); }
      const c = `${e.tipo} ${e.stato}${e.visto ? ' visto' : ''}${still ? ' fermo' : ''}`; if (q.el.className !== c) q.el.className = c;
      const H = 44, over = who && Math.abs(e.x - who.x) < who.w + 15 && e.y > who.su - (q.up ? 10 : 2) && e.y - H < who.giu ? e.y - who.su + 4 : 0; q.up = still ? over : q.up + (over - q.up) * 0.22; if (q.up < 0.5) q.up = over ? 0.5 : 0;
      const x = Math.round(e.x * 2) / 2, y = Math.round((e.y - q.up) * 2) / 2; q.el.style.transform = `translate(${x}px, ${y}px)`; if (e.stato === 'attivo') at = { x, y };
    }
    return at;
  }
}
