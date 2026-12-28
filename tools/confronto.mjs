/** Stesse inquadrature e stesse misure su una build. Uso: node tools/confronto.mjs <cartella dist> <cartella uscita> [qualità] [filtro] */
import fs from 'node:fs'; import path from 'node:path'; import { open } from '../tests/e2e/lib.mjs';
const [, , dist, out, q = 'alta', filtro] = process.argv; fs.mkdirSync(out, { recursive: true });
// nome, mappa, punto d'ingresso, distanza camera, nodo di dialogo (facoltativo), spostamento
const SCENE = [
  ['01-crinale', 'crinale', null, 17], ['02-ponte', 'ponte', null, 20], ['03-cuore', 'sala_cuore', null, 17], ['04-laendor', 'laendor', null, 20], ['05-mythern', 'mythern', 'porta', 24], ['06-biblioteca', 'biblioteca', null, 19],
  ['07-ponte-nomi', 'ponte_nomi', 'inizio', 19], ['08-mulino', 'mulino_vecchio', null, 19], ['09-valli', 'valli_rovesciate', 'strada', 19], ['10-fortezza', 'fortezza', null, 20], ['11-gruppo', 'crinale', null, 5.5], ['12-fossa-ritorno', 'ritorno', 'strada', 20], ['13-dialogo-dera', 'pianura', 'strada', 17, 'C09_DERA'], ['14-dialogo-ilenne', 'vasche', 'vicolo', 17, 'C08_ILENNE'], ['15-dialogo-vaeron', 'ponte_nomi', 'inizio', 17, 'C11_VAERON'], ['16-guado', 'guado', null, 20],
].filter(s => !filtro || new RegExp(filtro).test(s[0]));
const { page, browser, errors } = await open({ w: 1280, h: 720, q, url: 'file://' + path.resolve(dist) + '/index.html?collaudo' }); const res = {};
const primo = m => Object.keys(JSON.parse(fs.readFileSync(new URL(`../data/maps/${m}.json`, import.meta.url), 'utf8')).spawns)[0];
for (const [nome, map, sp0, zoom, nodo] of SCENE) {
  const sp = sp0 ?? primo(map);
  const ok = await page.evaluate(([map, sp, zoom, nodo]) => { const g = gioco; g.fast = true; g.begin(g.nuovaPartita('FOTO')); const t0 = performance.now(); g.ses.enterMap(map, sp); g.showMap(); g.__load = performance.now() - t0; g.stage.zoom = g.stage.zoomT = zoom; g.hud.root.style.opacity = nodo ? '' : '0'; if (nodo) { g.mode = 'dialogo'; void g.talk(nodo); } return ''; }, [map, sp, zoom, nodo]);
  if (ok) { console.log(nome, ok); continue; } await page.waitForTimeout(q === 'alta' ? 4500 : 2000);
  const m = await page.evaluate(async () => { const g = gioco, r = g.stage.r, i = r.info; i.autoReset = false; i.reset(); g.stage.frame(0.016); const calls = i.render.calls, tri = i.render.triangles; const gl = r.getContext(), px = new Uint8Array(4); const T = [], J = []; for (let k = 0; k < 5; k++) { const a = performance.now(); g.stage.frame(0.016); J.push(performance.now() - a); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); T.push(performance.now() - a); } i.autoReset = true; const md = a => +a.sort((x, y) => x - y)[2].toFixed(1); return { draw_call: calls, triangoli: tri, ms_frame_software: md(T), ms_cpu_js: md(J), geometrie: i.memory.geometries, texture: i.memory.textures, ms_caricamento: Math.round(g.__load) }; });
  res[nome] = m; await page.screenshot({ path: path.join(out, nome + '.png') }); console.log(nome, JSON.stringify(m));
}
fs.writeFileSync(path.join(out, `misure-${q}.json`), JSON.stringify(res, null, 1)); console.log('errori:', errors.length, errors.slice(0, 5).join('\n').slice(0, 1200)); await browser.close();
