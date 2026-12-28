/** Copia pronta per GitHub Pages: gioco/ contiene pagina e programma, immagini e musica restano in public/assets. Si esegue con npm run build. */
import fs from 'node:fs'; import crypto from 'node:crypto';
const root = new URL('../', import.meta.url), out = new URL('gioco/', root), js = fs.readdirSync(new URL('dist/', root)).find(f => /^gioco-.*\.js$/.test(f)), src = fs.readFileSync(new URL('dist/' + js, root));
const v = crypto.createHash('sha256').update(src).digest('hex').slice(0, 10), page = fs.readFileSync(new URL('dist/index.html', root), 'utf8').replace('<html lang="it">', '<html lang="it" data-assets="../public/assets">').replace(`./${js}`, `./gioco.js?v=${v}`);
if (!page.includes('data-assets') || !page.includes('gioco.js?v=')) throw new Error('dist/index.html ha una forma inattesa'); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(new URL('gioco.js', out), src); fs.writeFileSync(new URL('index.html', out), page); console.log(`Pages: gioco/ aggiornata (${(src.length / 1e6).toFixed(1)} MB)`);
