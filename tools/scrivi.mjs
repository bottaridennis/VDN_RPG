// Compila tools/racconto/capNN.txt in data/dialogues/capNN.json. Uso: node tools/scrivi.mjs [04 05 06]
// Forma: «# NODO cam=… art=…», «+effetti», «>seguito», «~condizioni>nodo», righe di testo, «{condizioni} testo», «- id: etichetta» con righe rientrate (if, need, cost, do, to, rep, chk, adv, dis, ok, ko).
import { readFileSync, writeFileSync } from 'node:fs';
const conds = t => t.split(';').map(x => x.trim()).filter(Boolean).map(x => /^\(.*\)$/.test(x) ? { any: x.slice(1, -1).split('|').map(y => (y.includes('&') ? { all: y.split('&') } : y)) } : x);
const flat = t => { const c = conds(t); return c.length > 1 ? { all: c } : c[0]; };
const lconds = t => (t.includes('(') ? conds(t) : t);
const list = t => t.split(';').map(x => x.trim()).filter(Boolean);
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : ['04', '05', '06', '07', '08', '09', '10', '11', '12', '13']) {
  const nodes = []; let node, ch;
  readFileSync(new URL(`./racconto/cap${n}.txt`, import.meta.url), 'utf8').split('\n').forEach((raw, i) => {
    const err = m => { throw new Error(`cap${n}.txt:${i + 1}: ${m}`); };
    if (!raw.trim() || raw.startsWith('//')) return;
    if (raw.startsWith('# ')) { const [id, ...o] = raw.slice(2).trim().split(/\s+/); node = { id }; ch = undefined; for (const x of o) { const [k, v] = x.split('='); if (!['cam', 'art'].includes(k)) err(k); node[k] = v; } node.lines = []; nodes.push(node); return; }
    if (!node) err('testo fuori da un nodo');
    if (/^  \S/.test(raw)) {
      if (!ch) err('riga rientrata senza scelta'); const m = /^(\w+)\s*(.*)$/.exec(raw.trim()), k = m[1], v = m[2];
      if (k === 'if') ch.showIf = conds(v); else if (k === 'need') { const [c, l] = v.split(' ! '); if (!l) err('manca il motivo'); (ch.needs ??= []).push({ if: conds(c), why: l }); ch.requires = ch.needs.flatMap(x => x.if); ch.locked = ch.needs[0].why; }
      else if (k === 'cost') ch.cost = v; else if (k === 'do') ch.effects = list(v); else if (k === 'to') ch.next = v; else if (k === 'rep') ch.repeat = true;
      else if (k === 'chk') { const [a, s, dc] = v.split(' '); ch.check = { actor: a, ...(s.startsWith('ts_') ? { save: s.slice(3) } : s.startsWith('car_') ? { ability: s.slice(4) } : { skill: s }), dc: +dc }; if (a !== 'leader') ch.actor = a; }
      else if (k === 'adv' || k === 'dis') { const [c, w] = v.split(' :: '); if (!w) err('manca il perché'); ch.check[k] = flat(c); ch.check[k + 'Why'] = w; }
      else if (k === 'ok' || k === 'ko') { const [e, to] = v.split('>').length === 2 ? v.split('>') : err('serve > nodo'); ch[k === 'ok' ? 'success' : 'failure'] = { effects: list(e), next: to.trim() }; }
      else if (k === 'chi') ch.actor = v; else err(`voce sconosciuta ${k}`);
      return;
    }
    const t = raw.trim();
    if (t.startsWith('- ')) { const m = /^- (\w+): (.+)$/.exec(t) ?? err('scelta malformata'); ch = { id: m[1], label: m[2] }; (node.choices ??= []).push(ch); }
    else if (t.startsWith('+')) node.onEnter = [...(node.onEnter ?? []), ...list(t.slice(1))];
    else if (t.startsWith('>')) node.next = t.slice(1).trim();
    else if (t.startsWith('~')) { const j = t.lastIndexOf('>'); (node.route ??= []).push({ ...(j > 1 ? { if: conds(t.slice(1, j)) } : {}), next: t.slice(j + 1).trim() }); }
    else if (t.startsWith('{')) { const j = t.indexOf('}'); node.lines.push([lconds(t.slice(1, j)), t.slice(j + 1).trim().replace(/\\n/g, '\n')]); }
    else node.lines.push(t.replace(/\\n/g, '\n'));
  });
  writeFileSync(new URL(`../data/dialogues/cap${n}.json`, import.meta.url), `{"id":"cap${n}","chapter":${+n},"nodes":[\n${nodes.map(x => { for (const c of x.choices ?? []) if (c.needs?.length < 2) delete c.needs; return JSON.stringify(x); }).join(',\n')}\n]}\n`);
  console.log(`cap${n}: ${nodes.length} nodi`);
}
