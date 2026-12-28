/** Genera docs/GRAFO.md dai dialoghi: il documento non può divergere dal gioco. */
import fs from 'node:fs'; import { NODES } from '../src/core/data';
const esc = (t: string) => t.replace(/["«»]/g, '').replace(/[<>{}|]/g, ' ').slice(0, 46);
let out = '# Grafo completo dei nodi (generato da `npm run grafo`)\n\nContiene anticipazioni. Linea continua: scelta o prosecuzione. ✓ e ✗: prova riuscita o fallita.\n';
for (const c of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) { const ns = Object.values(NODES).filter(n => n.id.startsWith(`C${String(c).padStart(2, '0')}_`)); out += `\n## ${c > 12 ? 'Epilogo' : `Capitolo ${c}`} · ${ns.length} nodi\n\n\`\`\`mermaid\nflowchart TD\n`; for (const n of ns) { const L = (to: string | undefined, l = '') => { if (to) out += `  ${n.id} -->${l ? `|"${esc(l)}"|` : ''} ${to}\n`; }; L(n.next); n.route?.forEach(r => L(r.next, (r.if ?? []).map(x => typeof x === 'string' ? x : 'condizione').join(' e ') || 'altrimenti')); n.choices?.forEach(q => { L(q.next, q.label); L(q.success?.next, '✓ ' + q.label); L(q.failure?.next, '✗ ' + q.label); }); } out += '```\n'; }
fs.writeFileSync('docs/GRAFO.md', out); console.log('docs/GRAFO.md');
