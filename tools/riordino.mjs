/**
 * Disposizione dei luoghi: ultimo passaggio prima di scrivere le mappe.
 * Tre regole. Le porte guardano la strada e la visuale di partenza (sud ed est); a ogni uscita corrisponde un passaggio che si vede;
 * il segnale poggia sulla cosa a cui si riferisce, non sulla cella da cui la si usa.
 */
import { ingombro, entra, retro, NATURA, LIEVI, ACCOSTATI } from './controllo-mappe.mjs';

/** Soglia di ogni edificio nelle sue coordinate: scarto laterale e distanza dal centro. */
export const SOGLIA = { casa: [[0, 1.9], [-0.72, 1.98], [0, 1.9], [0, 1.9], [-0.85, 2.5], [0.7, 1.98]], casa_verde: [0, 1.87], casa_azzurra: [0, 1.87], chiesa: [0.65, 2.56], torre: [-0.35, 1.69], torre_crepata: [-0.35, 1.69], osservatorio: [0, 1.55], fienile: [-0.2, 1.84], mulino: [0, 1.7], portone: [0, 0.5], porta_muro: [0, 0.2], arco_scala: [0, 0.1], vano_scala: [0, 0.95], varco_roccia: [0, 0.1] };
const giro = (p, dx, dz) => { const r = p.r ?? 0, s = p.s ?? 1; return [p.x + (Math.cos(r) * dx + Math.sin(r) * dz) * s, p.z + (-Math.sin(r) * dx + Math.cos(r) * dz) * s]; };
const tondo = v => Math.round(v * 100) / 100;

class Luogo {
  constructor(m) { this.m = m; this.g = m.grid.map(r => [...r]); }
  /** L’oggetto di quel modello più vicino al punto. */
  p(model, x, z, max = 1.6) { let b, bd = max; for (const p of this.m.props) if (p.m === model && p.x !== undefined) { const d = Math.hypot(p.x - x, p.z - z); if (d <= bd) { bd = d; b = p; } } if (!b) throw new Error(`${this.m.id}: nessun «${model}» vicino a ${x}, ${z}`); return b; }
  e(id) { const e = this.m.entities.find(e => e.id === id); if (!e) throw new Error(`${this.m.id}: manca «${id}»`); return e; }
  sposta(model, x, z, nx, nz, r, o = {}) { const p = this.p(model, x, z); p.x = nx; p.z = nz; if (r !== undefined) p.r = r; Object.assign(p, o); return p; }
  metti(model, x, z, r = 0, o = {}) { const p = { m: model, x, z, s: 1, r, ...o }; this.m.props.push(p); return p; }
  togli(model, ...at) { for (const [x, z] of at) this.m.props.splice(this.m.props.indexOf(this.p(model, x, z)), 1); return this; }
  /** Libera un cerchio dalla vegetazione e dai massi sparsi. */
  sgombra(...at) { const N = /^(cipresso|pino|albero|albero_rosso|secco|roccia|cespuglio|canne|stalagmite)$/; for (const [x, z, r] of at) this.m.props = this.m.props.filter(p => !(N.test(p.m) && Math.hypot(p.x - x, p.z - z) < r)); return this; }
  /** Figura o punto d’interazione in un’altra cella. */
  va(id, x, z, o = {}) { const e = this.e(id); e.x = x; e.z = z; Object.assign(e, o); return e; }
  riga(pts, r, ch, only = ',') { this.g.forEach((R, z) => R.forEach((c, x) => { if (!only.includes(c)) return; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L)); if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) <= r) { R[x] = ch; return; } } })); return this; }
  celle(ch, ...rs) { for (const [x0, z0, w = 1, h = 1] of rs) for (let z = z0; z < z0 + h; z++) for (let x = x0; x < x0 + w; x++) this.g[z][x] = ch; return this; }
  alza(v, ...rs) { for (const [x0, z0, w = 1, h = 1] of rs) for (let z = z0; z < z0 + h; z++) this.m.elev[z] = [...this.m.elev[z]].map((c, x) => x >= x0 && x < x0 + w ? v.toString(36) : c).join(''); return this; }
  /** Punto davanti alla porta, a `out` metri dalla soglia. */
  soglia(p, out = 0) { const q = SOGLIA[p.m], [a, b] = Array.isArray(q[0]) ? q[(p.v ?? 0) % q.length] : q; return giro(p, a, b + out / (p.s ?? 1)); }
  /** Vialetto dalla porta fino al punto dato. */
  vialetto(p, ...to) { return this.riga([this.soglia(p, 0.3), this.soglia(p, 1), ...to], 0.62, ':'); }
  /** Il segnale di `id` sta sull’oggetto `p`, a quell’altezza e scostato di (dx, dz) nelle coordinate dell’oggetto. */
  segno(id, p, h, dx = 0, dz = 0) { const e = this.e(id), [x, z] = Array.isArray(p) ? p : giro(p, dx, dz); e.segno = [tondo(x), tondo(z), h]; return this; }
  /** Come sopra, sopra una porta. */
  segnoPorta(id, p, h = 2.35) { const [x, z] = this.soglia(p, 0.35); this.e(id).segno = [tondo(x), tondo(z), h]; return this; }
  fine() { this.m.grid = this.g.map(r => r.join('')); return this.m; }
}

const R = {
  borgo: q => {
    q.sgombra([25.9, 14.2, 1], [34, 9.6, 2.6], [37.4, 23.8, 2.6]); q.metti('albero_rosso', 26.3, 12.9, 0, { solid: 0.4, s: 1.1 });
    // le case stanno a nord delle strade e guardano a sud; un vicolo nuovo chiude il giro a sud della piazza
    const A = q.sposta('casa', 23, 8.4, 23, 10.9, 0.05), B = q.sposta('casa', 29.6, 9.4, 29.4, 11.2, 0.12), C = q.sposta('casa', 38, 16.6, 34.2, 9.6, 0.25), F = q.p('casa', 12, 20), D = q.p('casa', 31.6, 22), E = q.sposta('casa', 31, 28.4, 27.4, 28.2, -0.04), H = q.sposta('casa', 21, 29, 20.2, 27.6, 0.08), I = q.sposta('casa', 38.6, 23.4, 37.4, 23.6, 0.15);
    q.riga([[9, 28.6], [14, 30.8], [20, 31], [28, 31.4], [34, 29], [33, 26.6], [31, 25.6]], 0.85, ':');
    q.vialetto(A, [22.4, 16]).vialetto(B, [29.6, 16]).vialetto(C, [35.4, 13]).vialetto(F, [14, 24]).vialetto(D, [30.6, 25.6]).vialetto(E, [27.4, 31]).vialetto(H, [20.2, 31]).vialetto(I, [34, 29]).vialetto(q.p('chiesa', 13.4, 9.8), [15.4, 14.6]);
    q.sposta('campana_palo', 31, 14.8, 32.2, 13.7, 0.1); q.va('campana_borgo', 32, 15); q.sposta('campo', 16.4, 30.8, 14.8, 27.6, 0.12); q.sposta('campo', 26.6, 13, 8.4, 21.4, 0.9); q.sposta('staccionata', 25.4, 27.4, 13.6, 29, 0.3); q.sposta('staccionata', 27, 27.6, 15.3, 29.3, 0.1);
    q.sposta('botti', 28.4, 25.6, 28.9, 22.4, 1.57); q.sposta('incudine', 34.2, 13.6, 31.9, 11.9, 0.4); q.sposta('botte_supporto', 26.8, 9.2, 26.5, 10.4, 0.05); q.sposta('calderone', 25.8, 12.2, 20.6, 14.6); q.sposta('bancarella', 20.4, 23.2, 18.8, 20.2, 1.5); q.sposta('pecora', 35.4, 29.6, 36.2, 29.6, 1); q.sposta('pecora', 36.8, 28, 34.8, 31, 2.2);
    q.metti('cartello', 40.3, 7.3, 0.5, { solid: 0.4 }); q.metti('pietra_confine', 43.3, 9.1, 0.6, { solid: 0.4, v: 1 });
    q.segnoPorta('chiesa', q.p('chiesa', 13.4, 9.8), 1.9).segno('campana_borgo', q.p('campana_palo', 32.2, 13.7), 2.2).segnoPorta('locanda', D).segno('uscita', [42, 8], 1.1);
  },
  laendor: q => { laendor(q); q.sposta('pali_segati', 31, 14.2, 32.6, 13.2, 0.4); q.sposta('casse', 16, 17.6, 14.9, 15.4, 0.3); q.sposta('insegna', 13.4, 15.6, 13.2, 16, 0.2); q.sposta('cocci', 15.6, 11.8, 14.6, 13); q.sposta('arco_rotto', 21.4, 15.4, 22.6, 14.4, 0.3);
    q.va('neria_porta', 40, 22); q.segnoPorta('neria_porta', q.p('mulino', 40, 19.4), 2).segnoPorta('porta_verde', q.p('casa_verde', 27, 8), 2.2).segnoPorta('dogana', q.p('casa', 10.4, 13), 2.2).segnoPorta('torre_vera', q.p('torre_crepata', 35, 23), 2.3).segno('uscita', [43.2, 7], 1.1); },
  ritorno: q => { laendor(q); q.va('neria12', 38, 22); q.sposta('botte_supporto', 14.6, 12.6, 21, 12.6, 0.05); q.segnoPorta('casa12', q.p('casa_verde', 27, 8), 2.2).segno('lettera12', q.p('bacheca', 16, 17.4), 2.1); },
  eco_laendor: q => {
    const A = q.sposta('casa', 9, 10, 9.4, 16.6, 0.45), B = q.sposta('casa', 25, 27.5, 24.4, 18.4, 0.05), C = q.sposta('casa', 16, 5.5, 17.2, 11.4, 0.3), T = q.p('torre', 31, 20.2); q.sposta('mulino', 37.5, 14, 37.4, 14.4, 0.15);
    q.sposta('staccionata', 20, 14.8, 7.4, 22.7, -0.75); q.vialetto(A, [12.8, 21.4]).vialetto(B, [24, 22]).vialetto(C, [18.6, 14.6], [20.4, 16.4]).vialetto(T, [30.4, 24]);
    q.sposta('botte_supporto', 12.6, 8.6, 20.4, 11.6, 0.3); q.sposta('incudine', 20.2, 6.4, 19.8, 8.4); q.sposta('lenzuolo', 13, 14.8, 13, 14.6, 0.3);
    q.metti('campo', 14.6, 27.4, 0.1, { v: 0 }); q.metti('campo', 18, 28, 0.05, { v: 0 }); q.metti('campo', 21.4, 27.6, -0.05, { v: 0 }); q.metti('staccionata', 16.4, 25.6, 0.1); q.metti('staccionata', 18.4, 25.8, 0.1); q.metti('campo', 10.4, 8, 0.5, { v: 0 }); q.metti('campo', 13.2, 6.6, 0.4, { v: 0 }); q.metti('pecora', 26.4, 27.4, 1.2); q.metti('pecora', 28, 28.6, 2.6); q.metti('pecora', 25.2, 29, 0.3);
    q.sgombra([14.6, 27.4, 1.6], [18, 28, 1.6], [21.4, 27.6, 1.6], [10.4, 8, 1.7], [13.2, 6.6, 1.7], [12.5, 18.9, 1], [20.3, 15.3, 1]);
    q.segno('lenzuolo', q.p('lenzuolo', 13, 14.6), 2).segno('pietra', q.p('banco', 21.6, 7.8), 1.4).segnoPorta('torre_porta', T, 2.3); if (q.m.entities.some(e => e.id === 'torre' && e.kind !== 'npc')) q.segnoPorta('torre', T, 2.3);
  },
  mythern: q => {
    // piazza del mercato: le case a nord e a ovest guardano il salice, i banchi stanno fuori dagli sbocchi dei ponti
    q.sposta('casa', 34, 26, 33.8, 26.4, 0); q.sposta('casa', 34, 33, 28.7, 26.3, 0); q.sposta('casa', 22.6, 33.4, 21.6, 29.8, 1.57); q.sposta('salice', 29, 28, 30.6, 31.8); q.sposta('pozzo_borgo', 25, 30, 26, 31.2);
    q.sposta('bancarella', 22.4, 24.8, 20.9, 25.2, 1.57); q.sposta('bancarella', 27.4, 24.7, 33.4, 34, 0.1); q.sposta('bancarella', 21, 28.6, 23.2, 34.6, 0.05); q.sposta('vasi', 25, 24.5, 25.4, 24.8); q.sposta('vasi', 30.2, 34.8, 35.4, 34.6); q.sposta('botte_supporto', 29.2, 34.8, 31.2, 34.7, 0);
    // arrivo
    q.sposta('casa', 12.6, 38.4, 11.6, 32.2, 0); q.sposta('casse', 12, 32, 8.6, 39.4, 0.2); q.sposta('calderone', 14.6, 35.2, 13.8, 38.8);
    // portone e guardiola
    q.metti('parapetto', 35.1, 8.8, 0, { s: 1.35 }); q.metti('parapetto', 48, 8.8, 0, { s: 1.15 }); q.togli('banco', [37.4, 14]); q.sposta('scrivania', 36.8, 14.6, 37, 14.9, 0); q.va('impiegato', 37, 14, { rot: 0, r: 2.6 }); q.va('portone', 42, 11); q.va('guardia_m', 45, 11); q.sposta('vessillo', 45, 11, 46.4, 10.4); q.sposta('vessillo', 38.6, 11, 36.8, 10.4); q.metti('scaffale', 34, 13, 1.57, { solid: 0.5, v: 1 });
    // chiusa: casa del portiere a est, paratoia sul lato nord
    q.sposta('casa', 46.4, 35.4, 50.8, 28.4, 0); q.sposta('sportello', 53.2, 31, 45.4, 25.9, 0); q.va('chiusa', 45, 27); q.sposta('botti', 46, 28, 43, 26.8, 0.3); q.sposta('baule', 53, 29.4, 47.2, 26.6, 0); q.sposta('corda', 47, 26.6, 45, 34.8); q.sposta('casse', 51, 35, 51.8, 35, 0.1);
    q.metti('lampione', 34, 17.4, 0, { solid: 0.3 }); q.metti('lampione', 48, 17.4, 0, { solid: 0.3 }); q.metti('casse', 34.2, 9.9, 0.1, { solid: 0.6, v: 1 }); q.metti('panca', 48.4, 13.5, 1.57, { solid: 0.4 }); q.metti('panca', 4.2, 18.4, 1.57, { solid: 0.4 }); q.metti('lampione', 11.6, 12.8, 0, { solid: 0.3 }); q.metti('lampione', 43.4, 35, 0, { solid: 0.3 }); q.metti('casse', 43.2, 33.6, 1.5, { solid: 0.6, v: 2 }); q.metti('barca', 54.8, 33, 0.1, { v: 1 });
    q.metti('vano_scala', 24, 41.9, 1.57, { solid: 1 }); q.va('vasche', 26, 42);
    q.segnoPorta('portone', q.p('portone', 41.6, 8.6), 3).segno('chiusa', q.p('sportello', 45.4, 25.9), 2.6).segnoPorta('vasche', q.p('vano_scala', 24, 41.9), 2.1).segnoPorta('osservatorio', q.p('osservatorio', 7.4, 14.6), 2.3).segnoPorta('copista_porta', q.p('casa', 20, 10.6), 2.2);
  },
  guado: q => { q.riga([[46, 25], [49, 26.6]], 0.8, ':'); q.metti('porta_pali', 47.6, 25.7, 1.1); q.sposta('palizzata', 43, 17.6, 48.9, 23.1, 1.1); q.sposta('palizzata', 44.6, 18.6, 46.3, 28.3, 1.1); q.sgombra([47.6, 25.7, 2.4]); q.segno('uscita', [47.6, 25.7], 1.5).segno('riva', [24, 16.4], 1.3); },
  piana: q => {
    q.sposta('palo_acqua', 18, 5, 21, 5.4); q.riga([[49, 7.4], [51, 6.4]], 0.7, ':'); q.metti('pietra_confine', 48.4, 6.4, 0.5, { solid: 0.4, v: 1 }); q.metti('pietra_confine', 50.6, 8.8, 0.3, { solid: 0.4, v: 2 }); q.metti('cartello', 46.6, 6.9, 0.5, { solid: 0.4, v: 0 });
    q.metti('croce', 12.4, 18.6, 0.2, { solid: 0.4, v: 1, s: 0.45 }); q.metti('croce', 13.6, 18.9, -0.1, { solid: 0.4, v: 1, s: 0.4 }); q.metti('barca', 18.2, 20.6, 1.1, { v: 2 }); q.metti('barca', 34.6, 19.2, 0.5, { v: 4 }); q.metti('staccionata', 5.4, 12, -0.4, { v: 0 }); q.metti('staccionata', 7.2, 12.8, -0.4, { v: 0 }); q.metti('staccionata', 37.6, 11.2, 0.35, { v: 0 }); q.metti('staccionata', 39.4, 10.5, 0.35, { v: 0 }); q.metti('fagotti', 32.4, 15, 0.4, { solid: 0.5, v: 1 });
    q.segno('passerella', [22.6, 17], 1).segno('uscita', [49.6, 7.6], 1.1);
  },
  balza: q => { q.metti('pietra_confine', 34.4, 22, 0.4, { solid: 0.4, v: 1 }); q.metti('pietra_confine', 31.8, 23.9, 0.3, { solid: 0.4, v: 2 }); q.segno('sentiero', [33.2, 23.2], 1.1).segno('pane', q.p('masso_piatto', 16, 12.2), 0.9); },
  ponte_basso: q => {
    // sponda nostra: il carro, i fagotti e il fuoco dei profughi; sponda loro: tende attorno al bivacco e uno sbarramento di pali
    q.sposta('banco', 15.6, 17.8, 14, 18.9, 0); q.metti('sgabello', 14, 18.1, 0); q.sposta('corda', 14, 18.6, 12.2, 18.2); q.metti('falo', 9.6, 21.7, 0, { solid: 0.5 }); q.sposta('calderone', 11.4, 20.6, 10.9, 21.8); q.sposta('sgabello', 9, 20.4, 8.4, 21.4); q.sposta('fagotti', 10, 19.4, 8.6, 19.4, 0.2); q.sposta('baule', 5.4, 20, 6.6, 20.4, 0.3); q.sposta('rastrelliera', 13, 9.8, 13.8, 10.4, 0.1);
    q.metti('porta_pali', 36.4, 15, 1.57); q.metti('palizzata', 36.4, 11.9, 1.57); q.metti('palizzata', 36.4, 18.1, 1.57); q.sposta('tenda', 40, 9, 39.6, 8.4, 0.35); q.sposta('tenda', 44, 20, 44.4, 8.6, -0.35); q.sposta('falo', 41, 12, 42, 11.4); q.sposta('rastrelliera', 42.6, 11.4, 45.8, 11.6, -0.9); q.metti('casse', 38.6, 11.6, 0.2, { solid: 0.6, v: 1 }); q.metti('carro', 41.6, 20.4, 1.5, { solid: 0.9, v: 0 }); q.metti('sacchi', 39, 19.8, 0.3, { solid: 0.5, v: 1 }); q.sgombra([42, 11.4, 1.5]);
    q.m.lights[0].x = 42; q.m.lights[0].z = 11.4; q.va('oltre', 35, 15).segno = [36.2, 15, 1.5];
  },
  mulino_vecchio: q => {
    [12, 15, 18, 21].forEach((x, i) => q.sposta('muro_torre', x, 8.4, 12.75 + i * 2.36, 8.7, 0)); for (const [i, z] of [9.75, 12.1, 14.45].entries()) q.metti('muro_torre', 11.45, z, 1.57, { solid: 0.4, v: i });
    q.sposta('mulino', 25, 9.4, 25, 10, 0.1); q.sposta('letto', 13, 10, 13, 9.9, 1.57); q.sposta('letto', 15.4, 9.6, 15.4, 9.9, 0); q.sposta('letto', 20.4, 9.8, 20.6, 9.9, 0); q.sposta('letto', 13, 13, 13, 12.6, 1.57); q.sposta('baule', 21.2, 11.6, 17.4, 9.3, 0); q.sposta('lanterna', 21, 14, 17.4, 9.3, 0, { y: 0.52 }); q.sposta('sacchi', 21, 15.4, 12.6, 15, 0.2); q.sposta('cocci', 12.6, 15.1, 20.8, 14.6); q.sgombra([14.4, 12, 4]);
    q.riga([[35, 10], [38, 9.6]], 0.7, ':'); q.metti('pietra_confine', 34.2, 9, 0.4, { solid: 0.4, v: 1 }); q.metti('pietra_confine', 37.4, 11.4, 0.3, { solid: 0.4, v: 2 }); q.metti('casse', 24, 13.2, 0.1, { solid: 0.6, v: 0 });
    q.segno('mulino9', q.p('falo', 16.4, 12.6), 0.9).segnoPorta('ruota9', q.p('mulino', 25, 10), 2.4).segno('vuoto9', q.p('letto', 20.6, 9.9), 1).segno('orlo9', [37, 9.8], 1.1);
  },
  strada_fossa: q => { q.riga([[51.6, 6.4], [54, 5], [57, 3]], 1.1, ':', ',s'); q.va('porta', 55, 4).segno = [57.1, 2.9, 2.4]; q.metti('vessillo', 53, 3.4, 0.2, { solid: 0.3, v: 0 }); q.metti('vessillo', 56.4, 6.2, 0.2, { solid: 0.3, v: 0 }); q.sgombra([18.3, 13.9, 1], [56.3, 2.9, 1.4], [18.7, 13.3, 1], [18.5, 20.7, 1]); q.sposta('sacchi', 40, 15.4, 40.6, 14.2, 0.3); },
  tende: q => {
    q.sposta('tenda_rotta', 14, 20, 20, 7.8, 0.05); q.sposta('casse', 17.6, 9.6, 17, 8.4, 0.3); q.sposta('cocci', 22, 10.4, 22.6, 9.4); q.sposta('calderone', 22.4, 13.6, 21.5, 13.5); q.sgombra([20, 7.8, 1.6]);
    q.metti('pietra_confine', 36.2, 23.9, 0.3, { solid: 0.4, v: 2 }); q.metti('pietra_confine', 34, 26.3, 0.5, { solid: 0.4, v: 4 }); q.segno('orlo', [35.4, 25.3], 1.1).segno('fuoco', q.p('falo', 20, 12.8), 0.9);
  },
  fossa: q => { q.metti('sgabello', 22.4, 21, 1.2); q.metti('sgabello', 25.6, 21, -1.2); q.sposta('carro', 32, 28, 33, 28.4, 0.8); q.sposta('baule', 38.8, 27.6, 38.4, 26, -0.4); q.sposta('fagotti', 19, 27.6, 30.6, 28.6, 0.3); q.sposta('calderone', 14.6, 15, 11, 18.4); q.metti('falo_spento', 9.8, 18.8); q.segno('pietre', q.p('pietra_fossa', 22.9, 14.7), 1.9); },
  eco_fossa: q => { q.sposta('caduto', 28.36, 26.44, 18.4, 22.4); q.sposta('caduto', 3.8, 19.44, 6.6, 17.6); },
  pianura: q => {
    q.sposta('tenda', 6, 11, 7.6, 17, 1.2); q.sposta('tenda', 10, 9, 9, 13.8, 0.8); q.sposta('tenda', 14, 8, 12.8, 11.4, 0.35); q.sposta('tenda', 20, 7, 20.4, 9.3, -0.1); q.sposta('vessillo', 12, 11, 11, 15.4);
    q.sposta('tenda', 46, 5, 46.4, 15.6, 0.7); q.sposta('tenda', 50, 4, 49.6, 14.2, 0.15); q.sposta('tenda', 53, 5, 52.8, 15.6, -0.5); q.sposta('tenda', 56, 3, 53.4, 18.4, -1.3); q.sposta('vessillo', 51, 7, 47.6, 18.2); q.metti('falo_spento', 49.8, 17); q.metti('casse', 51.4, 13.6, 0.2, { solid: 0.6, v: 0 }); q.sgombra([50, 16, 4.6], [10, 14.5, 4]);
    const F = [[41.48, 23.44], [20.02, 24.49], [30.44, 9.01], [35.72, 29.52], [35.65, 11.35], [45.63, 14.16], [6.54, 16.73], [2.92, 22.6], [50.21, 26.39]], T = [[19.4, 20, 0.34], [21.2, 19.35, 0.34], [23, 18.7, 0.34], [24.8, 18.05, 0.34], [32.2, 28.4, 0], [34.1, 28.4, 0], [36, 28.4, 0], [30.9, 29.4, 1.57], [37.3, 29.4, 1.57]]; const S = F.map(f => q.p('staccionata', ...f)); S.forEach((p, i) => { [p.x, p.z, p.r] = T[i]; });
    q.sgombra([34, 30.6, 4]); for (const x of [32.4, 35.2]) for (const z of [30, 32.2]) q.metti('campo', x, z, 0, { v: 0 }); q.vialetto(q.p('fienile', 15, 15), [16.6, 21.6]);
    q.sposta('sacchi', 24.6, 24.8, 17.8, 17, 0.2); q.segno('ricevuta9', q.p('palo_numerato', 14, 18.2), 1.3).segno('segno9', q.p('albero_segnato', 30, 13.6), 1.9);
  },
  // --- stanze: le porte stanno sui muri nord e ovest, quelli che la visuale di partenza mostra per intero ---
  archivio_ferro: q => {
    const D = q.metti('porta_muro', 10.55, 19.6, 1.57, { v: 1 }); q.va('uscita', 12, 20); q.segnoPorta('uscita', D, 1.9);
    for (const [x, z, v] of [[8.8, 11.8, 3], [16.1, 11.8, 0], [8.8, 15.6, 4], [16.1, 15.6, 1]]) q.metti('scaffale', x, z, 0, { solid: 0.5, v }); q.sposta('pila_libri', 10.4, 12.1, 9.9, 12.2); q.sposta('casse', 10, 14.8, 4.6, 9, 0.2); q.sposta('candelabro', 14.8, 14.6, 14, 14.2); q.sposta('rastrelliera', 14.6, 4, 14.8, 4.8);
    q.segno('cassa_ferro', q.p('cassa_ferro', 12, 5.6), 1.3).segno('gabbia_grande', q.p('gabbia_grande', 17, 6.8), 2.2).segno('scaffali', q.p('scaffale', 6.7, 11.8), 2.4).segno('segno', q.p('scaffale', 18.2, 11.8), 1.6);
  },
  archivio_laendor: q => {
    const D = q.metti('porta_muro', 8.55, 15.8, 1.57, { v: 0 }); q.va('uscita', 10, 16); q.segnoPorta('uscita', D, 1.9);
    q.metti('scaffale', 8.9, 4.1, 0, { solid: 0.5, v: 3 }); q.sposta('pila_libri', 8.8, 4.2, 10.4, 4.3); q.sposta('sedia', 8.4, 9.8, 9.8, 8.7, 3); q.sposta('sgabello', 6.7, 6.2, 11.8, 6.6); q.metti('scrivania', 14.6, 9.2, 0, { solid: 0.8, v: 1 }); q.metti('sedia', 14.6, 10.2, 3.14, { v: 0 }); q.segno('cenere', q.p('cenere', 10.6, 7.6), 1.3).segno('registri', q.p('cassettone', 15, 4.7), 1.4);
  },
  biblioteca: q => {
    const S = q.metti('arco_scala', 39, 2.55, 0, { v: 1, solid: 0.5, area: [-1.1, 1.1, 0, 1.05] }), D = q.metti('porta_muro', 2.55, 28, 1.57, { v: 2 }); q.va('uscita', 4, 28); q.segno('scala', S, 1.9, 0, 0.5).segnoPorta('uscita', D, 1.9);
    q.metti('scaffale', 32.4, 13, 0, { solid: 0.5, v: 1 }); q.metti('scaffale', 17.4, 21.6, 0, { solid: 0.5, v: 4 }); q.sposta('scaffale', 37, 23, 37, 19.7, 0); q.sposta('scaffale', 39.2, 23, 39.2, 19.7, 0); q.sposta('leggio_legno', 33.4, 14, 35.4, 14, 0.4);
    q.sposta('pila_libri', 9.4, 14.2, 10.2, 13.7); q.sposta('pila_libri', 18.6, 13, 18.5, 13.4); q.sposta('pila_libri', 29.5, 22.2, 28.8, 22.1); q.sposta('pila_libri', 12.4, 21.4, 12.5, 22); q.sposta('baule', 42, 25, 41.4, 25, 0);
    q.segno('pagine', q.p('scaffale', 11.4, 13), 1.5, 0, 0.2).segno('registri7', q.p('scaffale', 37, 19.7), 1.6, 0, 0.2).segno('volume', q.p('leggio', 27, 8.6), 1.5).segno('vetrata', q.p('vetrata', 21, 5.6), 2);
  },
  campanile: q => {
    [4, 6.6, 9.2, 11.8, 14.4, 17, 19].map(x => q.p('muro_torre', x, 3.6, 0.3)).forEach((p, i) => { p.x = tondo(3.71 + i * 2.43); }); const W = [5, 7.6, 10.2, 12.8, 15.4].map(z => q.p('muro_torre', 2.6, z, 0.3)); W.forEach((p, i) => { p.z = tondo(4.95 + i * 2.43); });
    const S = q.metti('vano_scala', 4.4, 17.4, 1.57, { solid: 1 }); q.va('scala', 6, 18); q.segnoPorta('scala', S, 1.9);
  },
  sala_ardesia: q => {
    const S = q.metti('arco_scala', 12.55, 22.6, 1.57, { v: 1, solid: 0.5, area: [-1.1, 1.1, 0, 1.05] }); q.va('scala_su', 14, 23); q.segno('scala_su', S, 1.9, 0, 0.5);
    q.sposta('scaffale', 5, 8, 3.75, 8, 1.57); q.sposta('scaffale', 5, 16, 3.75, 16, 1.57); q.metti('scaffale', 3.75, 9.8, 1.57, { solid: 0.5, v: 3 }); q.sposta('scaffale', 25, 6, 24.3, 4.75, 0); q.sposta('scaffale', 25, 18.6, 26.2, 4.75, 0); q.sposta('sedia', 17.4, 9, 26.4, 12, -1.57); q.sposta('pila_libri', 4.8, 14, 4.2, 14.6); q.metti('panca', 4, 12.4, 1.57, { solid: 0.4 });
    q.segno('lastra7', q.p('lastra_ardesia', 13, 11), 2, 0, 0.4).segno('mappa7', q.e('mappa7').kind === 'npc' ? [21, 12] : [22, 12], 1.6);
  },
  stanza: q => {
    // i ricordi arrivano uno alla volta sulla parete ovest, che si vede da ogni visuale; la porta è a nord, il letto e la finestra a est
    q.metti('porta_muro', 7.9, 3.55, 0, { v: 3 }); const s = q.m.spawns.porta; s.x = 8; s.z = 5; s.rot = 0; q.sposta('tavolo_diario', 8, 6.8, 8, 7, 0); q.sposta('sedia', 9.4, 7.8, 8, 8, 3.14); q.sposta('candelabro', 9.8, 5, 10, 6.8); q.metti('penna', 6.4, 4.7, 0.5, { if: q.e('penna13').if });
    q.sposta('scaffale', 3, 10.4, 14.3, 8.2, -1.57); q.sposta('pila_libri', 12.6, 10.7, 13.8, 9.4); q.togli('mensola', [13.9, 8]); q.sposta('mensola', 3, 8, 2.7, 7.6, 1.57); q.metti('mensola', 2.7, 5.4, 1.57); q.metti('mensola', 2.7, 9.8, 1.57); q.p('gabbietta', 5, 4.1).z = q.p('mensola', 5, 4).z; for (const p of q.m.props) if (p.m === 'mensola') p.v = 2;
    q.m.props = q.m.props.filter(p => p.m !== 'foglio_oggetto'); [['terra13', 2, 5], ['spigolo13', 3, 5.9], ['scarpe13', 0, 7.2], ['nomi13', 1, 8.1], ['tavoletta13', 4, 9.4], ['ago13', 5, 10.3]].forEach(([id, v, z], i) => { q.metti('foglio_oggetto', 2.78, z, 1.57, { v, y: 1, if: q.e(id).if }); q.va(id, 4, 5 + i); q.segno(id, [2.85, z], 1.45); });
    q.segno('penna13', [6.4, 4.7], 0.25).segno('diario13', q.p('tavolo_diario', 8, 7), 1.1).segno('finestra13', q.p('finestra', 11, 3.7), 1.6).segno('gabbia13', q.p('mensola', 5, 4), 1.7);
  },
  vasche: q => {
    q.metti('portale', 21, 30.5, 0); q.va('uscita', 21, 29).segno = [21, 30.4, 1.6]; for (const x of [10, 12.2, 18.8]) q.sposta('scaffale', x, 5, x, 4.75, 0); q.sposta('credenza', 7.4, 4.95, 7.4, 4.72); q.sposta('scrivania', 15.6, 12.6, 16, 12.6, 0); q.sposta('candelabro', 19.6, 7.6, 18.4, 8.6); q.sposta('sacchi', 37.4, 13.6, 34.4, 7.6, 0.4); q.metti('sgabello', 38.2, 9.6, 0.3);
    q.segno('cortile8', q.p('corda_cortile', 32, 8.4), 2).segno('tavolo8', q.p('scrivania', 16, 8.6), 1.3).segno('gabbia8', q.p('banco', 7, 8.6), 1.5).segno('copie8', q.p('scrivania', 16, 12.6), 1.3);
  },
  crinale: q => { q.sgombra([22.3, 4.6, 0.7]); q.segno('orlo', [43.4, 6], 1.5).segno('edicola', q.p('edicola', 7.4, 25), 1.9).segno('cartello', q.p('cartello', 22, 17.2), 1.4); },
  crinale_rosso: q => {
    const W = q.p('parete_muschio', 41.6, 5); q.segno('fessura10', W, 1.8, 0, 1.3); const e = q.e('sentinella_vuota'); q.metti('impronte', 34, 13.7, 0.5, { v: 1, if: e.if }); q.segno('sentinella_vuota', [34, 13.7], 0.4);
    q.metti('tenda_rotta', 31.6, 21.2, 0.3, { solid: 1, v: 1 }); q.metti('fagotti', 33.6, 25.2, 0.3, { solid: 0.5, v: 0 }); q.sposta('elmo', 13, 21, 25, 21.4, 0.5);
  },
  eco_precettori: q => { q.segno('precettore', q.p('precettore', 5.49, 11.91), 2.5).segno('candela', q.p('candelabro', 21, 18), 1.6).segno('libro', q.p('leggio', 15, 11), 1.5); },
  campane: q => { q.metti('arco_scala', 12.55, 26.6, 1.57, { v: 1, solid: 0.5, area: [-1.1, 1.1, 0, 1.05] }); q.segno('sedersi', [14, 15.8], 0.9).segno('catena', q.p('catena_pozzo', 10.6, 12.2), 1.6).segno('mano', q.p('mano_mozzata', 15.6, 17), 0.5).segno('frammento', q.p('frammento', 20, 18.2), 0.5); },
  ponte: q => { q.metti('pietra_bassa', 17, 11.8, 0.4, { v: 0, s: 0.22, if: ['done:C03_SASSO'] }); q.segno('sasso', [17, 11.8], 0.4).segno('incisione', [23, 14.5], 0.3).segno('ombra', [30, 11.6], 0.3).segno('attesa', [20, 13], 0.25).segno('oltre', q.p('portale', 44.4, 13), 1.8); },
  ponte_nomi: q => { q.sposta('pergamene', 14, 6, 8.4, 9); q.sposta('pergamene', 30, 6, 37, 9); q.sposta('pergamene', 16, 20, 8.6, 17); q.sposta('pergamene', 29, 21, 37, 17); q.metti('mantello', 20, 14, 0.5, { if: q.e('vaeron_morto').if }); q.segno('vaeron_morto', [20, 14], 0.5); },
  sala_cuore: q => { cuore(q); q.metti('varco_roccia', 0, 9, 1.57, { v: 0 }); q.segno('cunicolo', [0.4, 9], 1.7); },
  sala_voci: q => { cuore(q); q.va('legato_jhoren', 20, 24); q.segno('pozzo11', [23.5, 18.7], 0.9); },
  valli_rovesciate: q => { q.metti('solchi', 28, 27, 0.8, { v: 1 }); q.segno('onda', [28, 27], 0.4).segno('tende10', q.p('banco', 34, 20.4), 1.4).segno('albero10', q.p('albero_segnato', 39, 12.6), 1.8).segno('cippo10', q.p('cippo', 8.4, 18), 1.7); },
  montacarichi: q => { q.sposta('montacarichi', 2.6, 7.4, 3.2, 7.05, 0); q.segno('grata', q.p('arco_grata', 18.6, 9.5), 1.7); },
  galleria: q => {
    q.sposta('lastra', 26, 5.6, 31.4, 5.95, 0); q.sposta('lastra', 33, 4.9, 34.6, 5.9, 0.05); q.sposta('lastra', 40, 5.4, 38.4, 5.95, -0.1); q.sposta('lastra', 5, 14.4, 6.6, 14.9, 0);
    q.metti('varco_roccia', 20.3, 20.2, 1.57, { v: 0 }); q.segno('cunicolo', [20.7, 20.2], 1.7).segno('lastre', q.p('lastra', 15, 9.2), 2);
  },
  discesa: q => { q.m.props.push({ m: 'pietra_bassa', x: 0, z: 0, s: 1, r: 0, phi: 11.4, off: 1, v: 0 }); q.e('nicchia').segno = [2.4, 1.9, 1.5]; q.e('frana').segno = [5.35, 0, 1.7]; q.e('riposo').segno = [11.4, 1, 0.9]; q.e('fondo').segno = [14.8, 0, 1.9]; },
  discesa2: q => { q.m.props.push({ m: 'impronte', x: 0, z: 0, s: 1, r: 0, phi: 3.2, off: 0.2, v: 2 }, { m: 'impronte', x: 0, z: 0, s: 1, r: 0, phi: 5, off: -0.3, v: 1 }, { m: 'impronte', x: 0, z: 0, s: 1, r: 0, phi: 7.6, off: 0.3, v: 0 }); q.e('impronte').segno = [3.2, 0.2, 0.4]; q.e('nicchia').segno = [9.4, 1.9, 1.5]; q.e('fondo').segno = [14.8, 0, 1.9]; },
  fortezza: q => {
    // cortile grande: carri a ovest, armeria lungo il muro nord, campo d’addestramento a sud-est
    q.sposta('carro', 30.6, 35, 10, 35.2, 0); q.sposta('carro', 34, 33, 12.4, 35.3, 0.05); q.sposta('casse', 11, 35, 15.2, 36.4, 0.1); q.sposta('casse', 36, 28.6, 37, 28.2, 0); q.sposta('pozzo_borgo', 14.4, 33, 17, 32, 0.2); q.sposta('corda', 31.8, 28, 18.6, 32.6);
    q.sposta('rastrelliera', 15, 27.2, 33, 27.9, 0); q.metti('rastrelliera', 34.6, 27.9, 0, { solid: 0.5, v: 1 }); q.sposta('incudine', 9.4, 33.4, 34, 29.8, 0.2);
    q.sposta('manichino', 28, 36.6, 29, 35.6, 0); q.sposta('manichino', 31, 37, 31.6, 35.6, 0); q.sposta('manichino', 34, 36.8, 34.2, 35.6, 0); for (const x of [28.2, 30, 33.4, 35.2]) q.metti('staccionata', x, 33, 0, { solid: 0.5, v: 0 }); q.metti('rastrelliera', 37.4, 35, -1.57, { solid: 0.5, v: 0 }); q.metti('panca', 26.4, 36.6, 0, { solid: 0.4, v: 0 });
    // cortile interno: l’angolo di chi si allena
    q.sposta('rastrelliera', 30.4, 14.2, 12.4, 14.4, 0); q.metti('manichino', 14.6, 21.2, 2.6, { solid: 0.4, v: 1 }); q.metti('panca', 10.4, 18.4, 1.57, { solid: 0.4, v: 0 });
    q.sposta('scudo', 23.4, 26.62, 27.6, 26.62, 0); q.sposta('scudo', 21, 13.62, 17.4, 13.62, 0);
    // cucine
    q.sposta('montacarichi', 1.9, 30.2, 2.2, 29.1, 0); q.sposta('sacchi', 4.6, 30, 4, 29, 0); q.sposta('calderone', 4.4, 29.2, 5.4, 29.3); q.sposta('botti', 2, 34, 1.5, 33.3, 0); q.sposta('botte_supporto', 1.4, 31.6, 0.95, 31.4, 1.57); q.metti('tavola', 4.2, 33.8, 0, { solid: 0.5, v: 0 }); q.sposta('vasi', 5.2, 34, 6, 34.1);
    // foresteria: tre letti con la testa al muro, tavolo e sgabello
    q.sposta('banco', 43.4, 29.6, 41.4, 33.9, 0); q.sposta('letto', 41, 30, 40.8, 29.7, 0); q.sposta('letto', 45.4, 30, 42.4, 29.7, 0); q.sposta('letto', 45.4, 33.4, 44, 29.7, 0); q.sposta('letto', 41.4, 34, 45.4, 33.9, 1.57); q.sposta('baule', 45.4, 31.4, 45.6, 29, 0); q.sposta('sgabello', 43.6, 33.6, 41.6, 33, 0.3);
    // archivio di Vaeron
    q.sposta('scaffale', 43.4, 15.1, 43.6, 14.78, 0); q.sposta('scaffale', 44.8, 17.4, 42, 14.78, 0); q.sposta('drappo', 40.6, 14.7, 40.1, 14.65); q.sposta('credenza', 38, 14.95, 38, 14.72, 0);
    q.segno('insegne', q.p('vessillo', 28.6, 27.6), 2.6).segno('bacheca', q.p('bacheca', 13, 28.4), 2.1).segno('cucine', q.p('montacarichi', 2.2, 29.1), 2);
  },
};
/** La sala cava: le radici fermano il passo per quanto sono larghe, e a nord si passa sotto un varco nella roccia. */
const cuore = q => { q.segno(q.m.id === 'sala_cuore' ? 'cuore' : 'cuore11', [16, 15], 2.1); for (const p of q.m.props) if (p.m === 'pilastro_radice') p.solid = 1.5; q.metti('varco_roccia', 16, 0, 0, { v: 1 }); q.segno('nord', [16, 0.4], 1.8); };
/** Laen’dor, prima e dopo: le stesse case nelle stesse strade. */
const laendor = q => {
  q.sgombra([13.4, 12.1, 1], [13.5, 15.3, 1], [23.6, 7.5, 0.6], [41, 22.3, 1.2], [23.8, 20.3, 1], [41.4, 7, 1.4], [44.4, 8.6, 1]);
  const A = q.sposta('casa', 18, 9.4, 18, 12.8, 0.12), B = q.sposta('casa', 24, 31.6, 26.8, 21.2, 0.08), D = q.p('casa', 10.4, 13), F = q.p('casa', 12.4, 23), M = q.sposta('mulino', 40, 19.4, 40, 19.4, 0.12);
  q.vialetto(A, [17.8, 20.4]).vialetto(B, [26.2, 25.2]).vialetto(D, [11.6, 17.4]).vialetto(F, [15.4, 24.6]).vialetto(q.p('casa_verde', 27, 8), [27, 12]).vialetto(M, [38.6, 23], [35.8, 19.4], [34.4, 17.4]).riga([[34.4, 25.6], [32.6, 27.4]], 0.7, ':');
  q.sposta('sacchi', 38.6, 23.4, 42.2, 20.6, 0.3); q.metti('campo', 24, 31, 0.05, { v: 0 }); q.metti('campo', 27.2, 31.4, 0, { v: 0 }); q.metti('campo', 20.8, 30.4, 0.1, { v: 0 }); q.metti('staccionata', 22.4, 28.6, 0.1); q.metti('staccionata', 24.5, 28.6, 0); q.sgombra([24, 31, 1.7], [27.2, 31.4, 1.7], [20.8, 30.4, 1.7]); q.sposta('carro', 29.6, 30, 31.4, 30.6, 1.2);
  q.metti('cartello', 41.2, 8.2, 0.5, { solid: 0.4 }); q.metti('pietra_confine', 44.9, 7.8, 0.4, { solid: 0.4, v: 1 }); q.metti('pietra_confine', 41.4, 6.8, 0.2, { solid: 0.4, v: 2 });
};

const CASE = /^(casa|casa_verde|casa_azzurra|chiesa|torre|torre_crepata|osservatorio|mulino|fienile|vano_scala)$/;
/** Oggetti tondi, piante e cornici: per loro vale il raggio. */
const TONDI = new Set([...NATURA, 'albero_segnato', 'portale', 'arco_rotto', 'arco_grata', 'porta_pali', 'arco_scala', 'varco_roccia', 'fortezza', 'fenditura', 'corda_tesa', 'passerella', 'passerella_acqua', 'ponte_rotto', 'orlo_anello', 'cavita_giada', 'pilastro_radice', 'pozzo', 'campana', 'colonna_arco', 'isola_cielo', 'croce', 'croce_strada', 'cartello', 'lampione', 'vessillo', 'insegna', 'candelabro', 'impalcatura', 'campo', 'edicola', 'cocci', 'vasi', 'sportello', 'montacarichi', 'grata']);
/** Applica il riordino a una mappa appena generata, poi le regole comuni. */
/** Mensole, scaffali, finestre e torce toccano la parete che hanno alle spalle. */
const accosta = m => { if (!m.generator) for (const p of m.props) if (ACCOSTATI.has(p.m)) { const d = retro(m, p); if (d !== null && d > 0.18 && d < 1.2) { p.x = tondo(p.x - Math.sin(p.r ?? 0) * (d - 0.03)); p.z = tondo(p.z - Math.cos(p.r ?? 0) * (d - 0.03)); } } };
export const riordina = m => {
  m.props.forEach((p, i) => { p.v ??= i % 6; }); accosta(m); const f = R[m.id]; if (f) { const q = new Luogo(m); f(q); m = q.fine(); accosta(m); }
  // niente alberi né massi contro i muri delle case, dentro gli arredi o addosso alle persone
  const C = m.props.filter(p => CASE.test(p.m)), D = m.props.filter(p => !NATURA.has(p.m) && !LIEVI.has(p.m) && !p.if && ingombro(p)), qui = [...m.entities, ...Object.values(m.spawns)].filter(e => e.x !== undefined);
  if (!m.generator) m.props = m.props.filter(p => !NATURA.has(p.m) || !(C.some(c => { const b = ingombro(c).b, t = 0.35 * (p.s ?? 1); return entra(p, c, [-t, t, -t, t], [b[0] - 0.7, b[1] + 0.7, b[2] - 0.7, b[3] + 0.7]) > 0; }) || D.some(c => entra(p, c) > 0.12) || (p.solid && qui.some(e => Math.hypot(e.x - p.x, e.z - p.z) < 1))));
  // staccionate e palizzate fermano il passo; ogni corpo allungato blocca per quanto occupa davvero
  for (const p of m.props) { if (/^(palizzata|staccionata|parapetto)$/.test(p.m)) p.solid ??= 0.5; if (TONDI.has(p.m) || p.area || m.generator) continue; const g = ingombro(p); if (!g) continue; if (!p.solid && !p.y && !LIEVI.has(p.m) && !/^(solchi|casa_assente|carro_fiume|barca|palo_acqua|spada_infissa|caduto|elmo|croce|falo_spento|pila_libri|catena|gabbia|sgabello|portone|sedia|secchio|frammento|leggio_legno|passerella.*|pozza|muro_torre)$/.test(p.m) && g.h > 0.55 && Math.min(g.b[1] - g.b[0], g.b[3] - g.b[2]) > 0.4) p.solid = 0.5; if (!p.solid) continue; const [x0, x1, z0, z1] = g.b, w = x1 - x0, d = z1 - z0; if (w < 0.3) continue; p.area = g.b.map(tondo); }
  return m;
};
