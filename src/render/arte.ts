import * as THREE from 'three';
import coloreURL from '../../art/texture/colore.webp?inline';
import normaleURL from '../../art/texture/normale.webp?inline';
import mascheraURL from '../../art/texture/maschera.webp?inline';
import pgColoreURL from '../../art/texture/pg_colore.webp?inline';
import pgNormaleURL from '../../art/texture/pg_normale.webp?inline';
import ntColoreURL from '../../art/texture/nt_colore.webp?inline';
import ntRilievoURL from '../../art/texture/nt_rilievo.webp?inline';
import edColoreURL from '../../art/texture/ed_colore.webp?inline';
import edRilievoURL from '../../art/texture/ed_rilievo.webp?inline';
import edificiURL from '../assets/arte/edifici.bin?inline';
import naturaURL from '../assets/arte/natura.bin?inline';
import animazioniURL from '../assets/arte/animazioni.bin?inline';
import personaggiURL from '../assets/arte/personaggi.bin?inline';
import ambienteURL from '../assets/arte/ambiente.bin?inline';

/** Reti, texture e animazioni (sorgenti in tools/arte; corpi, abiti, clip e vegetazione dai pacchetti CC0 di Quaternius), incorporate nel file: funzionano anche senza server. */
export const NL = 18;
export const LAYER = { pietra: 0, roccia: 1, legno: 2, metallo: 3, tessuto: 4, cuoio: 5, intonaco: 6, tegole: 7, terra: 8, erba: 9, lastricato: 10, fogliame: 11, pelle: 12, corteccia: 13, liscio: 14, ghiaia: 15, muratura: 16, assi: 17, /** solo personaggi: metallo senza ruggine né graffi */ lucido: 19, luce: 31, /** da qui in su: strati a ritaglio della vegetazione (coordinate UV in aP) */ natura: 64, /** strati dipinti di case e arredi (coordinate UV in aP) */ edifici: 80 } as const;
interface Head { n: number; t: number; lo: number[]; s: number[]; p: number; r: number; c: number; q: number; i: number; j?: number; w?: number; y?: number; u?: number; l?: number; e?: number; o?: number; ol?: number[]; os?: number[] }
export interface Net { pos: Float32Array; nor: Int8Array; col: Uint8Array; q: Uint8Array; idx: Uint16Array; J?: Uint8Array; W?: Uint8Array; sway?: Uint8Array; /** coordinate e strato della pittura; metallo; posizione a riposo (per i materiali proiettati) */ U?: Uint16Array; layer?: number; metal?: Uint8Array; rest?: Float32Array }
export type Sex = 'M' | 'F';
/** Osso: nome, padre, scarto dal padre, matrice 3×4 dalla posa a T della rete allo spazio dell’osso. */
export type BoneDef = [string, string | null, [number, number, number], number[]];
export interface Motion { n: number; d: number; q: Int16Array; hip: Int16Array; /** velocità naturale e finestre d’appoggio [inizio, durata] dei cicli di passo */ v?: number; L?: [number, number]; R?: [number, number] }
export const tex = { colore: null as THREE.DataArrayTexture | null, normale: null as THREE.DataArrayTexture | null, maschera: null as THREE.DataArrayTexture | null, pgColore: null as THREE.DataArrayTexture | null, pgNormale: null as THREE.DataArrayTexture | null, ntColore: null as THREE.DataArrayTexture | null, ntRilievo: null as THREE.DataArrayTexture | null, edColore: null as THREE.DataArrayTexture | null, edRilievo: null as THREE.DataArrayTexture | null };
export const people = new Map<string, Net>(), scenery = new Map<string, Net>(); export let bones = {} as Record<Sex, BoneDef[]>; export let eyes = {} as Record<Sex, [number, number, number]>; export const motions = new Map<string, Motion>(); export let tracks: string[] = []; export let slots: string[] = []; /** punte delle candele dei modelli d'arredo */ export let flamesOf: Record<string, [number, number, number][]> = {};

const bytes = (u: string) => { const s = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
const gunzip = (url: string) => new Response(new Blob([bytes(url) as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
async function unpack(url: string, into: Map<string, Net>) {
  const b = await gunzip(url), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { m: Record<string, Head>; x: { ossa?: typeof bones; occhio?: typeof eyes; slot?: string[]; fiamme?: typeof flamesOf } }, o = 4 + n;
  for (const [k, m] of Object.entries(h.m)) { const P = new Uint16Array(b, o + m.p, m.n * 3), pos = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) pos[i] = m.lo[i % 3] + P[i] / 65535 * m.s[i % 3]; into.set(k, { pos, nor: new Int8Array(b, o + m.r, m.n * 3), col: new Uint8Array(b, o + m.c, m.n * 3), q: new Uint8Array(b, o + m.q, m.n), idx: new Uint16Array(b, o + m.i, m.t), J: m.j === undefined ? undefined : new Uint8Array(b, o + m.j, m.n * 4), W: m.w === undefined ? undefined : new Uint8Array(b, o + m.w, m.n * 4), sway: m.y === undefined ? undefined : new Uint8Array(b, o + m.y, m.n), U: m.u === undefined ? undefined : new Uint16Array(b, o + m.u, m.n * 2), layer: m.l, metal: m.e === undefined ? undefined : new Uint8Array(b, o + m.e, m.n), rest: m.o === undefined ? undefined : Float32Array.from(new Uint16Array(b, o + m.o, m.n * 3), (q, i) => m.ol![i % 3] + q / 65535 * m.os![i % 3]) }); }
  return h.x;
}
/** Animazioni: quaternioni locali a 16 bit e spostamento del bacino, a passo fisso. */
async function unroll(url: string) {
  const b = await gunzip(url), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { ossa: string[]; clip: Record<string, { n: number; d: number; o: number; v?: number; L?: [number, number]; R?: [number, number] }> }, w = h.ossa.length * 4; tracks = h.ossa;
  for (const [k, c] of Object.entries(h.clip)) { const a = new Int16Array(b, 4 + n + c.o, c.n * (w + 3)), q = new Int16Array(c.n * w), hip = new Int16Array(c.n * 3); for (let i = 0; i < c.n; i++) { q.set(a.subarray(i * (w + 3), i * (w + 3) + w), i * w); hip.set(a.subarray(i * (w + 3) + w, (i + 1) * (w + 3)), i * 3); } motions.set(k, { n: c.n, d: c.d, q, hip, v: c.v, L: c.L, R: c.R }); }
}
async function array(url: string, size: number, srgb: boolean, NL = 18) {
  const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = size; c.height = size * NL; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, size, size * NL); const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, size, size * NL).data.buffer), size, size, NL);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
}
export async function loadArt(size: number, aniso: number) {
  const [c, n, m, pc, pn, fc, fr, ec, er, x, , , z] = await Promise.all([array(coloreURL, size, false), array(normaleURL, size, false), array(mascheraURL, size, false), array(pgColoreURL, size * 2, false, 4), array(pgNormaleURL, size * 2, false, 4), array(ntColoreURL, size, false, 9), array(ntRilievoURL, size, false, 9), array(edColoreURL, size, true, 11), array(edRilievoURL, size, false, 11), unpack(personaggiURL, people), unpack(ambienteURL, scenery), unpack(naturaURL, scenery), unpack(edificiURL, scenery), unroll(animazioniURL)]);
  for (const t of [c, n, m, pc, pn, fc, fr, ec, er]) t.anisotropy = aniso; tex.edColore = ec; tex.edRilievo = er; tex.pgColore = pc; tex.ntColore = fc; tex.ntRilievo = fr; tex.pgNormale = pn; tex.colore = c; tex.normale = n; tex.maschera = m; bones = x.ossa!; eyes = x.occhio!; slots = x.slot!; flamesOf = z.fiamme ?? {};
}
