/** Apre tutte le mappe due volte e controlla che geometrie, texture e programmi non crescano. Uso: node tools/mappe-memoria.mjs [qualità] */
import fs from 'node:fs'; import { open } from '../tests/e2e/lib.mjs';
const q = process.argv[2] ?? 'alta', dir = new URL('../data/maps/', import.meta.url), M = fs.readdirSync(dir).map(f => { const m = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')); return [m.id, Object.keys(m.spawns)[0]]; });
const { page, browser, errors } = await open({ w: 160, h: 90, q });
const giro = () => page.evaluate(M => { const g = gioco, st = g.stage, f = st.__f ??= st.frame.bind(st); st.frame = () => {}; g.fast = true; const R = [], T = []; for (const [m, s] of M) { g.begin(g.nuovaPartita('MEM')); g.ses.enterMap(m, s); const t = performance.now(); g.showMap(); T.push(performance.now() - t); f(0.016); const i = st.r.info; R.push([m, i.memory.geometries, i.memory.textures, i.programs.length]); } st.frame = f; return { R, max: Math.round(Math.max(...T)), medio: Math.round(T.reduce((a, b) => a + b) / T.length) }; }, M);
const a = await giro(), b = await giro(), c = await giro(); let ko = 0;
// Una rete conta solo da quando entra in vista, quindi si confronta la stessa mappa di partenza dopo ogni giro completo.
// Le texture comuni (vegetazione) si caricano al primo uso: si contano dal secondo giro.
if (b.R[0][1] > a.R[0][1] || c.R[0][1] > b.R[0][1] || c.R[0][2] > b.R[0][2]) ko++; if (c.R.at(-1)[3] > b.R.at(-1)[3]) ko++;
console.log(q, M.length, 'mappe × 3; crescita:', ko, '; caricamento medio/max ms', b.medio, b.max, '; programmi', c.R.at(-1)[3], '; prima mappa nei tre giri', a.R[0].join(' '), '|', b.R[0].join(' '), '|', c.R[0].join(' ')); console.log('errori:', errors.length, errors.slice(0, 2).join('\n').slice(0, 600)); await browser.close(); process.exit(ko || errors.length ? 1 : 0);
