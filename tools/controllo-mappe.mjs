/**
 * Controllo della disposizione: oggetti compenetrati, nei muri o attraversabili, uscite senza passaggio, segnali lontani dalla loro cosa.
 * Usa gli ingombri misurati sulle geometrie vere (`ingombri.json`). Lo eseguono `npm test` e, da riga di comando, `node tools/controllo-mappe.mjs [mappe]`.
 */
import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
export const INGOMBRI = JSON.parse(fs.readFileSync(new URL('./ingombri.json', import.meta.url), 'utf8'));
export const NATURA = new Set(['roccia', 'pino', 'cipresso', 'albero_rosso', 'salice', 'canne', 'stalagmite', 'stalattite', 'fogli', 'isola_cielo', 'valle', 'citta', 'cespuglio']);
/** Ciò che si attraversa passandoci sotto o in mezzo: conta solo la cornice. */
export const VARCHI = new Set(['albero_segnato', 'portale', 'arco_rotto', 'arco_grata', 'porta_pali', 'grata', 'portone', 'sportello', 'porta_muro', 'porta_casa', 'porta_bianca', 'arco_scala', 'vano_scala', 'varco_roccia', 'pietra_confine', 'cartello', 'croce_strada', 'montacarichi', 'fenditura', 'orlo_anello', 'fortezza', 'torre', 'torre_crepata', 'casa', 'casa_verde', 'casa_azzurra', 'casa_assente', 'chiesa', 'osservatorio', 'mulino', 'fienile', 'corda_tesa', 'passerella', 'passerella_acqua', 'ponte_rotto', 'colonna_arco', 'parete_muschio', 'cavita_giada']);
/** Due oggetti nello stesso identico punto sono uno dentro l’altro di proposito (il cuore nella gabbia). */
/** Bassi, sospesi o fatti per stare in mezzo ad altro: niente corpo contro corpo. */
export const LIEVI = new Set(['pozza', 'fascio_luce', 'solchi', 'fogli', 'cenere', 'catena', 'corda', 'segno_vala', 'mano_mozzata', 'tavolette', 'foglio_oggetto', 'campo', 'pecora', 'pali_segati', 'corda_tesa', 'passerella', 'passerella_acqua', 'ponte_rotto', 'ponte_giada', 'masso_piatto', 'cavita_giada', 'orlo_anello', 'rosone', 'drappo', 'vetrata', 'penna', 'impronte', 'mantello', 'pergamene', 'torcia_muro', 'mensola', 'finestra', 'nicchia', 'stalattite', 'valle', 'citta', 'fortezza', 'campana', 'catena_pozzo', 'isola_cielo', 'fenditura', 'parete_muschio', 'canne', 'mappa_tavolo', 'fessura', 'campana_riflessa', 'cuore', 'scudo', 'ampolle', 'candelabro', 'impalcatura', 'lanterna']);
const TETTO = new Set(['#', 'b', ' ']);
export const ingombro = p => { const v = INGOMBRI[p.m]; if (!v) return; const q = v[Math.abs(Math.floor(p.v ?? 0)) % v.length], s = p.s ?? 1; return { b: q.slice(0, 4).map(n => n * s), h: q[4] * s, lo: q[5] * s }; };
const angoli = (p, [x0, x1, z0, z1]) => { const c = Math.cos(p.r ?? 0), n = Math.sin(p.r ?? 0); return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([a, b]) => [p.x + c * a + n * b, p.z - n * a + c * b]); };
/** Di quanto due rettangoli ruotati entrano l’uno nell’altro (assi separatori); 0 se non si toccano. */
export function entra(p, q, bp = ingombro(p)?.b, bq = ingombro(q)?.b) {
  if (!bp || !bq) return 0; const A = angoli(p, bp), B = angoli(q, bq); let min = 9;
  for (const r of [p.r ?? 0, q.r ?? 0]) for (const [ax, az] of [[Math.cos(r), -Math.sin(r)], [Math.sin(r), Math.cos(r)]]) { const pr = P => { const d = P.map(([x, z]) => x * ax + z * az); return [Math.min(...d), Math.max(...d)]; }, [a0, a1] = pr(A), [b0, b1] = pr(B), o = Math.min(a1, b1) - Math.max(a0, b0); if (o <= 0) return 0; min = Math.min(min, o); }
  return min;
}
const dista = (p, b, x, z) => { const c = Math.cos(p.r ?? 0), n = Math.sin(p.r ?? 0), dx = x - p.x, dz = z - p.z, a = dx * c - dz * n, d = dx * n + dz * c; return Math.hypot(Math.max(b[0] - a, 0, a - b[1]), Math.max(b[2] - d, 0, d - b[3])); };
export const lontano = (p, x, z) => { const i = ingombro(p); return i ? dista(p, i.b, x, z) : Math.hypot(p.x - x, p.z - z); };
const bloccata = (m, x, z) => m.props.some(p => { if (!p.solid || p.if) return false; if (p.area) return dista(p, p.area.map((v, i) => v + (i % 2 ? 0.2 : -0.2)), x, z) < 1e-6; return Math.hypot(p.x - x, p.z - z) <= Math.max(p.solid, 0.5); });

/** Ciò che sta appeso o accostato a una parete, e di quanto il suo retro ne dista (null: dietro non c’è muro). */
export const APPESI = new Set(['mensola', 'finestra', 'torcia_muro', 'scudo', 'vetrata']), ACCOSTATI = new Set([...APPESI, 'scaffale', 'credenza', 'cassettone']);
export function retro(m, p) { const b = ingombro(p)?.b, r = p.r ?? 0; if (!b) return null; for (let d = 0; d < 3; d += 0.02) if (TETTO.has(m.grid[Math.round(p.z - Math.cos(r) * d)]?.[Math.round(p.x - Math.sin(r) * d)] ?? ' ')) return d + b[2]; return null; }

/** Le interazioni che di proposito non hanno un oggetto: il luogo stesso è la cosa. */
export const LUOGHI = { ponte: ['incisione', 'ombra', 'attesa', 'sasso'] };
export function controlla(m) {
  const out = [], at = p => `${p.m} (${p.x}, ${p.z})`, ch = (x, z) => m.grid[Math.round(z)]?.[Math.round(x)] ?? ' '; if (m.generator) return out;
  const P = m.props.map(p => ({ p, i: ingombro(p) })).filter(q => q.i), corpi = P.filter(({ p, i }) => !LIEVI.has(p.m) && i.h - i.lo > 0.3 && !((p.y ?? 0) > 0.3));
  for (let a = 0; a < corpi.length; a++) for (let b = a + 1; b < corpi.length; b++) { const p = corpi[a].p, q = corpi[b].p; if ((p.if && q.if) || (p.m === 'pilastro_radice' && q.m === p.m) || (NATURA.has(p.m) && NATURA.has(q.m)) || Math.hypot(p.x - q.x, p.z - q.z) > 14 || Math.hypot(p.x - q.x, p.z - q.z) < 0.05) continue; if ((NATURA.has(p.m) && TETTO.has(ch(p.x, p.z))) || (NATURA.has(q.m) && TETTO.has(ch(q.x, q.z)))) continue; const o = entra(p, q); if (o > 0.22) out.push(`${at(p)} entra per ${o.toFixed(2)} m in ${at(q)}`); }
  for (const { p, i } of corpi) {
    if (NATURA.has(p.m) || p.m === 'parapetto') continue; const [x0, x1, z0, z1] = i.b; let w = 0, n = 0, free = 0; const c = Math.cos(p.r ?? 0), s = Math.sin(p.r ?? 0);
    for (let u = 0; u <= 6; u++) for (let v = 0; v <= 6; v++) { const a = x0 + (x1 - x0) * u / 6, d = z0 + (z1 - z0) * v / 6, t = ch(p.x + c * a + s * d, p.z - s * a + c * d); n++; if (TETTO.has(t)) w++; }
    if (!VARCHI.has(p.m) && m.theme !== 'x' && w / n > 0.35 && w / n < 1) out.push(`${at(p)} sta per ${Math.round(w / n * 100)}% dentro un muro`);
    if (p.m === 'pilastro_radice' ? p.solid >= 1.5 : VARCHI.has(p.m) && !/^(casa(?!_assente)|chiesa|torre|osservatorio|mulino|fienile|vano)/.test(p.m)) continue;
    for (let z = Math.ceil(p.z - 6); z <= p.z + 6; z++) for (let x = Math.ceil(p.x - 6); x <= p.x + 6; x++) if (!'#~kwb '.includes(ch(x, z)) && dista(p, [x0 + 0.12, x1 - 0.12, z0 + 0.12, z1 - 0.12], x, z) === 0 && Math.min(x1 - x0, z1 - z0) > 0.45 && i.h > 0.6) { if (!bloccata(m, x, z) && !p.if) free++; }
    if (free) out.push(`${at(p)} si attraversa in ${free} celle`);
  }
  for (const p of m.props) if (APPESI.has(p.m)) { const d = retro(m, p); if (d === null || d > 0.3) out.push(`${at(p)} è appeso nel vuoto${d === null ? '' : `, a ${d.toFixed(1)} m dal muro`}`); }
  for (const e of m.entities) {
    if (e.kind === 'innesco' || !e.node) continue; const [x, z] = e.segno ?? [e.x, e.z];
    if (e.segno && Math.hypot(x - e.x, z - e.z) > 4.2) out.push(`il segnale di «${e.id}» è a ${Math.hypot(x - e.x, z - e.z).toFixed(1)} m da dove si interagisce`);
    if (e.kind === 'npc') { if (bloccata(m, e.x, e.z)) out.push(`«${e.id}» sta dentro un oggetto`); continue; }
    if (LUOGHI[m.id]?.includes(e.id)) continue;
    if (e.kind === 'uscita') { if (!m.props.some(p => VARCHI.has(p.m) && lontano(p, x, z) < 2.6)) out.push(`l’uscita «${e.id}» non ha una porta, una scala o una pietra di confine`); }
    else if (!e.model && !m.props.some(p => !NATURA.has(p.m) && p.m !== 'fascio_luce' && !(p.m === 'fogli') && lontano(p, x, z) < 1.1)) out.push(`presso «${e.id}» (${e.label}) non si vede nulla`);
  }
  for (const [k, s] of Object.entries(m.spawns)) if (bloccata(m, s.x, s.z)) out.push(`l’arrivo «${k}» è occupato`);
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const dir = new URL('../data/maps/', import.meta.url); let n = 0; for (const f of fs.readdirSync(dir)) { const id = f.slice(0, -5); if (process.argv[2] && !process.argv[2].split(',').includes(id)) continue; const r = controlla(JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'))); n += r.length; if (r.length) console.log(`== ${id}\n  ` + r.join('\n  ')); } console.log(n, 'segnalazioni'); process.exitCode = n ? 1 : 0; }
