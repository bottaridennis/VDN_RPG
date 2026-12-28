import * as THREE from 'three';
import type { V3 } from './kit';

/** Movimento dei personaggi: azioni a pose chiave, passo con piedi piantati, cinematica inversa. Non conosce rete né materiali. */
export type Bone = 'hips' | 'torso' | 'head' | 'armL' | 'foreL' | 'handL' | 'armR' | 'foreR' | 'handR' | 'legL' | 'shinL' | 'footL' | 'legR' | 'shinR' | 'footR' | 'cape1' | 'cape2' | 'cape3';
export type Side = 'L' | 'R';
type PoseMap = Partial<Record<Bone, V3>>;
/** Andatura del tratto che porta alla chiave: morbida, che accelera (colpo), che frena (recupero). */
type Ease = 's' | 'a' | 'd';
interface Key { t: number; e?: Ease; p?: PoseMap; /** spostamento del corpo: destra, su, avanti */ b?: V3; /** passo del piede: [avanti, lato] */ L?: [number, number]; R?: [number, number] }
export interface Clip { d: number; /** istante del contatto, 0–1 */ hit: number; keys: Key[]; /** finestra della scia dell’arma */ trail?: [number, number]; /** seconda mano sull’impugnatura */ two?: boolean; /** asta: inclinazione in avanti alle chiavi */ tilt?: [number, number][] }

const v = (x: number, y = 0, z = 0): V3 => [x, y, z];
export const CLIPS: Record<string, Clip> = {
  // caricamento lungo, colpo breve, il peso va sulla gamba avanti, il recupero frena
  fendente: { d: 0.86, hit: 0.47, trail: [0.36, 0.62], keys: [
    { t: 0.28, p: { hips: v(-0.04, -0.4), torso: v(-0.14, -0.55, 0.1), head: v(0.05, 0.6), armR: v(-2.75, 0.15, -0.35), foreR: v(-1.15), handR: v(-0.35), armL: v(-0.8, 0, 0.3), foreL: v(-0.9) }, b: v(0, 0.01, -0.07) },
    { t: 0.36, p: { hips: v(-0.05, -0.46), torso: v(-0.18, -0.64, 0.12), armR: v(-2.95, 0.15, -0.4), foreR: v(-1.35), handR: v(-0.45) }, b: v(0, 0.015, -0.09), L: [0.34, 0.02] },
    { t: 0.48, e: 'a', p: { hips: v(0.08, 0.42), torso: v(0.42, 0.55, -0.14), head: v(-0.22, -0.5), armR: v(-0.95, -0.35, 0.1), foreR: v(-0.12), handR: v(0.45), armL: v(0.45, 0, 0.5), foreL: v(-0.7) }, b: v(0, -0.07, 0.3), L: [0.42, 0.02] },
    { t: 0.6, e: 'd', p: { hips: v(0.08, 0.5), torso: v(0.46, 0.72, -0.16), head: v(-0.2, -0.6), armR: v(-0.35, -0.5, 0.25), foreR: v(-0.2), handR: v(0.5), armL: v(0.55, 0, 0.5) }, b: v(0, -0.08, 0.31), L: [0.42, 0.02] },
    { t: 0.78, b: v(0, -0.03, 0.16), L: [0.2, 0] } ] },
  traverso: { d: 0.84, hit: 0.46, trail: [0.34, 0.62], keys: [
    { t: 0.3, p: { hips: v(0, -0.5), torso: v(0.04, -0.85), head: v(0, 0.95), armR: v(-1.35, 0, -1.0), foreR: v(-0.9), handR: v(0.7), armL: v(-1.2, 0, -0.2), foreL: v(-1.0) }, b: v(-0.04, -0.03, -0.05) },
    { t: 0.36, p: { torso: v(0.04, -0.95), armR: v(-1.35, 0, -1.1), foreR: v(-1.05), handR: v(0.7) }, b: v(-0.05, -0.04, -0.06), L: [0.3, 0.05] },
    { t: 0.48, e: 'a', p: { hips: v(0.05, 0.35), torso: v(0.16, 0.5, -0.05), head: v(-0.05, -0.45), armR: v(-1.4, 0, 0.15), foreR: v(-0.12), handR: v(1.25), armL: v(0.3, 0, 0.7), foreL: v(-0.6) }, b: v(0.03, -0.07, 0.24), L: [0.36, 0.05] },
    { t: 0.6, e: 'd', p: { hips: v(0.05, 0.5), torso: v(0.16, 0.85, -0.05), head: v(-0.05, -0.75), armR: v(-1.15, 0, 0.65), foreR: v(-0.35), handR: v(1.1), armL: v(0.5, 0, 0.7) }, b: v(0.04, -0.07, 0.25), L: [0.36, 0.05] },
    { t: 0.8, b: v(0, -0.03, 0.12), L: [0.16, 0] } ] },
  // spadone a due mani: giro dall’alto con tutto il corpo
  spadone: { d: 1.0, hit: 0.5, trail: [0.38, 0.66], two: true, keys: [
    { t: 0.3, p: { hips: v(-0.06, -0.35), torso: v(-0.2, -0.45, 0.06), head: v(0.1, 0.45), armR: v(-2.55, 0, 0.12), foreR: v(-1.1), handR: v(-0.55) }, b: v(0, 0.02, -0.1), R: [-0.12, 0.04] },
    { t: 0.4, p: { hips: v(-0.08, -0.4), torso: v(-0.27, -0.5, 0.07), armR: v(-2.75, 0, 0.12), foreR: v(-1.3), handR: v(-0.7) }, b: v(0, 0.025, -0.12), L: [0.4, 0.03], R: [-0.12, 0.04] },
    { t: 0.52, e: 'a', p: { hips: v(0.16, 0.25), torso: v(0.58, 0.32, -0.08), head: v(-0.38, -0.3), armR: v(-1.05, -0.05, 0.3), foreR: v(-0.15), handR: v(0.55) }, b: v(0, -0.13, 0.34), L: [0.5, 0.03], R: [-0.08, 0.04] },
    { t: 0.66, e: 'd', p: { hips: v(0.16, 0.3), torso: v(0.64, 0.42, -0.1), head: v(-0.4, -0.35), armR: v(-0.62, -0.05, 0.34), foreR: v(-0.2), handR: v(0.6) }, b: v(0, -0.14, 0.35), L: [0.5, 0.03], R: [-0.08, 0.04] },
    { t: 0.84, b: v(0, -0.05, 0.16), L: [0.2, 0] } ] },
  spadone2: { d: 1.0, hit: 0.5, trail: [0.38, 0.68], two: true, keys: [
    { t: 0.32, p: { hips: v(0, -0.55), torso: v(0.08, -0.8, 0.05), head: v(0, 0.95), armR: v(-1.0, 0, -0.35), foreR: v(-1.25), handR: v(0.35) }, b: v(-0.04, -0.05, -0.08) },
    { t: 0.4, p: { hips: v(0, -0.6), torso: v(0.08, -0.92, 0.05), armR: v(-1.0, 0, -0.4), foreR: v(-1.35), handR: v(0.3) }, b: v(-0.05, -0.06, -0.1), L: [0.34, 0.06] },
    { t: 0.52, e: 'a', p: { hips: v(0.06, 0.35), torso: v(0.26, 0.4, -0.06), head: v(-0.12, -0.4), armR: v(-1.35, 0, 0.2), foreR: v(-0.15), handR: v(1.15) }, b: v(0.03, -0.1, 0.28), L: [0.42, 0.06] },
    { t: 0.68, e: 'd', p: { hips: v(0.06, 0.6), torso: v(0.26, 0.9, -0.06), head: v(-0.1, -0.8), armR: v(-1.2, 0, 0.55), foreR: v(-0.4), handR: v(1.0) }, b: v(0.05, -0.1, 0.29), L: [0.42, 0.06] },
    { t: 0.85, b: v(0, -0.04, 0.12), L: [0.16, 0] } ] },
  affondo: { d: 0.74, hit: 0.44, trail: [0.32, 0.5], keys: [
    { t: 0.28, p: { hips: v(0, -0.45), torso: v(0.06, -0.55), head: v(-0.04, 0.95), armR: v(0.5, 0, -0.25), foreR: v(-1.9), handR: v(1.1), armL: v(-1.15, 0, 0.1), foreL: v(-0.6) }, b: v(0, -0.05, -0.1) },
    { t: 0.45, e: 'a', p: { hips: v(0.08, 0.4), torso: v(0.34, 0.6), head: v(-0.24, -0.9), armR: v(-1.62, 0, 0.12), foreR: v(-0.05), handR: v(1.45), armL: v(0.55, 0, 0.55), foreL: v(-0.5) }, b: v(0, -0.13, 0.4), R: [0.55, 0] },
    { t: 0.58, e: 'd', p: { hips: v(0.08, 0.4), torso: v(0.36, 0.62), head: v(-0.24, -0.9), armR: v(-1.55, 0, 0.12), foreR: v(-0.08), handR: v(1.4), armL: v(0.5, 0, 0.5) }, b: v(0, -0.13, 0.4), R: [0.55, 0] },
    { t: 0.8, b: v(0, -0.04, 0.14), R: [0.2, 0] } ] },
  // asta impugnata a due mani: rotazione dal fianco
  asta: { d: 0.86, hit: 0.46, two: true, tilt: [[0, 0.05], [0.3, -0.45], [0.36, -0.5], [0.48, 1.35], [0.62, 1.45], [1, 0.05]], trail: [0.36, 0.6], keys: [
    { t: 0.32, p: { hips: v(0, -0.4), torso: v(-0.1, -0.5), head: v(0, 0.6), armR: v(-1.5, 0, -0.45), foreR: v(-1.35) }, b: v(0, 0, -0.08) },
    { t: 0.48, e: 'a', p: { hips: v(0.06, 0.4), torso: v(0.4, 0.45), head: v(-0.2, -0.45), armR: v(-1.2, 0, 0.05), foreR: v(-0.35) }, b: v(0, -0.08, 0.3), L: [0.4, 0.02] },
    { t: 0.62, e: 'd', p: { hips: v(0.06, 0.45), torso: v(0.42, 0.5), head: v(-0.2, -0.5), armR: v(-1.05, 0, 0.1), foreR: v(-0.35) }, b: v(0, -0.08, 0.3), L: [0.4, 0.02] },
    { t: 0.82, b: v(0, -0.02, 0.1), L: [0.16, 0] } ] },
  picca: { d: 0.8, hit: 0.45, two: true, tilt: [[0, 0.05], [0.26, 1.4], [0.7, 1.45], [1, 0.05]], trail: [0.34, 0.5], keys: [
    { t: 0.3, p: { hips: v(0, -0.5), torso: v(0.08, -0.6), head: v(0, 0.9), armR: v(0.35, 0, -0.25), foreR: v(-1.5) }, b: v(0, -0.06, -0.12) },
    { t: 0.46, e: 'a', p: { hips: v(0.08, 0.35), torso: v(0.32, 0.4), head: v(-0.2, -0.6), armR: v(-1.05, 0, 0), foreR: v(-0.4) }, b: v(0, -0.12, 0.38), L: [0.5, 0] },
    { t: 0.6, e: 'd', p: { hips: v(0.08, 0.35), torso: v(0.33, 0.42), head: v(-0.2, -0.6), armR: v(-1.0, 0, 0), foreR: v(-0.45) }, b: v(0, -0.12, 0.38), L: [0.5, 0] },
    { t: 0.82, b: v(0, -0.03, 0.12), L: [0.18, 0] } ] },
  arco: { d: 1.05, hit: 0.62, keys: [
    { t: 0.22, p: { hips: v(0, -0.6), torso: v(0.05, -0.55), head: v(0, 1.0), armR: v(-1.3, 0, -0.35), foreR: v(-0.3), armL: v(-1.35, 0, -0.3), foreL: v(-0.9) } },
    { t: 0.56, p: { hips: v(0, -0.7), torso: v(-0.04, -0.7), head: v(0, 1.25), armR: v(-1.5, 0, -0.75), foreR: v(-0.06), armL: v(-1.45, 0, 0.7), foreL: v(-2.05) }, b: v(0, 0, -0.05) },
    { t: 0.64, e: 'a', p: { hips: v(0, -0.7), torso: v(-0.06, -0.74), head: v(0, 1.25), armR: v(-1.45, 0, -0.75), foreR: v(-0.1), armL: v(-1.2, 0, 1.25), foreL: v(-1.5) }, b: v(0, 0, -0.07) },
    { t: 0.8, p: { hips: v(0, -0.6), torso: v(0, -0.6), head: v(0, 1.0), armR: v(-1.3, 0, -0.6), foreR: v(-0.2) } } ] },
  // incantesimo: raccoglie, alza, spinge con entrambe le mani, assorbe il rinculo
  lancio: { d: 1.12, hit: 0.56, keys: [
    { t: 0.24, p: { hips: v(0.05, 0.1), torso: v(0.26, 0.12), head: v(0.2), armL: v(-0.75, 0, -0.25), foreL: v(-1.75, 0, -0.35), handL: v(0.3), armR: v(-0.75, 0, 0.25), foreR: v(-1.75, 0, 0.35), handR: v(0.3) }, b: v(0, -0.09, -0.02) },
    { t: 0.46, p: { hips: v(-0.06, -0.2), torso: v(-0.22, -0.28), head: v(-0.12, 0.25), armL: v(-1.5, 0, 0.85), foreL: v(-1.0), handL: v(-0.5), armR: v(-1.9, 0, -0.75), foreR: v(-0.9), handR: v(-0.4) }, b: v(0, 0.03, -0.1) },
    { t: 0.57, e: 'a', p: { hips: v(0.08, 0.2), torso: v(0.3, 0.22), head: v(-0.18, -0.2), armL: v(-1.5, 0, -0.05), foreL: v(-0.1), handL: v(-1.2), armR: v(-1.5, 0, 0.05), foreR: v(-0.12), handR: v(-1.0) }, b: v(0, -0.06, 0.22), L: [0.3, 0.02] },
    { t: 0.74, e: 'd', p: { hips: v(0.02, 0.1), torso: v(0.12, 0.12), head: v(-0.08, -0.1), armL: v(-1.3, 0, 0.12), foreL: v(-0.35), handL: v(-0.9), armR: v(-1.3, 0, -0.12), foreR: v(-0.35), handR: v(-0.7) }, b: v(0, -0.03, 0.12), L: [0.3, 0.02] },
    { t: 0.88, b: v(0, 0, 0.03), L: [0.08, 0] } ] },
  // col bastone: lo alza, traccia, lo pianta a terra mentre l’altra mano indica
  lancio_asta: { d: 1.2, hit: 0.56, tilt: [[0, 0.05], [0.3, -0.25], [0.46, -0.35], [0.57, 0.3], [0.8, 0.2], [1, 0.05]], keys: [
    { t: 0.24, p: { hips: v(0.03, 0.15), torso: v(0.18, 0.2), head: v(0.15), armR: v(-0.9, 0, -0.1), foreR: v(-1.4), armL: v(-0.5, 0, -0.3), foreL: v(-1.7, 0, -0.4), handL: v(0.3) }, b: v(0, -0.07, 0) },
    { t: 0.46, p: { hips: v(-0.05, -0.25), torso: v(-0.24, -0.35), head: v(-0.2, 0.3), armR: v(-2.45, 0, -0.35), foreR: v(-0.6), armL: v(-0.9, 0, 0.9), foreL: v(-1.1), handL: v(-0.5) }, b: v(0, 0.035, -0.08) },
    { t: 0.57, e: 'a', p: { hips: v(0.06, 0.25), torso: v(0.26, 0.35), head: v(-0.16, -0.3), armR: v(-1.15, 0, -0.3), foreR: v(-0.6), armL: v(-1.62, 0, 0.1), foreL: v(-0.06), handL: v(-0.9) }, b: v(0, -0.06, 0.18), L: [0.28, 0.02] },
    { t: 0.78, e: 'd', p: { hips: v(0.03, 0.2), torso: v(0.14, 0.28), head: v(-0.1, -0.22), armR: v(-1.0, 0, -0.28), foreR: v(-0.7), armL: v(-1.5, 0, 0.15), foreL: v(-0.2), handL: v(-0.7) }, b: v(0, -0.03, 0.12), L: [0.28, 0.02] },
    { t: 0.9, b: v(0, 0, 0.03), L: [0.08, 0] } ] },
  para: { d: 0.55, hit: 0.3, keys: [
    { t: 0.22, e: 'a', p: { hips: v(-0.03, 0.3), torso: v(-0.1, 0.42, 0.04), head: v(0.05, -0.35), armR: v(-1.75, 0, 0.55), foreR: v(-1.2), handR: v(-0.1, 0, 0.7), armL: v(-1.25, 0, -0.1), foreL: v(-1.45) }, b: v(0, -0.06, -0.06), R: [-0.2, 0.04] },
    { t: 0.4, p: { hips: v(-0.06, 0.36), torso: v(-0.2, 0.5, 0.05), head: v(0.08, -0.4), armR: v(-1.55, 0, 0.6), foreR: v(-1.45), handR: v(-0.2, 0, 0.7), armL: v(-1.15, 0, -0.1), foreL: v(-1.6) }, b: v(0, -0.09, -0.15), R: [-0.24, 0.04] },
    { t: 0.75, b: v(0, -0.02, -0.05), R: [-0.06, 0] } ] },
  schiva: { d: 0.6, hit: 0.3, keys: [
    { t: 0.3, e: 'd', p: { hips: v(-0.05, -0.3, -0.12), torso: v(-0.2, -0.45, -0.32), head: v(0.12, 0.5, 0.2), armL: v(-0.6, 0, 0.6), foreL: v(-1.1), armR: v(-0.3, 0, -0.75), foreR: v(-0.9) }, b: v(-0.2, -0.1, -0.12), R: [-0.08, 0.2] },
    { t: 0.55, p: { torso: v(-0.1, -0.35, -0.2), head: v(0.08, 0.35, 0.1) }, b: v(-0.18, -0.08, -0.1), R: [-0.06, 0.18] }, { t: 0.85, b: v(-0.04, -0.01, -0.02) } ] },
  colpito: { d: 0.56, hit: 0.2, keys: [
    { t: 0.14, e: 'a', p: { hips: v(-0.1, 0.1), torso: v(-0.34, 0.42, 0.1), head: v(-0.4, 0.35, 0.1), armL: v(-0.55, 0, 0.75), foreL: v(-0.9), armR: v(-0.35, 0, -0.7), foreR: v(-0.8) }, b: v(0, -0.04, -0.12) },
    { t: 0.4, e: 'd', p: { hips: v(0.05, 0.05), torso: v(0.24, 0.22, 0.04), head: v(0.22, 0.1), armL: v(-0.6, 0, 0.35), foreL: v(-1.2), armR: v(-0.4, 0, -0.35), foreR: v(-1.0) }, b: v(0, -0.09, -0.16), R: [-0.22, 0.02] },
    { t: 0.75, b: v(0, -0.02, -0.05), R: [-0.05, 0] } ] },
  interagisci: { d: 1.05, hit: 0.45, keys: [
    { t: 0.36, p: { hips: v(0.12, -0.1), torso: v(0.46, -0.2), head: v(0.2, 0.15), armR: v(-1.35, 0, 0.05), foreR: v(-0.35), handR: v(-0.3), armL: v(0.1, 0, 0.2), foreL: v(-0.5) }, b: v(0, -0.12, 0.08), L: [0.18, 0] },
    { t: 0.62, p: { hips: v(0.12, -0.05), torso: v(0.44, -0.1), head: v(0.24, 0.05), armR: v(-1.25, 0, 0.1), foreR: v(-0.6), handR: v(0.3) }, b: v(0, -0.12, 0.07), L: [0.18, 0] }, { t: 0.85, b: v(0, -0.02, 0.02) } ] },
  alzati: { d: 0.95, hit: 0.5, keys: [{ t: 0.01, p: { torso: v(0.5), head: v(0.3), armL: v(-0.8, 0, 0.2), foreL: v(-0.4), armR: v(-0.7, 0, -0.2), foreR: v(-0.4) }, b: v(0, -0.32, 0) }, { t: 0.45, p: { torso: v(0.42), head: v(0.05), armL: v(-0.7, 0, 0.15), foreL: v(-0.7), armR: v(-0.5, 0, -0.2), foreR: v(-0.5) }, b: v(0, -0.2, 0.02) }] },
  cadi: { d: 0.95, hit: 0.5, keys: [{ t: 0.2, p: { torso: v(-0.3, 0.4), head: v(-0.45, 0.2), armL: v(-0.9, 0, 0.8), armR: v(-0.8, 0, -0.9), foreL: v(-0.6), foreR: v(-0.6) }, b: v(0, -0.1, 0) }] },
  sguaina: { d: 0.8, hit: 0.42, keys: [
    { t: 0.36, p: { hips: v(0, -0.15), torso: v(0.08, 0.3), head: v(0.12, -0.25), armR: v(-0.35, 0, -0.15), foreR: v(-1.25), armL: v(0.05, 0, 0.12), foreL: v(-0.5) } },
    { t: 0.62, p: { hips: v(0, 0.1), torso: v(-0.05, -0.25), head: v(-0.05, 0.2), armR: v(-1.9, 0, -0.6), foreR: v(-0.35), armL: v(-0.4, 0, 0.3), foreL: v(-0.8) } } ] },
  sguaina_schiena: { d: 0.95, hit: 0.42, keys: [
    { t: 0.36, p: { hips: v(0, -0.1), torso: v(0.06, -0.3, 0.06), head: v(0.05, 0.25), armR: v(-2.7, 0, 0.25), foreR: v(-2.0), armL: v(-0.3, 0, 0.2), foreL: v(-0.6) } },
    { t: 0.66, p: { hips: v(0, 0.1), torso: v(0.12, 0.2), head: v(-0.05, -0.1), armR: v(-1.9, 0, 0.1), foreR: v(-0.35), armL: v(-0.9, 0, 0), foreL: v(-1.0) } } ] },
};
// gambe corte: gli affondi restano in proporzione alla figura
for (const c of Object.values(CLIPS)) if (c.trail) for (const k of c.keys) { if (k.b) k.b = [k.b[0], k.b[1] * (k.b[1] < 0 ? 0.42 : 1), k.b[2] * 0.62]; for (const s of ['L', 'R'] as const) if (k[s]) k[s] = [k[s]![0] * 0.6, k[s]![1]]; if (k.t > 0.45 && k.p) for (const b of ['hips', 'torso', 'head'] as const) if (k.p[b]) k.p[b]![1] *= 0.72; }
/** Gesti del discorso e del riposo: si sommano alla posa, non interrompono nulla. */
export const GESTURES: Record<string, Clip> = {
  palmo: { d: 1.5, hit: 0.5, keys: [{ t: 0.25, p: { torso: v(0.05, -0.1), armR: v(-0.55, 0, -0.25), foreR: v(-1.15, 0.5), handR: v(0, 1.0, 0) } }, { t: 0.5, p: { torso: v(0.07, 0.06), armR: v(-0.7, 0, -0.3), foreR: v(-0.9, 0.5), handR: v(-0.25, 1.1, 0), head: v(0.08, 0.05) } }, { t: 0.7, p: { armR: v(-0.6, 0, -0.26), foreR: v(-1.05, 0.5), handR: v(0, 1.0, 0) } }] },
  indica: { d: 1.3, hit: 0.5, keys: [{ t: 0.25, p: { torso: v(0.02, -0.12), armR: v(-0.7, 0, -0.2), foreR: v(-1.5) } }, { t: 0.42, e: 'a', p: { torso: v(0.08, 0.14), armR: v(-1.15, 0, -0.05), foreR: v(-0.55), handR: v(0.1), head: v(0.06) } }, { t: 0.66, p: { armR: v(-1.1, 0, -0.05), foreR: v(-0.62) } }] },
  petto: { d: 1.8, hit: 0.5, keys: [{ t: 0.24, p: { armR: v(-0.5, 0, 0.1), foreR: v(-2.0, 0, 0.55), handR: v(0.2), torso: v(0.03), head: v(0.12) } }, { t: 0.72, p: { armR: v(-0.48, 0, 0.1), foreR: v(-1.95, 0, 0.55), handR: v(0.2), torso: v(0.05), head: v(0.16, 0.08) } }] },
  spalle: { d: 1.2, hit: 0.5, keys: [{ t: 0.35, p: { armL: v(-0.25, 0, 0.3), foreL: v(-1.0, -0.5), handL: v(0, -0.9), armR: v(-0.25, 0, -0.3), foreR: v(-1.0, 0.5), handR: v(0, 0.9), head: v(-0.04, 0, 0.16), torso: v(-0.05) }, b: v(0, 0.012, 0) }, { t: 0.62, p: { armL: v(-0.25, 0, 0.3), foreL: v(-0.95, -0.5), armR: v(-0.25, 0, -0.3), foreR: v(-0.95, 0.5), head: v(0, 0, 0.12) } }] },
  due_mani: { d: 1.7, hit: 0.5, keys: [{ t: 0.22, p: { armL: v(-0.55, 0, 0.05), foreL: v(-1.25), armR: v(-0.55, 0, -0.05), foreR: v(-1.25) } }, { t: 0.45, p: { armL: v(-0.7, 0, 0.35), foreL: v(-0.95), handL: v(0, -0.7), armR: v(-0.7, 0, -0.35), foreR: v(-0.95), handR: v(0, 0.7), torso: v(0.08), head: v(0.05) } }, { t: 0.7, p: { armL: v(-0.6, 0, 0.12), foreL: v(-1.2), armR: v(-0.6, 0, -0.12), foreR: v(-1.2) } }] },
  annuisce: { d: 0.9, hit: 0.5, keys: [{ t: 0.25, p: { head: v(0.22) } }, { t: 0.45, p: { head: v(-0.03) } }, { t: 0.65, p: { head: v(0.16) } }] },
  nega: { d: 1.0, hit: 0.5, keys: [{ t: 0.22, p: { head: v(0.05, 0.26) } }, { t: 0.45, p: { head: v(0.05, -0.26) } }, { t: 0.68, p: { head: v(0.04, 0.16) } }] },
  // riposo
  spalla: { d: 1.7, hit: 0.5, keys: [{ t: 0.3, p: { armR: v(-0.15, 0, -0.25), torso: v(-0.04, -0.12, 0.05), head: v(0, 0.1, 0.12) }, b: v(0, 0.008, 0) }, { t: 0.6, p: { armR: v(0.2, 0, -0.2), torso: v(-0.08, 0.1, -0.04), head: v(-0.05, -0.05, -0.08) } }] },
  bracciale: { d: 2.4, hit: 0.5, keys: [{ t: 0.22, p: { armL: v(-0.55, 0, -0.05), foreL: v(-1.3, 0, -0.5), armR: v(-0.6, 0, 0.1), foreR: v(-1.45, 0, 0.6), head: v(0.32, 0.12), torso: v(0.05) } }, { t: 0.5, p: { armL: v(-0.55, 0, -0.05), foreL: v(-1.35, 0.3, -0.5), armR: v(-0.6, 0, 0.12), foreR: v(-1.35, 0, 0.6), head: v(0.34, 0.1) } }, { t: 0.76, p: { armL: v(-0.55, 0, -0.05), foreL: v(-1.3, 0, -0.5), armR: v(-0.6, 0, 0.1), foreR: v(-1.45, 0, 0.6), head: v(0.3, 0.12) } }] },
  occhiali: { d: 1.6, hit: 0.5, keys: [{ t: 0.35, p: { armL: v(-1.0, 0, 0.12), foreL: v(-2.25, 0, -0.35), handL: v(0.1), head: v(0.14) } }, { t: 0.6, p: { armL: v(-1.05, 0, 0.12), foreL: v(-2.3, 0, -0.35), handL: v(-0.1), head: v(0.02) } }] },
  orizzonte: { d: 3.2, hit: 0.5, keys: [{ t: 0.2, p: { head: v(-0.05, 0.55), torso: v(0, 0.16) } }, { t: 0.45, p: { head: v(-0.05, 0.6), torso: v(0, 0.18) } }, { t: 0.65, p: { head: v(-0.04, -0.4), torso: v(0, -0.1) } }, { t: 0.85, p: { head: v(-0.02, -0.35), torso: v(0, -0.08) } }] },
};

const ease = (e: Ease | undefined, k: number) => (e === 'a' ? k * k * (1.6 - 0.6 * k) : e === 'd' ? 1 - (1 - k) * (1 - k) : k * k * (3 - 2 * k));
/** Valore di una traccia a `t`; prima della prima chiave e dopo l’ultima si fonde con la posa di fondo. */
function track(keys: Key[], t: number, get: (k: Key) => number[] | undefined, base: number[], out: number[]) {
  let a: Key | undefined, b: Key | undefined; for (const k of keys) if (get(k)) { if (k.t <= t) a = k; else { b = k; break; } }
  if (!a && !b) return false; const A = a ? get(a)! : base, B = b ? get(b)! : base, ta = a?.t ?? 0, tb = b?.t ?? 1, q = ease(b ? b.e : 's', Math.min(1, Math.max(0, (t - ta) / Math.max(1e-4, tb - ta)))); for (let i = 0; i < A.length; i++) out[i] = A[i] + (B[i] - A[i]) * q; return true;
}
const NAMES: Bone[] = ['hips', 'torso', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR'];
const ZERO: V3 = [0, 0, 0], getters = Object.fromEntries(NAMES.map(n => [n, (k: Key) => k.p?.[n]])) as Record<Bone, (k: Key) => V3 | undefined>, gb = (k: Key) => k.b, gs = { L: (k: Key) => k.L, R: (k: Key) => k.R };
/** Scrive la posa dell’azione sopra quella di fondo. `w` attenua i gesti. */
export function pose(c: Clip, t: number, P: PoseMap, body: V3, step: Record<Side, [number, number]>, w = 1, free: ReadonlySet<Bone> | null = null) {
  for (const n of NAMES) { if (free?.has(n)) continue; const base = P[n] ??= [0, 0, 0], o: number[] = [0, 0, 0]; if (track(c.keys, t, getters[n], base, o)) for (let i = 0; i < 3; i++) base[i] += (o[i] - base[i]) * w; }
  const o: number[] = [0, 0, 0]; if (track(c.keys, t, gb, ZERO, o)) for (let i = 0; i < 3; i++) body[i] += o[i] * w; for (const s of ['L', 'R'] as const) { const q: number[] = [0, 0]; if (track(c.keys, t, gs[s], [0, 0], q)) { step[s][0] += q[0]; step[s][1] += q[1]; } }
}
export const curve = (k: [number, number][], t: number) => { for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const a = k[i - 1], b = k[i], q = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * q * q * (3 - 2 * q); } return k.at(-1)![1]; };

/** Arto a due ossa: porta l’estremità su `target` (spazio del padre). `front` è la direzione +Z dell’arto disteso; segno +1 ginocchio, −1 gomito. */
const D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), EX = new THREE.Vector3(1, 0, 0);
export function limb(origin: THREE.Vector3, target: THREE.Vector3, front: THREE.Vector3, a: number, b: number, sign: 1 | -1, out: THREE.Quaternion): number {
  D.subVectors(target, origin); const L = Math.max(Math.abs(a - b) + 0.02, Math.min((a + b) * 0.9985, D.length())); D.normalize();
  const th = sign * (Math.PI - Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - L * L) / (2 * a * b))))); X.crossVectors(front, D); if (X.lengthSq() < 1e-6) X.copy(EX); X.normalize(); Z.crossVectors(X, D); M1.makeBasis(X, D, Z);
  Y.set(0, -a - b * Math.cos(th), -b * Math.sin(th)).normalize(); Z.crossVectors(EX, Y); M2.makeBasis(EX, Y, Z).transpose(); out.setFromRotationMatrix(M1.multiply(M2)); return th;
}

interface Foot { p: THREE.Vector3; yaw: number; /** avanzamento del passo, −1 se piantato */ s: number; d: number; from: THREE.Vector3; fy: number; pitch: number; h: number }
const foot = (): Foot => ({ p: new THREE.Vector3(), yaw: 0, s: -1, d: 0.3, from: new THREE.Vector3(), fy: 0, pitch: 0, h: 0 });
const ang = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Passo: il piede d’appoggio resta fermo nel mondo, l’altro vola verso il punto in cui servirà. Da fermi i piedi si spostano solo quando il corpo lo chiede. */
export class Gait {
  L = foot(); R = foot(); phase = 0; w = 0; v = new THREE.Vector3(); speed = 0; run = 0; acc = 0; ready = false; private last = new THREE.Vector3(); /** quota del corpo e pendenza sotto i piedi */ bob = 0; drop = 0; /** piede atterrato in questo fotogramma */ landed?: Side; /** scarto avanti/indietro dei piedi, per le braccia */ swing = 0;
  static ground: (x: number, z: number) => number = () => 0;
  snap(at: THREE.Vector3, yaw: number, rest: Record<Side, [number, number, number]>) { for (const s of ['L', 'R'] as const) { const f = this[s]; this.home(f.p, at, yaw, rest[s]); f.yaw = yaw + rest[s][2]; f.s = -1; f.pitch = f.h = 0; } this.last.copy(at); this.v.set(0, 0, 0); this.speed = 0; this.w = 0; this.ready = true; }
  private home(o: THREE.Vector3, at: THREE.Vector3, yaw: number, r: [number, number, number]) { const c = Math.cos(yaw), s = Math.sin(yaw); o.set(at.x + r[1] * c + r[0] * s, 0, at.z - r[1] * s + r[0] * c); o.y = Gait.ground(o.x, o.z); return o; }
  /** `rest`: per piede [avanti, lato, apertura]. `k`: statura. `short`: passo raccolto (vesti lunghe). */
  update(dt: number, at: THREE.Vector3, yaw: number, rest: Record<Side, [number, number, number]>, k: number, short: number, quick: boolean) {
    this.landed = undefined; if (!this.ready || this.last.distanceToSquared(at) > 1.7) { this.snap(at, yaw, rest); return; }
    const inv = 1 / Math.max(dt, 1e-3), dx = (at.x - this.last.x) * inv, dz = (at.z - this.last.z) * inv; this.last.copy(at); const q = Math.min(1, dt * 16), old = this.speed; this.v.x += (dx - this.v.x) * q; this.v.z += (dz - this.v.z) * q; const raw = Math.hypot(dx, dz); if (raw < 0.02) this.v.multiplyScalar(Math.max(0, 1 - dt * 14)); this.speed = this.v.length(); const sp = this.speed; this.acc += ((this.speed - old) * inv - this.acc) * Math.min(1, dt * 8);
    const go = sp > 0.35 && raw > 0.02; this.w += ((go ? 1 : 0) - this.w) * Math.min(1, dt * 10); const run = this.run += (sm(1.9, 3.1, sp) - this.run) * Math.min(1, dt * 8);
    const len = (0.56 + 0.33 * sp) * k * short, duty = 0.6 - 0.27 * run, rate = sp / len;
    if (go) {
      if (this.L.s < 0 && this.R.s < 0 && this.w < 0.25) this.phase = duty; this.phase = (this.phase + dt * rate) % 1; const ux = this.v.x / sp, uz = this.v.z / sp, side = Math.cos(yaw), sz = -Math.sin(yaw);
      for (const s of ['L', 'R'] as const) {
        const f = this[s], p = (this.phase + (s === 'L' ? 0 : 0.5)) % 1; if (p < duty) { if (f.s >= 0) { f.s = -1; f.h = 0; f.p.y = Gait.ground(f.p.x, f.p.z); this.landed = s; } const e = p / duty; f.pitch = e < 0.16 ? -0.24 * (1 - e / 0.16) * (1 - run * 0.6) : sm(0.5, 1, e) * (0.72 + run * 0.2); }
        else {
          const e = (p - duty) / (1 - duty); if (f.s < 0) { f.from.copy(f.p); f.fy = f.yaw; } f.s = e; const left = (1 - p) / rate, reach = duty * len * 0.5 + 0.015, lat = (s === 'L' ? 1 : -1) * (0.075 - run * 0.03) * k, tx = at.x + this.v.x * left + ux * reach + side * lat, tz = at.z + this.v.z * left + uz * reach + sz * lat, m = e * e * (3 - 2 * e);
          f.p.x = f.from.x + (tx - f.from.x) * m; f.p.z = f.from.z + (tz - f.from.z) * m; const ty = Gait.ground(f.p.x, f.p.z); f.p.y = ty; f.h = Math.sin(Math.PI * Math.pow(e, 0.8)) * (0.075 + run * 0.17) * k; f.yaw = f.fy + ang(yaw + (s === 'L' ? 0.06 : -0.06) - f.fy) * m; f.pitch = (0.72 + run * 0.35) * (1 - sm(0, 0.55, e)) - 0.24 * sm(0.55, 1, e) * (1 - run * 0.6);
        }
      }
    } else {
      for (const s of ['L', 'R'] as const) {
        const f = this[s], o = this[s === 'L' ? 'R' : 'L'], t = this.home(TMP, at, yaw, rest[s]), err = Math.hypot(t.x - f.p.x, t.z - f.p.z), ey = Math.abs(ang(yaw + rest[s][2] - f.yaw));
        if (f.s < 0) { f.pitch += (0 - f.pitch) * Math.min(1, dt * 14); if ((err > (quick ? 0.07 : 0.13) || ey > 0.6) && (o.s < 0 || o.s > 0.55 || err > 0.45)) { f.s = 0; f.d = quick ? 0.15 : 0.3; f.from.copy(f.p); f.fy = f.yaw; } }
        if (f.s >= 0) { f.s = Math.min(1, f.s + dt / f.d); const m = f.s * f.s * (3 - 2 * f.s); f.p.x = f.from.x + (t.x - f.from.x) * m; f.p.z = f.from.z + (t.z - f.from.z) * m; f.p.y = Gait.ground(f.p.x, f.p.z); const a = Math.sin(Math.PI * f.s); f.h = a * Math.min(0.09, 0.03 + err * 0.12 + f.from.distanceTo(t) * 0.1); f.pitch = 0.3 * a * (1 - f.s); f.yaw = f.fy + ang(yaw + rest[s][2] - f.fy) * m; if (f.s >= 1) { f.s = -1; f.h = 0; this.landed = s; } }
      }
    }
    const c = Math.cos(yaw), s = Math.sin(yaw), fw = (f: Foot) => (f.p.x - at.x) * s + (f.p.z - at.z) * c; this.swing += ((fw(this.L) - fw(this.R)) - this.swing) * Math.min(1, dt * 22);
    const walk = -0.046 - 0.018 * Math.cos(12.566 * (this.phase - 0.05)), runs = -0.05 - 0.03 * Math.cos(12.566 * (this.phase - 0.165)); this.bob = this.w * (walk + (runs - walk) * run) * k; const low = Math.min(this.L.p.y, this.R.p.y) - at.y; this.drop += (Math.max(-0.22, Math.min(0, low * 0.85)) - this.drop) * Math.min(1, dt * 10);
  }
}
const TMP = new THREE.Vector3();
