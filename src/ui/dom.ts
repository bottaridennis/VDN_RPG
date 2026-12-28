export type Kids = (Node | string | undefined | false | null)[];
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, a: Record<string, unknown> | null = null, ...kids: Kids): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); for (const [k, v] of Object.entries(a ?? {})) { if (v === undefined || v === false || v === null) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'class') e.className = String(v); else if (k === 'style') e.setAttribute('style', String(v)); else if (k in e && k !== 'list') (e as unknown as Record<string, unknown>)[k] = v; else e.setAttribute(k, v === true ? '' : String(v)); }
  for (const c of kids) if (c) e.append(c); return e;
}
export const img = (n: string, cls = '', alt = '') => h('img', { src: `./assets/img/${n}.webp`, class: cls, alt, draggable: false });
const focusable = 'button:not([disabled]), input, select, [tabindex="0"]';
export const topLayer = (): HTMLElement | undefined => [...document.querySelectorAll<HTMLElement>('.layer')].filter(e => !e.hidden && e.offsetParent !== null).sort((a, b) => Number(a.dataset.z ?? 0) - Number(b.dataset.z ?? 0)).at(-1);
/** Navigazione spaziale con frecce o croce direzionale. */
export function moveFocus(dx: number, dy: number, root = topLayer()): boolean {
  if (!root) return false; const all = [...root.querySelectorAll<HTMLElement>(focusable)].filter(e => e.offsetParent !== null); if (!all.length) return false; const cur = document.activeElement as HTMLElement; if (!all.includes(cur)) { all[0].focus(); return true; }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best: HTMLElement | undefined, bd = 1e9;
  for (const e of all) { if (e === cur) continue; const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - ax, y = b.top + b.height / 2 - ay, along = x * dx + y * dy; if (along <= 4) continue; const side = dx ? (b.top < a.bottom && b.bottom > a.top ? 0 : Math.abs(y)) : (b.left < a.right && b.right > a.left ? 0 : Math.abs(x)); const d = along + side * 2.5; if (d < bd) { bd = d; best = e; } }
  if (!best) { const i = all.indexOf(cur) + (dx + dy > 0 ? 1 : -1); best = all[(i + all.length) % all.length]; }
  best.focus(); best.scrollIntoView({ block: 'nearest' }); return true;
}
export const fmtTime = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
export const clock = (sec: number) => `${Math.floor(sec / 3600)}:${String(Math.floor(sec / 60) % 60).padStart(2, '0')}`;
