import * as THREE from 'three';
import { Kit, net, type V3 } from './kit';
import { LAYER, bones as BONES, eyes, motions, people, slots as SLOTS, tracks, type Sex } from './arte';
import { Stance, even, sole, step as solePos } from './clips';
import { U, surface } from './surface';
import { CLIPS, GESTURES, Gait, curve, limb, pose as clipPose, type Bone, type Clip, type Side } from './motion';

export type Anim = 'attacco' | 'lancio' | 'colpito' | 'interagisci' | 'apri' | 'raccogli' | 'cadi' | 'alzati' | 'para' | 'schiva' | 'sguaina';
export type Pose = 'libero' | 'guardia' | 'ginocchio' | 'seduto' | 'terra' | 'svanito';

/** Tratti che deformano la testa comune: larghezza, mascella, lunghezza, naso, arcata, zigomi, orecchie, mento. */
export interface Face { w: number; jaw: number; len: number; nose: number; brow: number; cheek: number; ear: number; chin: number }
interface Look {
  skin: string; hair: string; hairStyle: 'corti' | 'lunghi' | 'spettinati' | 'raccolti' | 'nessuno' | 'elmo' | 'cappello'; beard?: string; eyes: string; brow?: string;
  torso: string; trim: string; arms: string; hands: string; legs: string; boots: string; belt: string;
  armor?: boolean; worn?: boolean; robe?: string; tabard?: string; cape?: string; capeTrim?: string; hood?: string; pack?: boolean; glasses?: boolean; lens?: boolean; shawl?: string;
  weapon?: 'spada' | 'spadone' | 'bastone' | 'pugnale' | 'mazza' | 'bastone_pastore' | 'libro' | 'arco' | 'lancia'; height?: number; bulk?: number; /** corpo femminile; tratti del volto oltre a quelli ricavati dal nome */ fem?: boolean; face?: Partial<Face>; ghost?: boolean; tatters?: boolean; ribbon?: boolean; /** fascia al braccio, croce sul petto, occhio coperto, maschera senza volto */ band?: string; cross?: string; patch?: boolean; blind?: boolean;
}
export const LOOKS: Record<string, Look> = {
  aldren: { skin: '#b98a66', hair: '#33261d', hairStyle: 'corti', beard: '#3a2a20', eyes: '#3a4a50', torso: '#6b6660', trim: '#4a3a2c', arms: '#5a5650', hands: '#a87a58', legs: '#3a332d', boots: '#3b2a1e', belt: '#5a3c24', armor: true, worn: true, cape: '#2e241f', hood: '#33281f', weapon: 'spadone', bulk: 1.08, height: 1.03 },
  myros: { skin: '#d2a283', hair: '#221a16', hairStyle: 'corti', eyes: '#3c5068', torso: '#b9c2cc', trim: '#8b97a6', arms: '#aab5c1', hands: '#4b3a2e', legs: '#a3aebb', boots: '#98a4b2', belt: '#6d4526', armor: true, tabard: '#26365e', weapon: 'spada', bulk: 1.06, height: 1.04 },
  vala: { skin: '#d9ad92', hair: '#2a1c18', hairStyle: 'lunghi', eyes: '#4a3a2c', torso: '#1c3560', trim: '#9a6e40', arms: '#1e3864', hands: '#d9ad92', legs: '#1b2f60', boots: '#4a3020', belt: '#7a4c28', robe: '#1b325a', cape: '#182a4e', capeTrim: '#9a6e40', hood: '#1a2e54', weapon: 'bastone', bulk: 0.88, height: 0.97, lens: true },
  jhoren: { skin: '#dcb08c', hair: '#8c6a42', hairStyle: 'spettinati', eyes: '#5a4326', torso: '#7e7046', trim: '#6b4d28', arms: '#665636', hands: '#dcb08c', legs: '#5a4c30', boots: '#4a3320', belt: '#3e2a1a', pack: true, glasses: true, weapon: 'pugnale', bulk: 0.9, height: 0.95 },
  pastore: { skin: '#a5785a', hair: '#cfc8ba', hairStyle: 'cappello', beard: '#d3ccbf', eyes: '#4a4a40', torso: '#7c705a', trim: '#5a4f3c', arms: '#746850', hands: '#a5785a', legs: '#4f4636', boots: '#3a2e22', belt: '#4a3a28', cape: '#6d6450', weapon: 'bastone_pastore', bulk: 0.94, height: 0.93 },
  donna: { skin: '#d6a384', hair: '#3a2419', hairStyle: 'lunghi', eyes: '#4a3a2a', torso: '#6b4a34', trim: '#d8c8a8', arms: '#d8c8a8', hands: '#d6a384', legs: '#5a4030', boots: '#4a3020', belt: '#4a3020', robe: '#6a4b38', shawl: '#4a362c', bulk: 0.86, height: 0.95 },
  doppio: { skin: '#a8a4a6', hair: '#15131a', hairStyle: 'corti', eyes: '#000000', torso: '#5c6470', trim: '#3c434e', arms: '#535b67', hands: '#2c2a30', legs: '#4c5460', boots: '#454d58', belt: '#2c2428', armor: true, tabard: '#141a30', weapon: 'spada', bulk: 1.06, height: 1.04 },
  portatore: { skin: '#0a0c0c', hair: '#0a0c0c', hairStyle: 'elmo', eyes: '#0a0c0c', torso: '#6e7a75', trim: '#4a5550', arms: '#64706b', hands: '#4e5954', legs: '#5b6762', boots: '#515c57', belt: '#39423e', armor: true, worn: true, cape: '#4c524c', tatters: true, tabard: '#474d47', weapon: 'spadone', bulk: 1.12, height: 1.15 },
  rilevatrice: { skin: '#c89a7c', hair: '#6a6258', hairStyle: 'raccolti', eyes: '#4a5a4a', torso: '#4a4438', trim: '#a48a50', arms: '#454034', hands: '#2f2a24', legs: '#38332a', boots: '#2e251c', belt: '#7a5a2c', robe: '#443e33', shawl: '#6d3036', weapon: 'libro', bulk: 0.9, height: 0.98 },
  guardia: { skin: '#b98c6c', hair: '#4a3a2c', hairStyle: 'elmo', eyes: '#3a3a3a', torso: '#5d3238', trim: '#a48a50', arms: '#5a5852', hands: '#3b3128', legs: '#43403a', boots: '#33291f', belt: '#4a3420', armor: true, worn: true, tabard: '#6d3036', weapon: 'mazza', bulk: 1.08, height: 1.0 },
  viandante: { skin: '#b98a68', hair: '#5a4632', hairStyle: 'corti', beard: '#5a4632', eyes: '#4a4030', torso: '#7d6a4a', trim: '#4a3c28', arms: '#8c7a58', hands: '#b98a68', legs: '#54483a', boots: '#3a2e22', belt: '#4a3422', bulk: 1.02, height: 0.98 },
  edran: { skin: '#a87c5e', hair: '#c9c4ba', hairStyle: 'corti', beard: '#cfcabf', eyes: '#4a5250', torso: '#5c5a48', trim: '#3f3a2c', arms: '#6a6450', hands: '#a87c5e', legs: '#4a4436', boots: '#362a20', belt: '#5a3c24', cape: '#4c4a3c', hood: '#54503f', weapon: 'arco', bulk: 0.98, height: 1.0 },
  vecchia: { skin: '#c09a80', hair: '#dcd6cc', hairStyle: 'raccolti', eyes: '#5a5a54', torso: '#4c4650', trim: '#8a8078', arms: '#4c4650', hands: '#c09a80', legs: '#3c3840', boots: '#302822', belt: '#3c3228', robe: '#48424c', shawl: '#7a7068', bulk: 0.84, height: 0.86 },
  madre: { skin: '#cf9f80', hair: '#4a3222', hairStyle: 'raccolti', eyes: '#4a4030', torso: '#5f7058', trim: '#e0d6c0', arms: '#e0d6c0', hands: '#cf9f80', legs: '#4a5444', boots: '#3c2e22', belt: '#6d4e30', robe: '#5a6a54', bulk: 0.88, height: 0.95 },
  bambina: { skin: '#dcae90', hair: '#7a5030', hairStyle: 'raccolti', eyes: '#4a5a4a', torso: '#a86a44', trim: '#e0d0ac', arms: '#e0d0ac', hands: '#dcae90', legs: '#6a4c34', boots: '#4a3422', belt: '#5a3c24', robe: '#a0623e', bulk: 0.92, height: 0.62 },
  neria: { skin: '#b98a6c', hair: '#6a625a', hairStyle: 'raccolti', eyes: '#3c4440', torso: '#6e6258', trim: '#c8bca4', arms: '#8c8072', hands: '#b98a6c', legs: '#4a4238', boots: '#362a20', belt: '#4e3a28', robe: '#5c5248', shawl: '#8a5a4a', bulk: 0.94, height: 0.96 },
  berrin: { skin: '#c49a7c', hair: '#8a8078', hairStyle: 'spettinati', eyes: '#4a4a44', torso: '#54504c', trim: '#8a8074', arms: '#cfc6b4', hands: '#8c8680', legs: '#403c38', boots: '#2e2620', belt: '#4a3828', glasses: true, bulk: 0.9, height: 0.97 },
  sergente: { skin: '#bc8e6e', hair: '#5a4430', hairStyle: 'corti', beard: '#5a4430', eyes: '#4a4436', torso: '#7d8088', trim: '#5c5f66', arms: '#6c6f76', hands: '#3b3128', legs: '#4a4844', boots: '#33291f', belt: '#5a3c24', armor: true, worn: true, tabard: '#8a2c2c', band: '#b83a34', weapon: 'spada', bulk: 1.08, height: 1.0 },
  soldato: { skin: '#b98c6c', hair: '#4a3a2c', hairStyle: 'elmo', eyes: '#3a3a3a', torso: '#767a82', trim: '#565a62', arms: '#666a72', hands: '#3b3128', legs: '#46443f', boots: '#33291f', belt: '#4a3420', armor: true, worn: true, tabard: '#d2ccbe', cross: '#a02c2c', weapon: 'lancia', bulk: 1.05, height: 1.0 },
  carrettiere: { skin: '#b0805c', hair: '#6a5038', hairStyle: 'cappello', beard: '#6a5038', eyes: '#4a4030', torso: '#8a5c3c', trim: '#5a3c28', arms: '#c0b090', hands: '#b0805c', legs: '#5a4c3c', boots: '#3a2c20', belt: '#4a3422', bulk: 1.12, height: 0.96 },
  profuga: { skin: '#c8987a', hair: '#3c2c22', hairStyle: 'lunghi', eyes: '#4a4038', torso: '#54606a', trim: '#8a8e8c', arms: '#54606a', hands: '#c8987a', legs: '#3e464c', boots: '#33291f', belt: '#443426', robe: '#4c5862', shawl: '#79705e', bulk: 0.88, height: 0.95 },
  paesano: { skin: '#b88a68', hair: '#5c4a38', hairStyle: 'corti', eyes: '#4a4438', torso: '#6f6a5c', trim: '#4a463a', arms: '#8a8474', hands: '#b88a68', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 1.0, height: 0.98 },
  odran: { skin: '#b48a6c', hair: '#e4e2dc', hairStyle: 'corti', eyes: '#5a6a7a', torso: '#8c939c', trim: '#686f78', arms: '#7c838c', hands: '#4a3a2c', legs: '#565a60', boots: '#3a3230', belt: '#5a3c24', armor: true, worn: true, tabard: '#d8d2c4', cross: '#8a2828', cape: '#5c2024', patch: true, weapon: 'spada', bulk: 1.05, height: 1.03 },
  vaeron: { skin: '#c8a68c', hair: '#4c4844', hairStyle: 'corti', eyes: '#6a7078', torso: '#6c6e74', trim: '#c4a254', arms: '#6c6e74', hands: '#c8a68c', legs: '#54565c', boots: '#33302e', belt: '#4a4644', robe: '#66686e', cape: '#585a60', capeTrim: '#c4a254', bulk: 0.93, height: 1.12 },
  servo: { skin: '#5c4220', hair: '#5c4220', hairStyle: 'elmo', eyes: '#1a120a', torso: '#a67a3a', trim: '#6e4e22', arms: '#96702f', hands: '#7c5a28', legs: '#8a662c', boots: '#7c5a28', belt: '#4e3818', armor: true, blind: true, weapon: 'spadone', bulk: 1.22, height: 1.34 },
  copista: { skin: '#c9a184', hair: '#8c8478', hairStyle: 'raccolti', eyes: '#4a4438', torso: '#5a5648', trim: '#4a463a', arms: '#c9bfa4', hands: '#c9a184', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.88, height: 0.93, robe: '#565244', shawl: '#7a6a4c', glasses: true },
  studente: { skin: '#d2a888', hair: '#7a4c2c', hairStyle: 'spettinati', eyes: '#4a4438', torso: '#4c5a5e', trim: '#4a463a', arms: '#d0c6ae', hands: '#d2a888', legs: '#46463e', boots: '#362c22', belt: '#4a3826', bulk: 0.86, height: 0.95, weapon: 'libro' },
  impiegato: { skin: '#c4a088', hair: '#3c3834', hairStyle: 'corti', eyes: '#4a4438', torso: '#4a4a50', trim: '#8a8270', arms: '#4a4a50', hands: '#c4a088', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.95, height: 0.96, robe: '#46464c' },
  serev: { skin: '#c8a890', hair: '#d8d4cc', hairStyle: 'corti', eyes: '#5a6a70', torso: '#5d6468', trim: '#a48a50', arms: '#5d6468', hands: '#c8a890', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.88, height: 1.02, beard: '#d8d4cc', robe: '#596064', cape: '#4a5054', weapon: 'bastone', glasses: true },
  aster: { skin: '#cb9d7e', hair: '#8a4c2c', hairStyle: 'raccolti', eyes: '#4a4438', torso: '#6c7078', trim: '#4e525a', arms: '#5e626a', hands: '#cb9d7e', legs: '#3e4048', boots: '#2e2620', belt: '#4a3420', bulk: 0.96, height: 0.99, armor: true, worn: true, tabard: '#6d3036', weapon: 'spada' },
  portiere: { skin: '#a87c60', hair: '#6a625a', hairStyle: 'cappello', eyes: '#4a4438', torso: '#4e4a40', trim: '#4a463a', arms: '#6a6454', hands: '#a87c60', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 1.14, height: 0.98, beard: '#7a7268', cape: '#3c3a34' },
  ilenne: { skin: '#a9775a', hair: '#2c2422', hairStyle: 'raccolti', eyes: '#4a4438', torso: '#7a4a34', trim: '#d8b878', arms: '#d8ccb0', hands: '#a9775a', legs: '#4e483c', boots: '#362c22', belt: '#8a6238', bulk: 0.96, height: 0.95, robe: '#6a4030' },
  fornaia: { skin: '#d2a284', hair: '#a8794c', hairStyle: 'raccolti', eyes: '#4a4438', torso: '#c8bca4', trim: '#4a463a', arms: '#e4dac4', hands: '#d2a284', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 1.02, height: 0.93, robe: '#b8ab90', shawl: '#d8ccb4' },
  barcaiolo: { skin: '#a87856', hair: '#5c4a3a', hairStyle: 'cappello', eyes: '#4a4438', torso: '#43606a', trim: '#4a463a', arms: '#5a7a84', hands: '#a87856', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 1.05, height: 0.98, beard: '#5c4a3a' },
  barcaiola: { skin: '#b88462', hair: '#3a2a22', hairStyle: 'raccolti', eyes: '#4a4438', torso: '#5a7464', trim: '#4a463a', arms: '#7a9484', hands: '#b88462', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.98, height: 0.96 },
  cappellano: { skin: '#c8a084', hair: '#9a9288', hairStyle: 'corti', eyes: '#4a4438', torso: '#3a3638', trim: '#8a8270', arms: '#3a3638', hands: '#c8a084', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 1.02, height: 0.95, robe: '#363234' },
  messaggero: { skin: '#c29474', hair: '#4c3828', hairStyle: 'corti', eyes: '#4a4438', torso: '#5a4c3c', trim: '#4a463a', arms: '#6a5c4a', hands: '#c29474', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.96, height: 0.99, cape: '#7a3034', pack: true },
  dera: { skin: '#b98a6a', hair: '#54382a', hairStyle: 'lunghi', eyes: '#4a4438', torso: '#7c5c48', trim: '#c8b490', arms: '#a08c70', hands: '#b98a6a', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.95, height: 0.96, robe: '#6c5040', shawl: '#8a4c3c' },
  senti: { skin: '#cf9f7e', hair: '#2c221e', hairStyle: 'spettinati', eyes: '#4a4438', torso: '#a8894c', trim: '#4a463a', arms: '#c8ac70', hands: '#cf9f7e', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.88, height: 0.6, robe: '#96783e' },
  vecchio: { skin: '#b08a6c', hair: '#dedad0', hairStyle: 'cappello', eyes: '#4a4438', torso: '#7a7058', trim: '#4a463a', arms: '#8a8068', hands: '#b08a6c', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.9, height: 0.9, beard: '#dedad0' },
  ruel: { skin: '#b88868', hair: '#5a4c3e', hairStyle: 'corti', eyes: '#4a4438', torso: '#7c8088', trim: '#4e525a', arms: '#5e626a', hands: '#b88868', legs: '#3e4048', boots: '#2e2620', belt: '#4a3420', bulk: 1.1, height: 1.03, armor: true, worn: true, tabard: '#3a4a6a', weapon: 'spada', beard: '#5a4c3e', cape: '#2e3c58', capeTrim: '#c4a254' },
  teren: { skin: '#d4a888', hair: '#b08850', hairStyle: 'spettinati', eyes: '#4a4438', torso: '#6c7078', trim: '#4e525a', arms: '#5e626a', hands: '#d4a888', legs: '#3e4048', boots: '#2e2620', belt: '#4a3420', bulk: 0.94, height: 0.97, armor: true, worn: true, tabard: '#3a4a6a', weapon: 'spada' },
  smarrita: { skin: '#cda48a', hair: '#8a7a6a', hairStyle: 'lunghi', eyes: '#4a4438', torso: '#7a7890', trim: '#c8c4d8', arms: '#8c8aa0', hands: '#cda48a', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.88, height: 0.95, robe: '#6c6a84' },
  perduto: { skin: '#ae8a74', hair: '#4a3a2c', hairStyle: 'spettinati', eyes: '#4a4438', torso: '#5e6064', trim: '#4e525a', arms: '#5e626a', hands: '#ae8a74', legs: '#3e4048', boots: '#2e2620', belt: '#4a3420', bulk: 1.05, height: 1.0, armor: true, worn: true, tabard: '#4a5468', weapon: 'spada', beard: '#5c4c3c', tatters: true },
  perduto2: { skin: '#b8927a', hair: '#6a5444', hairStyle: 'corti', eyes: '#4a4438', torso: '#5a5c5e', trim: '#4e525a', arms: '#5e626a', hands: '#b8927a', legs: '#3e4048', boots: '#2e2620', belt: '#4a3420', bulk: 1.05, height: 1.0, armor: true, worn: true, tabard: '#3a5044', weapon: 'spada', tatters: true },
  sentinella: { skin: '#b08c74', hair: '#4a3a2c', hairStyle: 'elmo', eyes: '#4a4438', torso: '#6c7078', trim: '#4e525a', arms: '#5e626a', hands: '#b08c74', legs: '#3e4048', boots: '#2e2620', belt: '#4a3420', bulk: 1.05, height: 1.0, armor: true, worn: true, tabard: '#4a5044', weapon: 'lancia', cape: '#4a463e', tatters: true },
  cugina: { skin: '#c0906e', hair: '#5a4032', hairStyle: 'lunghi', eyes: '#4a4438', torso: '#5c6a5c', trim: '#4a463a', arms: '#8a9484', hands: '#c0906e', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.92, height: 0.95, robe: '#525e52', shawl: '#a08a6a' },
  ricamatrice: { skin: '#b88c70', hair: '#b0a89c', hairStyle: 'raccolti', eyes: '#4a4438', torso: '#6c3c44', trim: '#e0d4c0', arms: '#7c4a52', hands: '#b88c70', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.9, height: 0.93, robe: '#5e343c', shawl: '#8a7a70' },
  delegata: { skin: '#d0a68a', hair: '#3c2c24', hairStyle: 'raccolti', eyes: '#4a4438', torso: '#3a4a6a', trim: '#c4a254', arms: '#3a4a6a', hands: '#d0a68a', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 0.92, height: 1.0, robe: '#34446a', cape: '#2c3a58', capeTrim: '#c4a254' },
  delegato: { skin: '#c49a7a', hair: '#4a3a2c', hairStyle: 'corti', eyes: '#4a4438', torso: '#2f4a3c', trim: '#b8bcc0', arms: '#2f4a3c', hands: '#c49a7a', legs: '#4e483c', boots: '#362c22', belt: '#4a3826', bulk: 1.02, height: 1.01, beard: '#4a3a2c', robe: '#2b4438', cape: '#243a30', capeTrim: '#b8bcc0' },
  guardia_reggente: { skin: '#b98c6c', hair: '#4a3a2c', hairStyle: 'elmo', eyes: '#4a4438', torso: '#6c7078', trim: '#4e525a', arms: '#5e626a', hands: '#3b3128', legs: '#3e4048', boots: '#2e2620', belt: '#4a3420', bulk: 1.05, height: 1.0, armor: true, worn: true, tabard: '#3a4a6a', weapon: 'lancia' },
  soldato_reggente: { skin: '#b08466', hair: '#4a3a2c', hairStyle: 'elmo', eyes: '#4a4438', torso: '#6c7078', trim: '#4e525a', arms: '#5e626a', hands: '#b08466', legs: '#3e4048', boots: '#2e2620', belt: '#4a3420', bulk: 1.05, height: 1.0, armor: true, worn: true, tabard: '#3a4a6a', weapon: 'lancia', cape: '#2e3c58' },
};

const STAFF = new Set<string>(['bastone', 'bastone_pastore', 'lancia', 'arco']);
export const quality = { lod: false };
const lum = (c: string) => { const k = new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace); return k.l; };
/** Donne: chi porta capelli lunghi o raccolti, salvo dove l’aspetto dice altro. */
const isF = (model: string, k: Look) => k.fem ?? (model === 'vala' || k.hairStyle === 'lunghi' || k.hairStyle === 'raccolti');
const seedOf = (m: string) => [...m].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7), HERO = ['aldren', 'myros', 'vala', 'jhoren'];
/** Dal ritratto ai moduli: quali pezzi compongono questa figura. */
function outfit(model: string, k: Look): string[] {
  const fem = isF(model, k), f = fem ? '_f' : '', child = (k.height ?? 1) < 0.7, seed = seedOf(model), m: string[] = [], bare = k.hands === k.skin, face = () => m.push('testa' + f, 'occhi' + f, 'ciglia' + f);
  // testa
  if (model === 'portatore') m.push('elmo_chiuso'); else if (k.blind) m.push('maschera');
  else {
    face(); const h = k.hairStyle; if (h === 'elmo') m.push('elmo'); else if (h === 'cappello') m.push('ch_rasati' + f, 'cappello');
    else if (fem) m.push(h === 'raccolti' ? (child ? 'ch_crocchie_f' : 'ch_crocchia_f') : h === 'corti' ? 'ch_rasati_f' : 'ch_lunghi_f'); else m.push(h === 'spettinati' || model === 'myros' || (h === 'corti' && seed % 3 !== 0 && model !== 'aldren') ? 'ch_riga' : h === 'lunghi' ? 'ch_lunghi' : 'ch_rasati');
    if (k.beard) m.push('ch_barba');
  }
  if (k.glasses) m.push('occhiali' + f); if (k.lens) m.push('lenti_f'); if (k.patch) m.push('benda');
  // busto e braccia
  const scout = !k.armor && !k.robe && !child && (k.pack || model === 'edran' || model === 'viandante' || seed % 4 === 1);
  if (k.armor) { m.push(k.worn ? 'corazza_usata' + f : 'corazza', k.worn ? 'braccio_usato' + f : 'braccio_piastre', k.worn ? 'schinieri_usati' + f : 'schinieri', bare ? 'mani' + f : 'r_guanti' + f); if (!bare) m.push('dita' + f); }
  else {
    m.push((scout ? 'r_busto' : 'c_busto') + f, (scout ? 'r_gambe' : 'c_gambe') + f, (scout ? 'r_stivali' : 'c_stivali') + f);
    if (k.robe && (model === 'vala' || !fem || k.cape)) m.push('manica_larga' + f, bare ? 'mani' + f : 'r_guanti' + f, ...(bare ? [] : ['dita' + f]));
    else { m.push((scout ? 'r_maniche' : 'c_maniche') + f); if (bare) m.push('avambracci' + f); else m.push('r_guanti' + f, 'dita' + f, 'r_bracciali' + f); }
  }
  if (k.armor) m.push('cintura' + f); if (model === 'aldren') m.push('r_cinghia2'); if (scout) m.push('r_cinghia' + f);
  if (k.robe) m.push(model === 'vala' ? 'gonna_vala_f' : 'gonna_lunga' + f); if (model === 'myros') m.push('gonna_piastre'); else if (k.tabard) m.push('sopravveste' + f); if (k.cross) m.push('croce'); if (k.band) m.push('fascia'); if (model === 'fornaia' || model === 'ilenne') m.push('grembiule_f'); if (k.shawl || child && fem) m.push(fem ? 'scialle_f' : 'mantella'); if (k.pack) m.push('zaino');
  if (['pastore', 'viandante', 'messaggero', 'edran', 'rilevatrice'].includes(model)) m.push('borsa' + f);
  if (k.cape) m.push(model === 'vala' ? 'mantello_vala_f' : model === 'aldren' || k.tatters ? 'mantello_lacero' : 'mantello' + f, model === 'vala' ? 'mantella_vala_f' : model === 'aldren' ? 'mantella_corta' : k.hood ? 'mantella' + f : 'cappuccio_mantello' + f, ...(k.hood ? ['cappuccio_giu' + f] : [])); else if (k.hood) m.push('mantella' + f, 'cappuccio_giu' + f);
  return m;
}
/** Volto di ciascuno: i protagonisti sono scelti a mano, gli altri variano in modo stabile col nome. */
const FACES: Record<string, Partial<Face>> = { aldren: { w: 0.02, jaw: 0.07, nose: 0.7, brow: 1, cheek: -1, len: 0.3 }, myros: { w: 0, jaw: 0.05, nose: 0.1, brow: 0.2, cheek: 0.1, chin: 0.6 }, vala: { w: -0.02, jaw: -0.04, nose: -0.2, cheek: 0.3, len: 0.1 }, jhoren: { w: -0.04, jaw: -0.07, nose: 0.5, len: 0.5, ear: 0.9, cheek: -0.4, chin: -0.2 }, doppio: { w: 0, jaw: 0.05, nose: 0.1, brow: 0.2, cheek: -0.7, chin: 0.6 } };
function faceOf(model: string, k: Look): Face {
  let r = seedOf(model); const n = (a: number) => { r = (r * 137 + 911) % 9973; return ((r % 200) / 100 - 1) * a; }, old = lum(k.hair) > 0.52, child = (k.height ?? 1) < 0.7, f: Face = { w: n(0.045), jaw: n(0.07), len: n(0.7), nose: n(0.8), brow: n(0.7), cheek: n(0.7), ear: n(0.8), chin: n(0.6) };
  if (old && !HERO.includes(model)) { f.cheek -= 1; f.nose += 0.7; f.brow += 0.5; f.ear += 0.6; } if (child) { f.w += 0.05; f.len = -0.9; f.nose = -0.8; f.cheek = 0.9; f.jaw = -0.03; f.brow = -0.5; } return { ...f, ...FACES[model], ...k.face };
}
const MOUTH = { M: 1.349, F: 1.3156 };
/** Deforma testa, capelli, sopracciglia e barba con gli stessi tratti: ogni pezzo resta al suo posto. */
function warp(pos: Float32Array, sex: Sex, f: Face, hair: string) {
  const [, ey, ez] = eyes[sex], my = MOUTH[sex], g = (x: number, y: number, z: number, cx: number, cy: number, cz: number, r: number) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r)), ny = ey + (my - ey) * 0.56;
  for (let i = 0; i < pos.length; i += 3) {
    let x = pos[i], y = pos[i + 1], z = pos[i + 2]; const up = smooth(my - 0.075, my - 0.03, y), low = smooth(ey - 0.008, my - 0.012, y) * up, ax = Math.abs(x), sx = Math.sign(x);
    if (hair === 'ruffle') { const q = Math.sin(x * 97 + y * 41) * Math.cos(z * 83 - y * 59), l = 0.006 + 0.011 * Math.max(0, q); x += x * 7 * l * up; y += l * 0.9 + q * 0.004; z += (z - 0.01) * 7 * l; }
    const n = f.nose * g(ax * 1.1, y, z, 0, ny, ez + 0.035, 0.021), c = f.cheek * g(ax, y, z, 0.043, my + 0.026, ez - 0.004, 0.024), b = f.brow * g(ax * 0.7, y, z, 0.018, ey + 0.021, ez + 0.012, 0.019), h = f.chin * g(ax, y, z, 0, my - 0.032, ez + 0.012, 0.022), e = f.ear * smooth(0.062, 0.078, ax) * g(0, y, 0, 0, ey - 0.012, 0, 0.034);
    x *= 1 + f.w * up + f.jaw * low; z += n * 0.0085 + b * 0.0045 + h * 0.006 + c * 0.003; y += -n * 0.002 - f.len * 0.0075 * low - b * 0.0012; x += sx * (c * 0.0055 + e * 0.007); z -= e * 0.003;
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z;
  }
}
/** Incarnato: la pittura del pacchetto è neutra e più chiara del materiale proiettato, quindi la tinta scende e perde giallo. */
const skinTone = (k: Look, paint: boolean) => { const c = new THREE.Color(k.skin).lerp(new THREE.Color('#d8c4b4'), paint ? 0.12 : 0.2); return paint ? `#${c.multiply(new THREE.Color(0.86, 0.755, 0.79)).getHexString()}` : c.getStyle(); };
/** Tinta e materiale di ogni pezzo secondo l’aspetto del personaggio. */
function dye(model: string, k: Look, mod: string, paint: boolean): Record<string, [string, number]> {
  const L = LAYER, plateLayer = k.worn ? L.metallo : L.lucido, plate = k.armor && !paint && !['croce', 'fascia', 'sopravveste'].includes(mod), cloth = L.tessuto, steel = model === 'portatore' ? '#8d9a94' : model === 'doppio' ? '#4a4f5e' : '#c9d0d6', gold = k.capeTrim ?? (model === 'vala' ? k.trim : k.cape ?? k.trim);
  const sk = skinTone(k, paint); return { pelle: [sk, L.pelle], capelli: [k.hair, L.liscio], barba: [k.beard ?? k.hair, L.liscio], occhio: [model === 'doppio' ? '#050505' : '#e6ddd0', L.liscio], iride: [k.eyes, L.liscio], busto: [k.torso, plate ? plateLayer : cloth], finitura: mod === 'croce' ? [k.cross ?? '#a02c2c', cloth] : mod === 'fascia' ? [k.band ?? k.trim, cloth] : mod === 'zaino' ? ['#8c7446', cloth] : [k.trim, plate ? plateLayer : cloth], braccia: [k.arms, plate && !k.worn ? plateLayer : cloth], mani: [k.hands === k.skin ? sk : k.hands, k.hands === k.skin ? L.pelle : L.cuoio], gambe: [k.legs, cloth], stivali: [k.boots, L.cuoio], cintura: [k.belt, L.cuoio], veste: [k.robe ?? k.torso, cloth], sopravveste: [k.tabard ?? k.torso, cloth], mantello: [k.cape ?? '#333', cloth], bordo: [gold, cloth], cappuccio: [k.hood ?? k.cape ?? '#333', cloth], scialle: [k.shawl ?? k.trim, cloth], acciaio: mod === 'elmo' ? ['#8a8982', L.metallo] : [steel, paint || k.worn ? L.metallo : L.lucido], ottone: [mod === 'lenti' ? '#c9a45e' : '#a8854a', L.metallo], scuro: ['#1c1815', mod === 'occhiali' ? L.metallo : cloth], legno: ['#7a5636', L.legno], cuoio: [mod === 'zaino' ? '#6d5530' : mod === 'cappello' ? '#665840' : '#5a4030', L.cuoio], chiaro: ['#d8cfb8', cloth], luce: ['#8fc8ff', L.luce], camicia: [paint && k.trim !== k.torso && lum(k.trim) > 0.55 ? k.trim : '#b8aa8a', cloth] };
}
const enc = (x: number) => Math.min(255, Math.sqrt(Math.max(0, x) / 1.4) * 255), geoCache = new Map<string, THREE.BufferGeometry>();
/** Fonde i moduli in una sola rete con pelle: una chiamata di disegno per personaggio. */
function weave(model: string, k: Look, mods: string[], lod: boolean): THREE.BufferGeometry {
  const key = model + mods.join() + lod, hit = geoCache.get(key); if (hit) return hit; const ns = mods.map(m => people.get(lod ? m + '_b' : m) ?? (() => { throw new Error('Modulo mancante: ' + m); })()), n = ns.reduce((a, q) => a + q.pos.length / 3, 0), t = ns.reduce((a, q) => a + q.idx.length, 0), sex: Sex = isF(model, k) ? 'F' : 'M', face = faceOf(model, k), [, ey, ez] = eyes[sex], my = MOUTH[sex];
  const pos = new Float32Array(n * 3), aP = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), S = new Uint8Array(n * 4), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), I = new Uint32Array(t); let o = 0, io = 0; const c = new THREE.Color();
  ns.forEach((q, mi) => {
    const mod = mods[mi], base = mod.replace(/_f$/, ''), paint = !!q.U, d = dye(model, k, base, paint), tab = SLOTS.map(s => { const [h, l] = d[s]; c.set(h); return [c.r * 1.6, c.g * 1.6, c.b * 1.6, l]; }), m = q.pos.length / 3, head = base === 'testa' || base === 'occhi' || base === 'ciglia' || base.startsWith('ch_'); let P = q.pos;
    if (head) { P = P.slice(); if (base !== 'occhi') warp(P, sex, face, base === 'ch_riga' && k.hairStyle === 'spettinati' ? 'ruffle' : ''); }
    else if (base === 'benda') warp(P = P.slice(), sex, face, '');
    else if (sex === 'F' && (base === 'c_busto' || base === 'scialle') && (k.height ?? 1) < 0.7) { P = P.slice(); for (let i = 0; i < P.length; i += 3) { const y = P[i + 1], b = smooth(0.93, 1.0, y) * smooth(1.21, 1.15, y), w = smooth(0.8, 0.9, y) * smooth(1.06, 0.96, y); if (P[i + 2] > 0.05) P[i + 2] = 0.05 + (P[i + 2] - 0.05) * (1 - 0.8 * b); P[i] *= 1 + 0.14 * w; } }
    pos.set(P, o * 3); if (q.J) { J.set(q.J, o * 4); W.set(q.W!, o * 4); }
    for (let i = 0; i < m; i++) {
      const s = tab[q.q[i]], j = (o + i) * 4, v = (o + i) * 3; for (let a = 0; a < 3; a++) { N[j + a] = q.nor[i * 3 + a]; C[j + a] = enc(q.col[i * 3 + a] / 255 * s[a]); } C[j + 3] = 255;
      if (paint) { aP[v] = q.U![i * 2] / 65535; aP[v + 1] = q.U![i * 2 + 1] / 65535; S[j] = 40 + q.layer! + (q.metal?.[i] ? 8 : 0); } else { const R = q.rest ?? q.pos; for (let a = 0; a < 3; a++) aP[v + a] = R[i * 3 + a] * 1.55 + mi * 0.37; S[j] = s[3]; if (s[3] === LAYER.luce) S[j + 2] = 255; }
      if (base === 'occhi') S[j + 1] = 1 + Math.round(Math.min(1, Math.max(0, (P[i * 3 + 1] - ey + 0.0085) / 0.017)) * 254);
      else if (base === 'testa' || base === 'ch_barba') { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; S[j + 3] = Math.round(255 * smooth(my + 0.0012, my - 0.004, y) * smooth(ez - 0.045, ez - 0.005, z) * (1 - smooth(0.026, 0.055, Math.abs(x))) * (1 - 0.6 * smooth(my - 0.03, my - 0.07, y))); }
    }
    for (let i = 0; i < q.idx.length; i++) I[io + i] = q.idx[i] + o; o += m; io += q.idx.length;
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aP', new THREE.BufferAttribute(aP, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.6); geoCache.set(key, g); return g;
}
const skinMat = () => { const un = { uDis: { value: 0 }, uHit: { value: 0 }, uGlow: { value: new THREE.Color('#9fd0ff') }, uFace: { value: new THREE.Vector2() }, uLid: { value: new THREE.Color('#a08070') } }; return { un, m: surface({ skin: true, extra: un }, { side: THREE.DoubleSide }) }; };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Colpi per arma: due varianti alternate dove il gesto lo consente. */
const BLOWS: Record<string, string[]> = { spada: ['taglio', 'rovescio', 'colpo'], mazza: ['colpo', 'taglio'], pugnale: ['slancio', 'rovescio'], spadone: ['spadone', 'calante', 'spadone2'], lancia: ['picca'], bastone: ['asta'], bastone_pastore: ['asta'], arco: ['arco'], portatore: ['vuoto'] };
const SWAY: Record<string, string[]> = { aldren: ['orizzonte', 'conserte', 'bracciale'], myros: ['bracciale', 'spalla', 'orizzonte'], vala: ['occhiali', 'orizzonte', 'annuisce'], jhoren: ['orizzonte', 'annuisce', 'occhiali'], folded: ['orizzonte', 'annuisce', 'orizzonte'], '': ['orizzonte', 'spalla', 'bracciale', 'orizzonte'] }, TALK = ['palmo', 'indica', 'petto', 'spalle', 'due_mani', 'palmo', 'annuisce', 'nega'];
/** Portamento: quanto la figura è svuotata (0–1). Le armature senza nessuno dentro, e in parte chi ha perso il nome. */
export const HOLLOW: Record<string, number> = { portatore: 1, perduto: 0.42, perduto2: 0.42, smarrita: 0.3 };
/** Chi, in attesa, sta a braccia conserte. */
const FOLDED = new Set(['guardia', 'sergente', 'portiere', 'carrettiere', 'barcaiolo', 'messaggero', 'odran']);
/** Gruppi di ossa che le pose a mano possono prendere in carico. */
type Group = 'hips' | 'torso' | 'head' | 'armL' | 'armR'; const GROUPS: Group[] = ['hips', 'torso', 'head', 'armL', 'armR'];
const IDX = new Map<string, number>(), idx = (n: string) => { let i = IDX.get(n); if (i === undefined) { i = tracks.indexOf(n); IDX.set(n, i); } return i; };
/** Mano chiusa sull’impugnatura: rotazioni attorno all’asse avanti, verso il palmo. */
const FIST: [string, number, number][] = [['idA', 1.25, 0], ['idB', 1.55, 0], ['fiA', 1.35, 0], ['fiB', 1.6, 0], ['thA', 0.55, 0.5], ['thB', 0.7, 0]];
const RIGHT: ReadonlySet<Bone> = new Set<Bone>(['armR', 'foreR', 'handR']), ARMS: ReadonlySet<Bone> = new Set<Bone>(['armR', 'foreR', 'handR', 'armL', 'foreL', 'handL']);
const TIP: Record<string, [number, number]> = { spada: [0.3, 0.8], spadone: [0.35, 1.0], pugnale: [0.1, 0.3], mazza: [0.25, 0.47], lancia: [0.7, 1.0], bastone: [0.55, 0.85], bastone_pastore: [0.55, 0.85] };
const QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QC = new THREE.Quaternion(), QH = new THREE.Quaternion(), QF = new THREE.Quaternion(), MB = new THREE.Matrix4(), MI = new THREE.Matrix4(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3a = new THREE.Vector3(), V4a = new THREE.Vector3(), AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), EU = new THREE.Euler();
const arc = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** Scia dell’arma: nastro luminoso fra base e punta, campionato mentre il colpo è in volo. */
class Trail {
  mesh: THREE.Mesh; private n = 18; private pos = new Float32Array(18 * 6); private a = new Float32Array(18 * 2); private pts: { a: THREE.Vector3; b: THREE.Vector3; t: number }[] = [];
  constructor() { const g = new THREE.BufferGeometry(), ix: number[] = []; for (let i = 0; i < this.n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('k', new THREE.BufferAttribute(this.a, 1)); this.mesh = new THREE.Mesh(g, TRAIL); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.matrixWorldAutoUpdate = false; this.mesh.visible = false; }
  add(a: THREE.Vector3, b: THREE.Vector3, t: number) { this.pts.push({ a: a.clone(), b: b.clone(), t }); if (this.pts.length > this.n) this.pts.shift(); }
  tick(t: number) { while (this.pts.length && t - this.pts[0].t > 0.17) this.pts.shift(); const m = this.pts.length; this.mesh.visible = m > 1; if (m < 2) return; for (let i = 0; i < this.n; i++) { const q = this.pts[Math.min(m - 1, i)], f = i * 6; this.pos[f] = q.a.x; this.pos[f + 1] = q.a.y; this.pos[f + 2] = q.a.z; this.pos[f + 3] = q.b.x; this.pos[f + 4] = q.b.y; this.pos[f + 5] = q.b.z; const k = 1 - (t - q.t) / 0.17; this.a[i * 2] = 0; this.a[i * 2 + 1] = Math.max(0, k); } this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.k.needsUpdate = true; }
  clear() { this.pts = []; }
}
const TRAIL = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float k; varying float a; void main(){ a = k; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(vec3(.8, .88, 1.) * a * a * .6, a); }' });

/** Figura scolpita con pelle continua sullo scheletro. Busto e braccia seguono pose chiave con molle smorzate; le gambe sono risolte dai piedi, che restano piantati a terra. */
export class Character {
  root = new THREE.Group(); body = new THREE.Group(); b = {} as Record<Bone, THREE.Bone>; hand!: THREE.Group; off!: THREE.Group; weapon?: THREE.Group; un: ReturnType<typeof skinMat>['un']; mat: THREE.Material;
  pose: Pose = 'libero'; speed = 0; t = Math.random() * 10; look: Look; oneShot?: { a: Anim; c: Clip; t: number; d: number; done?: () => void; hit?: () => void; fired?: boolean };
  target = { x: 0, z: 0 }; yaw = 0; tint = 0; talking = false; dissolve = 0; /** punto del mondo che sta guardando */ gaze?: THREE.Vector3; /** fermo immagine all’impatto, in secondi */ hold = 0; gait = new Gait(); opacity = 1; drawn = false; onStep?: (s: Side) => void;
  private A = new Stance(); private B = new Stance(); private O = new Stance(); private base: Record<string, number> = {}; private down = 0; /** come è caduto: accasciandosi o sbalzato da un colpo pesante */ fallen: 'cade' | 'sbalzo' = 'cade'; private folded = false; private hollow = 0; private kneel = 0; private wp: Record<Group, number> = { hips: 0, torso: 0, head: 0, armL: 0, armR: 0 }; private hold2 = { L: 0, R: 0 }; private rest = { L: sole(), R: sole() }; private cyc = { L: sole(), R: sole() }; private stride = 1; private free = 0; private legK?: number; private calm = 1; /** mento alzato: le registrazioni guardano un poco a terra */ private up = 0.2; private strap = 0; private ballY?: number; private lean = 0; sex: Sex; private cur: Partial<Record<Bone, V3>> = {}; private vel: Partial<Record<Bone, V3>> = {}; private off3: V3 = [0, 0, 0]; private prevYaw = 0; private turn = 0; private halo?: THREE.Mesh; private blob: THREE.Mesh; private far!: THREE.SkinnedMesh; private near?: THREE.SkinnedMesh; private kh = 1; private ik = 1; private two = 0; private fall = 0; private gy = 0; private gp = 0; private glance = 0; private glanceT = 0; private blink = rnd(0.5, 4); private mouth = 0; private mouthTo = 0; private mouthT = 0; private ges?: { c: Clip; t: number; w: number }; private gesT = rnd(3, 11); private blow = 0; private trail?: Trail; private cloak = [0, 1, 2].map(() => ({ x: 0, z: 0, vx: 0, vz: 0 }));

  constructor(public model: string) {
    const k = this.look = LOOKS[model] ?? LOOKS.guardia, s = skinMat(); this.hollow = HOLLOW[model] ?? 0; this.folded = FOLDED.has(model) && !STAFF.has(k.weapon!); this.un = s.un; this.mat = s.m; this.root.add(this.body);
    const sex = this.sex = isF(model, k) ? 'F' : 'M', def = BONES[sex], list = def.map(([n, , at]) => { const b = new THREE.Bone(); b.name = n; b.rotation.order = 'YXZ'; b.position.set(...at); this.b[n as Bone] = b; return b; }); def.forEach(([, par], i) => { (par ? this.b[par as Bone] : this.body).add(list[i]); });
    this.body.updateWorldMatrix(true, true); this.far = this.shape(new THREE.Skeleton(list, def.map(d => new THREE.Matrix4().set(...(d[3] as [number, number, number, number, number, number, number, number, number, number, number, number]), 0, 0, 0, 1))), true);
    for (const q of ['L', 'R'] as const) { const h = new THREE.Group(); h.position.set(q === 'L' ? -0.016 : -0.016, -0.066, 0.004); this.b[`hand${q}`].add(h); if (q === 'L') this.off = h; else { h.position.x = 0.016; this.hand = h; } }
    this.un.uLid.value.set(skinTone(k, true)).multiplyScalar(0.85); this.arm(); const kh = this.kh = (k.height ?? 1) * 0.965, kb = Math.pow(k.bulk ?? 1, 0.8); this.body.scale.set(kh * kb, kh, kh * kb); if (kh < 0.7) this.b.head.scale.setScalar(1.3); else this.b.head.scale.setScalar(1.05);
    this.blob = new THREE.Mesh(BLOB, blobMat); this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.03; this.blob.scale.setScalar(0.62 * kb); this.blob.renderOrder = 1; this.root.add(this.blob);
  }
  /** Rete del corpo con volume di ingombro fisso: fuori campo non viene disegnata, né nella scena né nelle ombre. */
  private shape(sk: THREE.Skeleton, lod: boolean) { const m = new THREE.SkinnedMesh(weave(this.model, this.look, outfit(this.model, this.look), lod), this.mat); this.body.add(m); m.bind(sk, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.9); m.name = 'corpo'; return m; }
  /** Da vicino (dialoghi, inquadrature strette) la rete piena; da lontano quella alleggerita. */
  private detail() { const d = quality.lod ? 1e9 : this.root.position.distanceTo(U.eye.value), near = d < (this.near?.visible ? 13 : 12); if (near && !this.near) this.near = this.shape(this.far.skeleton, false); this.far.visible = !near; if (this.near) this.near.visible = near; }
  private piece(mod: string) { const q = new THREE.Mesh(weave(this.model, this.look, [mod], false), this.mat); q.castShadow = q.receiveShadow = true; const g = new THREE.Group(); g.add(q); return g; }
  private arm() {
    const k = this.look; if (k.weapon) { this.weapon = this.piece(k.weapon); if (k.weapon === 'libro') { this.off.add(this.weapon); this.weapon.position.set(-0.02, -0.02, 0.06); this.weapon.rotation.set(1.25, 0, 0.2); } else this.hand.add(this.weapon); this.stow(); }
    if (this.model === 'jhoren') { const c = new Kit(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; c.tube([[Math.cos(a) * 0.055, -0.07, Math.sin(a) * 0.055], [Math.cos(a) * 0.058, 0.04, Math.sin(a) * 0.058], [Math.cos(a) * 0.03, 0.09, Math.sin(a) * 0.03], [0, 0.105, 0]], 0.0035, '#b08a48', 'metal', 5); } c.cyl(0.06, 0.063, 0.014, '#8a6a34', { at: [0, -0.075, 0] }, 'metal', 14).torus(0.057, 0.004, '#b08a48', { at: [0, 0.03, 0], rot: [1.571, 0, 0] }, 'metal').torus(0.018, 0.004, '#b08a48', { at: [0, 0.122, 0] }, 'metal'); const g = c.build(); g.position.set(0.185, -0.27, -0.25); g.name = 'gabbia'; this.b.torso.add(g); }
    if (this.model === 'aldren') { const c = new Kit().ico(0.055, '#b5a68a', { at: [0, -0.02, 0], s: [1, 1.15, 0.9], m: LAYER.tessuto }).cyl(0.03, 0.016, 0.045, '#a39377', { at: [0, 0.05, 0], m: LAYER.tessuto }); const g = c.build(); g.position.set(0.16, -0.08, 0.1); g.name = 'sacchetto'; g.visible = false; this.b.hips.add(g); }
  }
  /** Arma al fianco, sulla schiena o in pugno. */
  stow(out = false) {
    const w = this.weapon, k = this.look.weapon; if (!w || k === 'libro') return; if (STAFF.has(k!)) { w.position.set(0, 0, 0); w.rotation.set(0, 0, 0); return; }
    this.drawn = out || this.model === 'portatore'; if (this.drawn) { this.hand.add(w); w.position.set(0, 0, 0.004); w.rotation.set(1.35, 0, 0); }
    else if (k === 'spadone') { this.b.torso.add(w); w.position.set(0.155, 0.08, this.look.cape ? -0.235 : -0.2); w.rotation.set(0.04, 0, Math.PI - 0.5); }
    else { this.b.hips.add(w); w.position.set(this.look.armor ? 0.2 : 0.175, 0.02, 0.03); w.rotation.set(Math.PI + 0.5, 0, 0.1); }
  }
  play(a: Anim, d?: number, hit?: () => void): Promise<void> {
    this.oneShot?.done?.(); if (a === 'colpito') this.un.uHit.value = 1; const W = this.look.weapon ?? '', set = a === 'attacco' ? BLOWS[this.model] ?? BLOWS[W] ?? ['affondo'] : a === 'lancio' ? [STAFF.has(W) && W !== 'arco' ? 'lancio_asta' : 'lancio'] : a === 'colpito' ? ['colpito', 'colpito2'] : a === 'para' ? [W && W !== 'spadone' && W !== 'libro' && !STAFF.has(W) ? 'blocca' : 'para'] : a === 'sguaina' ? [W === 'spadone' ? 'sguaina_schiena' : 'sguaina'] : [a]; const c = CLIPS[set[this.blow++ % set.length]]; this.trail?.clear();
    return new Promise(r => { this.oneShot = { a, c, t: 0, d: d ?? c.d, done: r, hit }; });
  }
  /** Estrae l’arma con il gesto; chi ha un’asta in mano è già pronto. */
  draw() { const k = this.look.weapon; if (!k || k === 'libro' || STAFF.has(k) || this.drawn) { this.stow(true); return; } void this.play('sguaina', undefined, () => this.stow(true)); }
  gesture(n: string) { this.ges = { c: GESTURES[n], t: 0, w: 1 }; }
  face(x: number, z: number) { this.yaw = Math.atan2(x - this.root.position.x, z - this.root.position.z); }
  setGlow(color?: string) {
    if (!color) { if (this.halo) this.halo.visible = false; return; }
    if (!this.halo) { this.halo = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.47, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); this.halo.rotation.x = -Math.PI / 2; this.halo.position.y = 0.05; this.root.add(this.halo); }
    this.halo.visible = true; (this.halo.material as THREE.MeshBasicMaterial).color.set(color).multiplyScalar(1.7);
  }
  update(dt: number) {
    this.detail(); if (this.hold > 0) { this.hold -= dt; return; }
    this.t += dt; const t = this.t, W = this.look.weapon, staff = STAFF.has(W!), book = W === 'libro', G = this.gait, kh = this.kh, o = this.oneShot, straps = this.model === 'jhoren';
    const dy = arc(this.yaw - this.root.rotation.y); this.root.rotation.y += dy * Math.min(1, dt * 10); const yaw = this.root.rotation.y; this.turn += (arc(yaw - this.prevYaw) / Math.max(dt, 0.001) - this.turn) * Math.min(1, dt * 12); this.prevYaw = yaw;
    const rising = !!o?.c.floor && o.t / o.d < 0.7, legs = (this.pose === 'libero' || this.pose === 'guardia' || this.pose === 'svanito') && !rising, guard = this.pose === 'guardia', robe = !!this.look.robe; G.advance(dt, this.root.position, kh, robe ? 0.84 : 1);
    // ---- registrazioni: posa da fermo, ciclo di passo, azione ----
    const st = this.pose === 'terra' ? this.fallen : this.pose === 'ginocchio' ? 'ginocchio' : this.pose === 'seduto' ? (this.talking ? 'seduto_parla' : 'seduto') : guard && !book ? 'guardia' : this.talking ? 'parla' : this.folded && !o && G.w < 0.3 && this.pose === 'libero' ? 'braccia' : 'attesa', down = st === 'cade' || st === 'sbalzo', B = this.base, first = !Object.keys(B).length;
    this.down = this.pose === 'terra' ? Math.min(1, this.down + dt / (this.fallen === 'cade' ? 1.7 : 0.95)) : 0; this.kneel = this.pose === 'ginocchio' ? Math.min(1, this.kneel + dt / 0.9) : 0; if (first && this.pose === 'terra') this.down = 1; B[st] ??= 0; const A = this.A.clear(); let tot = 0;
    for (const n in B) { B[n] = first ? 1 : clamp(B[n] + (n === st ? dt : -dt) / (down ? 0.12 : st === 'parla' || n === 'parla' ? 0.5 : 0.3), 0, 1); tot += B[n]; if (!B[n] && n !== st) delete B[n]; }
    for (const n in B) { const m = motions.get(n)!, w = smooth(0, 1, B[n] / Math.max(1, tot)); A.add(n, n === 'cade' || n === 'sbalzo' ? this.down : n === 'ginocchio' ? KNEEL[0] + (KNEEL[1] - KNEEL[0]) * (this.kneel < 1 ? 0 : 0.5 + 0.5 * Math.sin(t * 0.8)) : (t / m.d) % 1, w); } A.done();
    if (this.hollow && !this.talking && (this.pose === 'libero' || guard)) A.toward(this.O.clear().add('vuoto', (t / motions.get('vuoto')!.d) % 1, 1).done(), this.hollow * (guard && this.hollow < 1 ? 0.4 : 1));
    const seq = (c: Clip, k: number) => { const L = c.m!.map(q => motions.get(q[0])!.d * (q[2] - q[1])); let u = k * L.reduce((a, q) => a + q, 0), i = 0; while (i < L.length - 1 && u > L[i]) u -= L[i++]; const [n, a, z] = c.m![i]; return this.O.clear().add(n, a + (z - a) * Math.min(1, u / L[i]), 1).done(); };
    let act = 0; const gm = this.ges; if (gm?.c.m) A.toward(seq(gm.c, Math.min(1, gm.t / gm.c.d)), gm.w * smooth(0, 0.45, gm.t) * smooth(gm.c.d, gm.c.d - 0.5, gm.t));
    if (o?.c.m) { const k = Math.min(1, o.t / o.d); act = smooth(0, 0.1, k) * smooth(1, 0.82, k); if (o.c.floor && k < 0.12) A.clear().add(this.fallen, 1, 1).done(); A.toward(seq(o.c, k), act); }
    const w = G.w, run = G.run * (1 - 0.75 * this.hollow); for (const s of ['L', 'R'] as const) solePos(A, this.sex, s, this.rest[s]);
    // a riposo i piedi stanno più raccolti che nella registrazione, pensata per un combattente
    const calm = this.calm += ((this.pose === 'libero' ? 1 - act : 0) - this.calm) * Math.min(1, dt * 6); for (const s of ['L', 'R'] as const) { const r = this.rest[s]; r.z = 0.02 + (r.z - 0.02) * (1 - 0.5 * calm); r.x *= 1 - 0.32 * calm; r.yaw *= 1 - 0.4 * calm; } A.hip[1] *= 1 - 0.6 * calm - (guard ? 0.32 * (1 - act) * (1 - calm) : 0);
    // la falcata è sempre quella delle registrazioni: con la velocità cambia quanto a lungo il piede resta a terra
    const reach = Gait.reach(run) * (this.legK ??= LEG(this.sex) / LEG('M')), duty = G.duty = clamp(reach * Gait.stretch(run) / (G.len / kh), 0.22, 0.66), win = { L: [0, duty] as [number, number], R: [0.5, duty] as [number, number] }; if (w > 0.001) {
      const lost = this.hollow, set: [string, number][] = [[robe && !guard ? 'passo2' : 'passo', (1 - run) * (1 - lost)], ['vuoto_passo', (1 - run) * lost], ['corsa', run]]; this.stride = G.len / kh * duty / reach;
      const C = this.B.clear(), half = Math.min(duty, 0.44) * 2; let hy = 0; for (const [n, k] of set) { const m = motions.get(n)!; if (n === 'corsa') hy = C.hip[1]; C.add(n, n === 'corsa' ? (m.L![0] + (G.phase < 0.5 ? 0 : 0.5) + Gait.warp(G.phase * 2 % 1, m.L![1] * 2, half) / 2) % 1 : G.phase, k); } C.done(); C.hip[1] = hy - run * (0.026 * Math.cos(4 * Math.PI * (G.phase - duty / 2)) + 0.04 * smooth(0.75, 1, run)) + 0.03 * (1 - lost) * (1 - run);
      for (const s of ['L', 'R'] as const) { const p = (G.phase - win[s][0] + 1) % 1, F = this.O.clear(); for (const [n, k] of set) { const [a, d] = motions.get(n)![s]!; F.add(n, (a + (p < duty ? p / duty * d : d + (1 - d) * even(n, s, n === 'corsa' ? 0.75 : 0.3, (p - duty) / (1 - duty)))) % 1, k); } solePos(F.done().tame('leg' + s, -1, 0.42 + 0.23 * run, 0.6 * (1 - lost)).tame('shin' + s, 1, 0.95 + 0.45 * run, 0.5 * (1 - lost)), this.sex, s, this.cyc[s]); C.leg(F, s); }
      A.toward(C, w * (1 - act * 0.6));
    }
    // ---- pose a mano: armi in pugno, gesti, colpi che il pacchetto non ha ----
    const P: Partial<Record<Bone, V3>> = {}, set = (b: Bone, x: number, y = 0, z = 0) => { P[b] = [x, y, z]; }, body: V3 = [0, 0, 0], step: Record<Side, [number, number]> = { L: [0, 0], R: [0, 0] }, wp: Record<Group, number> = { hips: 0, torso: 0, head: 0, armL: 0, armR: 0 }, want = (g: Group, k: number) => { wp[g] = Math.max(wp[g], k); };
    const br = Math.sin(t * 1.55), sw = G.swing, ease = Math.min(1, dt * 9);
    set('hips', 0); set('torso', 0.03 + br * 0.012); set('head', 0); set('armL', 0.05, 0, 0.1); set('armR', 0.05, 0, -0.1); set('foreL', -0.24); set('foreR', -0.24); set('handL', 0.05, 0, 0.05); set('handR', 0.05, 0, -0.05);
    const busy = !!o || this.pose === 'terra', still = legs && !busy;
    if (straps && !guard && this.pose !== 'seduto') { set('armL', -0.62, 0, 0.2); set('foreL', -2.05, 0.1, -0.4); set('armR', -0.62, 0, -0.2); set('foreR', -2.05, -0.1, 0.4); if (still && w < 0.95 || still && G.speed < 2.6) { want('armL', 1); want('armR', 1); } }
    if (staff && this.pose !== 'terra') { set('armR', -0.5 + sw * -0.22 * w, 0, -0.18); set('foreR', -0.85 + sw * 0.18 * w); if (guard) { set('armR', -0.85, 0, -0.12); set('foreR', -0.75 + Math.sin(t * 2.6) * 0.02); set('armL', -0.8, 0, 0.1); set('foreL', -1.2); } want('armR', 1); }
    if (book) { set('armL', -0.5, 0, 0.1); set('foreL', -1.2, -0.2); set('armR', -0.5, 0, -0.1); set('foreR', -1.25 + Math.sin(t * 6) * 0.04 * (Math.sin(t * 0.7) > 0 ? 1 : 0), 0.5); set('head', 0.25); if (this.pose !== 'terra') { want('armL', 1); want('armR', o?.c.m ? 0 : 1); want('head', this.talking || o ? 0.2 : 0.7); } }
    if (guard && W === 'spadone') { const bo = Math.sin(t * 2.6); set('armR', -0.72, 0, 0.16); set('foreR', -1.0 + bo * 0.02); set('handR', -0.1); set('armL', -0.9); set('foreL', -1.0); if (this.drawn) want('armR', 1); }
    // gesti
    this.gesT -= dt; if (this.gesT < 0) { const idle = !o && this.pose === 'libero' && w < 0.05; if (idle && this.talking) { this.gesture(TALK[Math.floor(Math.random() * TALK.length)]); this.gesT = this.ges!.c.d + rnd(1.2, 3.4); } else { if (idle && !this.ges) { const l = SWAY[this.folded ? 'folded' : this.model] ?? SWAY['']; this.gesture(this.gaze ? 'annuisce' : l[Math.floor(Math.random() * l.length)]); } this.gesT = rnd(6, 15); } }
    const g = this.ges; if (g) { g.t += dt; if (o || w > 0.1 || this.pose !== 'libero') g.w -= dt * 6; if (g.t >= g.c.d || g.w <= 0) this.ges = undefined; else { const free = book ? ARMS : staff ? RIGHT : null, e = g.w * smooth(0, 0.28, g.t) * smooth(g.c.d, g.c.d - 0.35, g.t); clipPose(g.c, g.t / g.c.d, P, body, step, g.w, free); for (const n of GROUPS) if (!free?.has(n as Bone) && !g.c.m && g.c.keys.some(q => q.p?.[n as Bone])) want(n, e); } }
    // azione
    let tilt = 0, wantTwo = guard && this.drawn && W === 'spadone' && (!o || o.a === 'attacco') ? 1 : 0, fresh = false;
    if (o) {
      o.t += dt; const k = Math.min(1, o.t / o.d); if (k >= o.c.hit && !o.fired) { o.fired = true; o.hit?.(); }
      if (this.pose !== 'terra') { clipPose(o.c, k, P, body, step); if (!o.c.m && o.c.keys.length) { const e = smooth(0, 0.1, k) * smooth(1, 0.78, k); for (const n of GROUPS) want(n, e); fresh = true; } } if (o.c.two && k > 0.05 && k < 0.95) wantTwo = 1; if (o.c.tilt) tilt = curve(o.c.tilt, k);
      if (k >= 1) { this.oneShot = undefined; o.done?.(); }
    }
    // molle: passaggi morbidi con un filo di inerzia, più tese durante le azioni
    const f = o ? 34 : 14, h = Math.min(dt, 0.02), steps = Math.max(1, Math.ceil(dt / 0.02)); for (const n in P) { const q = P[n as Bone]!, c = (this.cur[n as Bone] ??= [...q]), u = (this.vel[n as Bone] ??= [0, 0, 0]); for (let s = 0; s < steps; s++) for (let i = 0; i < 3; i++) { u[i] += ((q[i] - c[i]) * f * f - u[i] * 2 * f * 0.86) * h; u[i] = clamp(u[i], -60, 60); c[i] += u[i] * h; } }
    for (const n of GROUPS) this.wp[n] += (wp[n] - this.wp[n]) * (fresh || wp[n] < this.wp[n] ? Math.min(1, dt * 26) : ease);
    // ---- composizione ----
    const q = A.q, put = (b: string) => { const i = idx(b) * 4; this.b[b as Bone].quaternion.set(q[i], q[i + 1], q[i + 2], q[i + 3]); }; for (const n of tracks) put(n);
    const mixTo = (b: Bone, src: Bone, part: number, k: number) => { if (k < 0.002) return; const c = this.cur[src]!; QA.setFromEuler(EU.set(c[0], c[1], c[2], 'YXZ')); if (part < 1) QA.slerp(QI, 1 - part); this.b[b].quaternion.slerp(QA, k); }, v = this.wp;
    mixTo('hips', 'hips', 1, v.hips); mixTo('spine1', 'torso', 0.3, v.torso); mixTo('spine2', 'torso', 0.35, v.torso); mixTo('torso', 'torso', 0.35, v.torso); mixTo('neck', 'head', 0.35, v.head); mixTo('head', 'head', 0.65, v.head);
    for (const s of ['L', 'R'] as const) { const k = v[`arm${s}`]; if (k > 0.002) { this.b[`clav${s}`].quaternion.slerp(QI, k * 0.7); mixTo(`arm${s}`, `arm${s}`, 1, k); mixTo(`fore${s}`, `fore${s}`, 1, k); mixTo(`hand${s}`, `hand${s}`, 1, k); }
      const gripped = s === 'R' ? (staff || (this.drawn && !!W) ? 1 : this.strap * k * 0.8) : book ? 0.6 : this.strap > 0.5 ? this.strap * k * 0.8 : Math.max(this.two, 0); this.hold2[s] += (gripped - this.hold2[s]) * ease; const hk = this.hold2[s]; if (hk > 0.01) for (const [n, z, y] of FIST) this.b[(n + s) as Bone].quaternion.slerp(QA.setFromEuler(EU.set(0, s === 'L' ? -y : y, s === 'L' ? -z : z, 'YXZ')), hk); }
    // sguardo: verso chi parla o ciò che interessa, distribuito fra petto, collo e testa
    { this.glanceT -= dt; if (this.glanceT < 0) { this.glanceT = rnd(0.8, 3.2); this.glance = this.gaze ? rnd(-0.08, 0.08) : rnd(-0.3, 0.3); } let ty = this.glance * (1 - w), tp = 0; if (this.gaze && this.pose !== 'terra') { const dx = this.gaze.x - this.root.position.x, dz = this.gaze.z - this.root.position.z, d = Math.hypot(dx, dz), a = arc(Math.atan2(dx, dz) - yaw); if (d > 0.3 && Math.abs(a) < 2) { ty += clamp(a, -1.15, 1.15) * (1 - w * 0.5); tp = clamp(-(this.gaze.y - this.root.position.y - 1.4 * kh) / d, -0.4, 0.45); } } const e = Math.min(1, dt * 5), free = o ? 0.2 : this.pose === 'terra' ? 0 : 1; this.gy += (ty * free - this.gy) * e; this.gp += (tp * free - this.gp) * e;
      const nod = this.talking ? 1 : 0, look = (b: Bone, y: number, p: number, r = 0) => { this.b[b].quaternion.premultiply(QA.setFromEuler(EU.set(p, y, r, 'YXZ'))); }; look('spine2', this.gy * 0.22, 0); const su = (this.up += ((this.pose === 'terra' || this.pose === 'ginocchio' || book && !this.talking || o ? 0 : 0.2) - this.up) * e); look('neck', this.gy * 0.32, this.gp * 0.4 - su * 0.3); look('head', this.gy * 0.4 + nod * Math.sin(t * 1.7) * 0.03, this.gp * 0.6 - su * 0.7 + nod * Math.sin(t * 4.1) * 0.022, nod * Math.sin(t * 2.3) * 0.02); }
    // corsa e curve: il corpo si piega nella direzione
    this.lean += (clamp(G.acc * 0.012, -0.08, 0.1) * w - (st === 'guardia' ? 0.21 * (1 - act) * (1 - w * 0.5) : 0) - run * w * (robe ? 0.24 : 0.17) - this.lean) * Math.min(1, dt * 8); this.b.spine1.quaternion.premultiply(QA.setFromAxisAngle(AX, this.lean));
    // ---- corpo: quota, affondo, ----
    const e = Math.min(1, dt * (o ? 30 : 10)); for (let i = 0; i < 3; i++) this.off3[i] += (body[i] - this.off3[i]) * e; const wasIk = this.ik; this.ik = clamp(this.ik + (legs ? dt / 0.35 : -dt / (down ? 0.12 : 0.3)), 0, 1); if (first) this.ik = legs ? 1 : 0; if (wasIk < 0.05 && legs) G.ready = false;
    const hip = BONES[this.sex][0][2], sc = this.body.scale; this.b.hips.position.set(hip[0] + A.hip[0], hip[1] + A.hip[1], hip[2] + A.hip[2] * (1 - w)); this.fall = down ? smooth(0.25, 0.85, this.down) : this.fall * (1 - Math.min(1, dt * 7));
    this.body.position.set(this.off3[0], this.off3[1] + G.drop * (legs ? 1 : 0), this.off3[2]); this.body.rotation.set(0, 0, clamp(-this.turn * G.speed * 0.011, -0.16, 0.16) * w);
    // piedi
    for (const s of ['L', 'R'] as const) { this.rest[s].z += step[s][0]; this.rest[s].x += (s === 'L' ? 1 : -1) * step[s][1]; this.rest[s].x *= sc.x / sc.y; this.cyc[s].x *= sc.x / sc.y; } G.place(dt, this.root.position, yaw, this.rest, this.cyc, win, this.stride, kh, !!o); if (G.landed && w > 0.4) this.onStep?.(G.landed);
    if (this.weapon && staff && this.pose !== 'terra') { const g = this.weapon; g.parent!.updateWorldMatrix(true, false); g.parent!.getWorldQuaternion(QA).invert(); this.root.getWorldQuaternion(QB); g.quaternion.copy(QA.multiply(QB.multiply(QC.setFromEuler(EU.set(W === 'arco' ? 0 : tilt + 0.05 * (1 - w) + Math.min(0.16, G.speed * 0.04), 0, W === 'arco' && o ? 0 : guard ? 0.12 : 0, 'YXZ'))))); }
    this.free = G.moving ? smooth(0.6, 1, w) * (1 - act) * smooth(0.5, 0, this.hollow) : 0; if (this.ik > 0.01) this.stand();
    this.two += (wantTwo - this.two) * Math.min(1, dt * 12); if (this.two > 0.02 && this.weapon) this.grip(staff ? 0.32 : -0.12);
    this.strap += ((straps && still && !guard && !this.ges ? 1 : 0) - this.strap) * Math.min(1, dt * 14); if (this.strap > 0.02 && v.armL > 0.02) { this.root.updateWorldMatrix(true, true); for (const s of ['L', 'R'] as const) { this.b.torso.localToWorld(V1.set(s === 'L' ? 0.1 : -0.1, -0.02, 0.115)); this.reach(s, v[`arm${s}`] * this.strap, 0.05); this.b[`hand${s}`].quaternion.slerp(QA.setFromEuler(EU.set(-0.1, 0, s === 'L' ? 0.25 : -0.25, 'YXZ')), v[`arm${s}`] * this.strap); } }
    if (o?.c.trail && this.weapon && TIP[W!]) { const k = o.t / o.d; if (k > o.c.trail[0] && k < o.c.trail[1]) { if (!this.trail) { this.trail = new Trail(); this.root.add(this.trail.mesh); } this.weapon.updateWorldMatrix(true, false); const l = TIP[W!]; this.trail.add(this.weapon.localToWorld(V1.set(0, l[0], 0)), this.weapon.localToWorld(V2.set(0, l[1], 0)), t); } } this.trail?.tick(t);
    if (this.look.cape) this.drape(dt, yaw);
    // volto: palpebre e labbra
    this.blink -= dt; if (this.blink < -0.17) this.blink = rnd(1.6, 5.2) * (Math.random() < 0.15 ? 0.1 : 1); const shut = this.pose === 'terra' ? 1 : this.blink < 0 ? Math.sin(Math.min(1, -this.blink / 0.17) * Math.PI) : 0; this.mouthT -= dt; if (this.mouthT < 0) { this.mouthT = rnd(0.07, 0.17); this.mouthTo = this.talking && Math.sin(t * 1.9) > -0.75 ? rnd(0.15, 1) : 0; } this.mouth += (this.mouthTo - this.mouth) * Math.min(1, dt * 20); this.un.uFace.value.set(Math.min(1, shut * 1.15), this.mouth);
    this.un.uHit.value = Math.max(0, this.un.uHit.value - dt * 3.4); this.dissolve = clamp(this.dissolve + (this.pose === 'svanito' ? dt / 1.1 : -dt / 0.7), 0, 1); this.un.uDis.value = this.dissolve; this.body.visible = this.dissolve < 0.995; this.blob.visible = this.dissolve < 0.4;
    this.blob.position.x = this.off3[0] + A.hip[0] * kh; this.blob.position.z = A.hip[2] * kh * (1 - w); if (this.halo?.visible) (this.halo.material as THREE.MeshBasicMaterial).opacity = 0.65 + Math.sin(t * 4) * 0.2;
  }
  /** Gambe risolte dai piedi: l’avampiede sul punto d’appoggio, la caviglia dove la porta il beccheggio, il ginocchio nella direzione del piede. */
  private stand() {
    this.root.updateMatrix(); this.body.updateMatrix(); MB.multiplyMatrices(this.root.matrix, this.body.matrix); MI.copy(MB).invert(); const hips = this.b.hips; QH.copy(hips.quaternion).invert(); QA.copy(this.root.quaternion).multiply(this.body.quaternion).invert();
    for (const s of ['L', 'R'] as const) {
      const f = this.gait[s], leg = this.b[`leg${s}`], shin = this.b[`shin${s}`], ft = this.b[`foot${s}`], toe = this.b[`toe${s}`], ball = this.ballY ??= BALL(this.sex);
      const a = -shin.position.y, b = -ft.position.y, full = a + b; let up = f.pitch; V4a.set(f.p.x, f.p.y + f.h + ball * this.kh, f.p.z).applyMatrix4(MI).sub(hips.position);
      const aim = (p: number) => { QF.copy(QA).multiply(QB.setFromAxisAngle(AY, f.yaw)).multiply(QC.setFromAxisAngle(AX, p)); return V1.copy(V4a).sub(V2.copy(toe.position).applyQuaternion(QF)).applyQuaternion(QH).distanceTo(leg.position); };
      // gamba quasi tesa: prima si stacca il tallone, poi il ginocchio cede morbido senza arrivare a fine corsa
      if (aim(up) > full * 0.985 && f.s < 0) { let lo = up, hi = Math.max(up, 1.15 * smooth(0.3, 0.75, f.q)); for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (aim(m) > full * 0.985) lo = m; else hi = m; } aim(up = hi); }
      const l = V1.distanceTo(leg.position) / full; if (l > 0.975) V1.sub(leg.position).multiplyScalar((0.975 + 0.021 * (1 - Math.exp((0.975 - l) / 0.021))) / l).add(leg.position);
      V2.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)).applyQuaternion(QA); V2.y *= 0.5; V2.normalize().applyQuaternion(QH).multiplyScalar(0.3); V2.add(V3a.set(0, 0, 1).applyQuaternion(leg.quaternion)).normalize(); const th = limb(leg.position, V1, V2, a, b, 1, QB);
      // in volo comanda la registrazione; il calcolo riprende la gamba per l’appoggio, e sempre sui pendii
      const k = this.ik * (1 - this.free * smooth(0, 0.3, f.s) * smooth(1, 0.65, f.s) * clamp(1.3 - Math.abs(f.p.y - this.root.position.y) * 8, 0, 1));
      leg.quaternion.slerp(QB, k); shin.quaternion.slerp(QC.setFromAxisAngle(AX, th), k);
      QC.copy(hips.quaternion).multiply(leg.quaternion).multiply(shin.quaternion).invert().multiply(QF); ft.quaternion.slerp(QC, k); if (f.s < 0) toe.quaternion.slerp(QC.setFromAxisAngle(AX, -Math.max(0, up)), this.ik);
    }
  }
  /** Porta una mano su un punto del mondo (V1), gomito verso il basso e in fuori. */
  private reach(s: Side, k: number, back: number) {
    const C = this.b[`clav${s}`], arm = this.b[`arm${s}`], fore = this.b[`fore${s}`]; C.worldToLocal(V1); V3a.subVectors(arm.position, V1).normalize().multiplyScalar(back); V1.add(V3a); const th = limb(arm.position, V1, V4a.set(s === 'L' ? -0.5 : 0.5, 0.55, 0.65).normalize(), -fore.position.y, -this.b[`hand${s}`].position.y, -1, QB); arm.quaternion.slerp(QB, k); fore.quaternion.slerp(QC.setFromAxisAngle(AX, th), k);
  }
  /** Seconda mano sull’impugnatura. */
  private grip(at: number) { this.root.updateWorldMatrix(true, true); this.weapon!.localToWorld(V1.set(0, at, 0)); this.reach('L', this.two, 0.055); this.b.handL.quaternion.slerp(QA.setFromAxisAngle(AX, 0.3), this.two); }
  /** Quanto il petto è piegato in avanti rispetto alla verticale. */
  private pitch() { QA.copy(this.b.hips.quaternion).multiply(this.b.spine1.quaternion).multiply(this.b.spine2.quaternion).multiply(this.b.torso.quaternion); V1.set(0, 0, 1).applyQuaternion(QA); return Math.atan2(-V1.y, Math.hypot(V1.x, V1.z)); }
  /** Mantello: tre lembi a pendolo, spinti da velocità, curve, vento e urti. */
  private drape(dt: number, yaw: number) {
    const v = this.gait.v, s = Math.sin(yaw), c = Math.cos(yaw), fw = v.x * s + v.z * c, sd = v.x * c - v.z * s, g = U.wind.value, t = this.t, lie = this.fall, tx = this.pitch(), hx = 0, kn = this.pose === 'ginocchio' || this.pose === 'seduto' ? 0.3 : 0, n = Math.max(1, Math.ceil(dt / 0.02)), h = Math.min(dt / n, 0.03);
    const K = [60, 38, 26], C = [9, 6, 4.4], gust = Math.sin(t * 1.3) * 0.5 + Math.sin(t * 2.9 + 1) * 0.3; for (let i = 0; i < 3; i++) { const q = this.cloak[i], X = [0.05 - (tx + hx) * 0.85, 0.02, -0.02][i] + clamp(fw, -1, 6) * [0.085, 0.06, 0.03][i] + (0.03 + 0.05 * gust) * g + Math.sin(t * 6.1 + i * 1.7) * 0.012 * Math.max(0, fw) + kn * i * 0.5 - this.gait.acc * 0.006, Zt = -clamp(sd, -2, 2) * 0.06 - this.turn * 0.022 + Math.sin(t * 1.7 + i * 1.1) * 0.03 * g; for (let j = 0; j < n; j++) { q.vx += ((X * (1 - lie) - q.x) * K[i] - q.vx * C[i]) * h; q.vz += ((Zt * (1 - lie) - q.z) * K[i] - q.vz * C[i]) * h; q.x += q.vx * h; q.z += q.vz * h; } q.x = clamp(q.x, i ? -0.12 : -tx * 0.9 - 0.02, 1.1); q.z = clamp(q.z, -0.4, 0.4); this.b[`cape${i + 1}` as Bone].rotation.set(q.x, q.z * 0.7, q.z); }
  }
}
/** Quota dell’avampiede a riposo e tratto dell’animazione in cui la figura resta inginocchiata. */
const LEG = (x: Sex) => -['shinL', 'footL'].reduce((a, n) => a + BONES[x].find(b => b[0] === n)![2][1], 0), BALL = (x: Sex) => ['hips', 'legL', 'shinL', 'footL', 'toeL'].reduce((a, n) => a + BONES[x].find(b => b[0] === n)![2][1], 0), KNEEL: [number, number] = [0.45, 0.55], QI = new THREE.Quaternion();
/** Ombra di contatto: presente a ogni qualità, ancora i piedi al suolo. */
const BLOB = new THREE.PlaneGeometry(1, 1), blobMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ float r = dot(u, u); gl_FragColor = vec4(0., 0., 0., .5 * smoothstep(1., .05, r)); }' });

/** Creature senza scheletro umano: braccia del pozzo, lame sospese. */
const CREATURE = new Map<string, THREE.BufferGeometry>();
const rigid = (name: string, tint: string, mat: THREE.Material) => { const key = name + tint; let g = CREATURE.get(key); if (!g) { const k = new Kit().model(name, {}, tint); g = k.parts.matte[0]; CREATURE.set(key, g); } const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };
export class Creature {
  /** come nei personaggi: lo legge chi mostra lo scontro */ fallen: 'cade' | 'sbalzo' = 'cade';
  root = new THREE.Group(); segs: THREE.Group[] = []; t = Math.random() * 9; yaw = 0; speed = 0; pose: Pose = 'libero'; oneShot?: Character['oneShot']; rise = 0; private halo?: THREE.Mesh; talking = false; private s = skinMat(); private fx?: THREE.Mesh;
  constructor(public model: string) {
    void net; if (model === 'lama') { const g = new THREE.Mesh(weave('myros', LOOKS.myros, ['spadone'], false), this.s.m), s = new THREE.Group(); g.rotation.x = Math.PI; g.position.y = 0.6; g.castShadow = true; s.add(g); this.s.un.uGlow.value.set('#6fa6ff'); this.s.un.uHit.value = 0.35; s.position.y = 0.95; this.root.add(s); this.segs.push(s); return; }
    const lady = model === 'braccio_ladro', skin = lady ? '#d8c4b4' : ['#8f8a80', '#7d7a73', '#6f7570', '#a09484'][Math.floor(Math.random() * 4)], n = lady ? 5 : 6, L = lady ? 0.3 : 0.34; let par: THREE.Object3D = this.root; this.root.add(rigid('pozza_oscura', '#15161a', this.s.m));
    for (let i = 0; i < n; i++) { const g = new THREE.Group(), m = rigid('arto', i < 2 ? '#3a3b42' : skin, this.s.m), r = (1 - i * 0.095) * (lady ? 0.8 : 1); m.scale.set(r, L / 0.34, r); g.add(m); if (lady && i === n - 1) { const b = new Kit().torus(0.062, 0.014, '#b04a50', { at: [0, L * 0.7, 0], rot: [1.57, 0, 0], m: LAYER.tessuto }).tube([[0.06, L * 0.7, 0], [0.1, L * 0.5, 0.04], [0.08, L * 0.2, 0.08]], 0.011, '#b04a50'); g.add(b.build()); } g.position.y = i ? L : 0; par.add(g); par = g; this.segs.push(g); }
    const h = new THREE.Group(), m = rigid('mano_grande', skin, this.s.m); m.scale.set(lady ? 0.85 : 1, lady ? 1.25 : 1, 1); h.add(m); h.position.y = L; par.add(h); this.segs.push(h);
  }
  gaze?: THREE.Vector3; hold = 0;
  stow() { /* niente armi */ }
  draw() { /* niente armi */ }
  play(a: Anim, d = 0.7, hit?: () => void): Promise<void> { this.oneShot?.done?.(); if (a === 'colpito') this.s.un.uHit.value = 1; return new Promise(r => { this.oneShot = { a, c: CLIPS.colpito, t: 0, d, done: r, hit }; }); }
  face(x: number, z: number) { this.yaw = Math.atan2(x - this.root.position.x, z - this.root.position.z); }
  setGlow = Character.prototype.setGlow as unknown as (c?: string) => void;
  update(dt: number) {
    this.t += dt; const t = this.t; let dy = this.yaw - this.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.root.rotation.y += dy * Math.min(1, dt * 7);
    const o = this.oneShot; let k = 0, a: Anim | undefined; if (o) { o.t += dt; k = Math.min(1, o.t / o.d); a = o.a; if (k > 0.45 && !o.fired) { o.fired = true; o.hit?.(); } if (k >= 1) { this.oneShot = undefined; o.done?.(); } }
    const m = Math.sin(k * Math.PI), gone = this.pose === 'svanito' || this.pose === 'terra', blade = this.model === 'lama'; this.rise += ((gone ? 0 : 1) - this.rise) * Math.min(1, dt * (gone ? 1.8 : 3.2)); this.s.un.uHit.value = Math.max(blade ? 0.35 : 0, this.s.un.uHit.value - dt * 3); this.s.un.uDis.value = gone ? Math.max(0, 1 - this.rise * 1.25) : 0; this.root.visible = this.rise > 0.03;
    if (blade) { const s = this.segs[0]; s.position.y = (0.95 + Math.sin(t * 2.1) * 0.08) * (0.4 + 0.6 * this.rise); s.rotation.set((a === 'attacco' ? -1.9 * m : 0) + (gone ? 1.5 * (1 - this.rise) : 0), t * (a ? 0 : 0.4), Math.sin(t * 1.4) * 0.12 + (a === 'colpito' ? m * 0.9 : 0)); s.position.z = a === 'attacco' ? m * 0.55 : 0; return; }
    if (!gone) this.root.scale.setScalar(Math.max(0.02, this.rise));
    this.segs.forEach((g, i) => { const w = Math.sin(t * 1.5 + i * 0.75) * 0.13; g.rotation.x = (i === 0 ? 0.05 : 0.14) + w * 0.6 + (a === 'attacco' ? (k < 0.35 ? -0.28 * (k / 0.35) : 0.4 * m) : 0) - (a === 'colpito' ? 0.25 * m : 0) + (gone ? (1 - this.rise) * 0.35 : 0); g.rotation.z = Math.cos(t * 1.1 + i * 0.6) * 0.1; });
  }
}
export type Actor = Character | Creature;
export const makeActor = (model: string): Actor => (['braccio', 'braccio_ladro', 'lama'].includes(model) ? new Creature(model) : new Character(model));
