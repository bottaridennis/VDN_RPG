/**
 * Misura l'ingombro vero di ogni oggetto di scena, dalle geometrie che il gioco disegna, e lo scrive in `tools/ingombri.json`.
 * Uso: node tools/ingombri.mjs [indirizzo]. Va rifatto quando cambia un modello; lo legge `riordino.mjs` e il controllo delle mappe.
 * Voce: [x0, x1, z0, z1] fra 0,15 e 1,3 m da terra, poi altezza totale e quota del punto più basso.
 */
import { open } from '../tests/e2e/lib.mjs'; import fs from 'node:fs';
const { page, browser, errors } = await open({ w: 200, h: 200, q: 'bassa', ...(process.argv[2] ? { url: process.argv[2] } : {}) });
const src = fs.readFileSync(new URL('../src/render/props.ts', import.meta.url), 'utf8'), body = src.slice(src.indexOf('export const PROPS'), src.indexOf('export function propKit'));
const names = [...new Set([...body.matchAll(/(?:^ {2}|, |, \/\*[^*]*\*\/ )([a-z][a-z_0-9]*): (?:\([kvKq, _:a-zA-Z]*\)|[kK]) =>/gm), ...body.matchAll(/^ {2}([a-z_0-9]+)[:(]/gm)].map(m => m[1]))];
const R = await page.evaluate(names => {
  const g = gioco; g.begin(g.nuovaPartita('G')); g.loop = () => {}; const st = g.stage, G = st.world.constructor, out = {}, x = 26, z = 21; g.ses.enterMap('pianura', 'strada'); g.showMap(); const y0 = st.terrain.at(x, z);
  for (const m of names) for (let v = 0; v < 6; v++) {
    const q = new G(); try { st.addProps([{ m, v, x, z, solid: 1 }], q, []); } catch { break; } q.updateMatrixWorld(true); const b = [1e9, -1e9, 1e9, -1e9]; let hi = -1e9, lo = 1e9;
    q.traverse(o => {
      const a = o.geometry; if (!a?.attributes.position || o.isPoints || o.material?.isShaderMaterial) return; const P = a.attributes.position, I = a.index, M = o.matrixWorld.elements, pt = j => { const X = P.getX(j), Y = P.getY(j), Z = P.getZ(j); return [M[0] * X + M[4] * Y + M[8] * Z + M[12] - x, M[1] * X + M[5] * Y + M[9] * Z + M[13] - y0, M[2] * X + M[6] * Y + M[10] * Z + M[14] - z]; };
      const add = p => { b[0] = Math.min(b[0], p[0]); b[1] = Math.max(b[1], p[0]); b[2] = Math.min(b[2], p[2]); b[3] = Math.max(b[3], p[2]); }, n = I ? I.count : P.count;
      for (let t = 0; t < n; t += 3) { const T = [0, 1, 2].map(i => pt(I ? I.getX(t + i) : t + i)); for (let i = 0; i < 3; i++) { const p = T[i], w = T[(i + 1) % 3]; hi = Math.max(hi, p[1]); lo = Math.min(lo, p[1]); if (p[1] >= 0.15 && p[1] <= 1.3) add(p); for (const h of [0.15, 1.3]) if ((p[1] - h) * (w[1] - h) < 0) { const k = (h - p[1]) / (w[1] - p[1]); add(p.map((c, j) => c + (w[j] - c) * k)); } } }
    });
    if (hi > -1e8) out[`${m}/${v}`] = [...(b[0] > 1e8 ? [0, 0, 0, 0] : b), hi, lo].map(n => Math.round(n * 100) / 100);
  }
  return out;
}, names);
const slim = {}; for (const m of names) { const vs = [0, 1, 2, 3, 4, 5].map(v => R[`${m}/${v}`]).filter(Boolean); if (vs.length) slim[m] = vs.every(v => v.every((n, i) => Math.abs(n - vs[0][i]) < 0.12)) ? [vs[0]] : vs; }
fs.writeFileSync(new URL('./ingombri.json', import.meta.url), '{\n' + Object.entries(slim).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n'); console.log(Object.keys(slim).length, 'modelli; senza misura:', names.filter(n => !slim[n]).join(' ') || 'nessuno', errors.length ? errors.slice(0, 2) : ''); await browser.close(); process.exit();
