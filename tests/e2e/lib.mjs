import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export async function open({ w = 1280, h = 720, url = 'file://' + ROOT + '/dist/index.html?collaudo', q = 'media', scale = 1 } = {}) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale }); const errors = [];
  page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE/.test(m.text()))) errors.push(m.text().slice(0, 400)); }); page.on('pageerror', e => errors.push('PAGEERROR ' + e.message + '\n' + (e.stack ?? '').slice(0, 500))); page.on('requestfailed', r => { if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) errors.push('RICHIESTA ' + r.url()); });
  if (q) await page.addInitScript(([k, q]) => { try { if (!localStorage[k]) localStorage[k] = JSON.stringify({ quality: q }); } catch { /* origine senza archivio */ } }, ['vdn-rpg.impostazioni', q]);
  await page.goto(url); await page.waitForFunction(() => window.gioco || document.querySelector('.fatal'), null, { timeout: 20000 });
  if (q) await page.evaluate(q => { gioco.set.quality = q; gioco.set.still = true; gioco.set.tutorial = false; gioco.apply(); }, q);
  return { browser, page, errors };
}
