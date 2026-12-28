import * as THREE from 'three';
import coloreURL from '../../art/texture/colore.webp?inline';
import normaleURL from '../../art/texture/normale.webp?inline';
import mascheraURL from '../../art/texture/maschera.webp?inline';
import personaggiURL from '../assets/arte/personaggi.bin?inline';
import ambienteURL from '../assets/arte/ambiente.bin?inline';

/** Reti e texture create per il gioco (sorgenti in tools/arte), incorporate nel file: funzionano anche senza server. */
export const NL = 18;
export const LAYER = { pietra: 0, roccia: 1, legno: 2, metallo: 3, tessuto: 4, cuoio: 5, intonaco: 6, tegole: 7, terra: 8, erba: 9, lastricato: 10, fogliame: 11, pelle: 12, corteccia: 13, liscio: 14, ghiaia: 15, muratura: 16, assi: 17, luce: 31 } as const;
interface Head { n: number; t: number; lo: number[]; s: number[]; p: number; r: number; c: number; q: number; i: number; j?: number; w?: number; y?: number }
export interface Net { pos: Float32Array; nor: Int8Array; col: Uint8Array; q: Uint8Array; idx: Uint16Array; J?: Uint8Array; W?: Uint8Array; sway?: Uint8Array }
export const tex = { colore: null as THREE.DataArrayTexture | null, normale: null as THREE.DataArrayTexture | null, maschera: null as THREE.DataArrayTexture | null };
export const people = new Map<string, Net>(), scenery = new Map<string, Net>(); export let bones: [string, string | null, [number, number, number]][] = []; export let slots: string[] = [];

const bytes = (u: string) => { const s = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
async function unpack(url: string, into: Map<string, Net>) {
  const b = await new Response(new Blob([bytes(url) as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { m: Record<string, Head>; x: { ossa?: typeof bones; slot?: string[] } }, o = 4 + n;
  for (const [k, m] of Object.entries(h.m)) { const P = new Uint16Array(b, o + m.p, m.n * 3), pos = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) pos[i] = m.lo[i % 3] + P[i] / 65535 * m.s[i % 3]; into.set(k, { pos, nor: new Int8Array(b, o + m.r, m.n * 3), col: new Uint8Array(b, o + m.c, m.n * 3), q: new Uint8Array(b, o + m.q, m.n), idx: new Uint16Array(b, o + m.i, m.t), J: m.j === undefined ? undefined : new Uint8Array(b, o + m.j, m.n * 4), W: m.w === undefined ? undefined : new Uint8Array(b, o + m.w, m.n * 4), sway: m.y === undefined ? undefined : new Uint8Array(b, o + m.y, m.n) }); }
  return h.x;
}
async function array(url: string, size: number, srgb: boolean) {
  const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = size; c.height = size * NL; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, size, size * NL); const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, size, size * NL).data.buffer), size, size, NL);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
}
export async function loadArt(size: number, aniso: number) {
  const [c, n, m, x] = await Promise.all([array(coloreURL, size, false), array(normaleURL, size, false), array(mascheraURL, size, false), unpack(personaggiURL, people), unpack(ambienteURL, scenery)]);
  for (const t of [c, n, m]) t.anisotropy = aniso; tex.colore = c; tex.normale = n; tex.maschera = m; bones = x.ossa!; slots = x.slot!;
}
