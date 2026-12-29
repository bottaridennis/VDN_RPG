// Ritratti dei personaggi secondari e degli avversari, ripresi dai modelli tridimensionali del gioco (nessuna immagine esterna).
// node tools/busti.mjs [id,id…]   richiede `npm run build`; scrive public/assets/img/busto-<id>.webp
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { open } from '../tests/e2e/lib.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), only = process.argv[2]?.split(','), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'busti-')), W = 480, H = 600;
const { page, browser, errors } = await open({ w: W, h: H, q: 'media' });
const spawn = Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'data/maps/laendor.json'), 'utf8')).spawns)[0];
const ids = await page.evaluate(sp => {
  const g = gioco, st = g.stage; g.begin(g.nuovaPartita('busti')); g.ses.enterMap('laendor', sp); g.showMap(); st.frame(0.001, false); st.draw = st.frame.bind(st); st.frame = () => {}; g.explore = () => {}; for (const k of [...st.actors.keys()]) st.removeActor(k);
  const keep = new Set(st.scene.children.filter(o => o.isLight || o.type === 'Object3D')); st.scene.children.forEach(o => { if (!keep.has(o)) o.visible = false; }); st.scene.fog.near = 60; st.scene.fog.far = 200;
// fondale: lo stesso cielo del gioco, in ombra
  st.sky.visible = true; const u = st.sky.material.uniforms; u.a.value.set('#0b0d0f'); u.b.value.set('#1d1d1c'); u.c.value.set('#4a4234'); return g.modelli();
}, spawn);
for (const id of ids.filter(i => !only || only.includes(i))) {
  const data = await page.evaluate(id => {
    const st = gioco.stage, p = st.leadPos; for (const k of [...st.actors.keys()]) st.removeActor(k); const A = st.actor('t', id, p.x, p.z, 0); A.yaw = A.root.rotation.y = 0.12; if ('gesT' in A) { A.gesT = 99; A.glanceT = 99; A.glance = 0.12; A.blink = 9; } for (let i = 0; i < 90; i++) A.update(1 / 60); const hand = ['braccio', 'braccio_ladro'].includes(id), blade = id === 'lama';
    A.root.updateWorldMatrix(true, true); const f = st.focus; f.copy(A.root.position); let up = 1, dist = 3.4; if (A.b?.head) { const e = A.b.head.matrixWorld.elements, k = A.look?.height ?? 1; f.x = e[12]; f.z = e[14]; up = e[13] - f.y + 0.07 * k; dist = 0.8 * Math.max(0.88, k); } else if (hand) { up = 0.55; dist = 1.7; } else { up = blade ? 1.15 : 1; dist = blade ? 1.5 : 3; } st.bias = up; st.el = 3; st.yaw = st.yawT = 0.42; st.zoom = st.zoomT = dist; st.cur.init = false; return null;
  }, id);
  void data;
  const url = await page.evaluate(() => { const st = gioco.stage, A = st.actors.get('t'), up = A.update; st.draw(0.0001); st.draw(0.0001); /* i primi quadri scelgono la rete vicina */ A.update = () => {}; st.draw(0.0001); A.update = up; return st.canvas.toDataURL('image/png'); }); const f = path.join(tmp, id + '.png'); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close(); if (errors.length) console.log(errors.slice(0, 5));
execFileSync('python3', ['-I', path.join(root, 'tools/arte/busti.py'), tmp, path.join(root, 'public/assets/img')], { stdio: 'inherit' }); fs.rmSync(tmp, { recursive: true });
