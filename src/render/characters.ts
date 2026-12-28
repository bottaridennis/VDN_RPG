import * as THREE from 'three';
import { Kit, net, type V3 } from './kit';
import { LAYER, bones as BONES, people, slots as SLOTS } from './arte';
import { U, surface } from './surface';

type Bone = 'hips' | 'torso' | 'head' | 'armL' | 'foreL' | 'handL' | 'armR' | 'foreR' | 'handR' | 'legL' | 'shinL' | 'footL' | 'legR' | 'shinR' | 'footR' | 'cape1' | 'cape2' | 'cape3';
export type Anim = 'attacco' | 'lancio' | 'colpito' | 'interagisci' | 'cadi' | 'alzati' | 'para';
export type Pose = 'libero' | 'guardia' | 'ginocchio' | 'seduto' | 'terra' | 'svanito';

interface Look {
  skin: string; hair: string; hairStyle: 'corti' | 'lunghi' | 'spettinati' | 'raccolti' | 'nessuno' | 'elmo' | 'cappello'; beard?: string; eyes: string; brow?: string;
  torso: string; trim: string; arms: string; hands: string; legs: string; boots: string; belt: string;
  armor?: boolean; worn?: boolean; robe?: string; tabard?: string; cape?: string; capeTrim?: string; hood?: string; pack?: boolean; glasses?: boolean; lens?: boolean; shawl?: string;
  weapon?: 'spada' | 'spadone' | 'bastone' | 'pugnale' | 'mazza' | 'bastone_pastore' | 'libro' | 'arco' | 'lancia'; height?: number; bulk?: number; ghost?: boolean; tatters?: boolean; ribbon?: boolean; /** fascia al braccio, croce sul petto, occhio coperto, maschera senza volto */ band?: string; cross?: string; patch?: boolean; blind?: boolean;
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
/** Dal ritratto ai moduli: quali pezzi scolpiti compongono questa figura. */
function outfit(model: string, k: Look): string[] {
  const fem = model === 'vala' || k.hairStyle === 'lunghi' || k.hairStyle === 'raccolti', child = (k.height ?? 1) < 0.7, grey = lum(k.hair) > 0.52, own = ['aldren', 'myros', 'vala', 'jhoren'].includes(model), seed = [...model].reduce((a, c) => a + c.charCodeAt(0), 0), m: string[] = [], old = grey && !own;
  if (model === 'portatore') m.push('elmo_chiuso'); else if (k.blind) m.push('maschera');
  else {
    m.push('testa_' + (own ? model : model === 'doppio' ? 'myros' : child ? 'bimba' : fem ? (old ? 'vecchia' : 'donna') : old ? 'vecchio' : seed % 3 === 0 ? 'aldren' : 'uomo'));
    if (k.hairStyle === 'elmo') m.push('elmo'); else m.push('capelli_' + (own ? model : model === 'doppio' ? 'myros' : k.hairStyle === 'cappello' ? 'corti' : k.hairStyle === 'corti' && seed % 2 ? 'aldren' : k.hairStyle)); if (k.hairStyle === 'cappello') m.push('cappello');
    if (k.beard) m.push(model === 'pastore' || model === 'vecchio' || model === 'serev' ? 'barba_lunga' : model === 'aldren' || (!old && seed % 2) ? 'barba_corta' : 'barba_piena');
  }
  if (k.glasses) m.push('occhiali'); if (k.lens) m.push('lenti'); if (k.patch) m.push('benda');
  const jacket = !k.armor && !fem && !k.robe && (k.pack || seed % 2 === 1 || model === 'viandante');
  if (k.armor) m.push(k.worn ? 'corazza_usata' : 'corazza', k.worn ? 'braccio_usato' : 'braccio_piastre', k.worn ? 'schinieri_usati' : 'schinieri');
  else { m.push(fem ? 'busto_donna' : jacket ? 'busto_giacca' : 'busto_camicia', k.robe && (model === 'vala' || !fem || k.cape) ? 'manica_larga' : 'manica', 'calzoni', child ? 'scarpe' : 'stivali'); if (!k.robe && !jacket) m.push('gonna_corta'); }
  m.push(k.hands === k.skin ? 'mani' : 'guanti', fem && !k.armor ? 'cintura_donna' : 'cintura'); if (model === 'aldren') m.push('cintura_doppia');
  if (k.robe) m.push(model === 'vala' ? 'gonna_vala' : 'gonna_lunga'); if (model === 'myros') m.push('gonna_piastre'); else if (k.tabard) m.push('sopravveste'); if (k.cross) m.push('croce'); if (k.band) m.push('fascia'); if (model === 'fornaia' || model === 'ilenne') m.push('grembiule'); if (k.shawl) m.push('scialle'); if (k.pack) m.push('zaino');
  if (['pastore', 'viandante', 'messaggero', 'edran', 'rilevatrice'].includes(model)) m.push('borsa');
  if (k.cape) m.push(model === 'vala' ? 'mantello_vala' : model === 'aldren' || k.tatters ? 'mantello_lacero' : 'mantello', model === 'vala' ? 'mantella_vala' : model === 'aldren' ? 'mantella_corta' : k.hood ? 'mantella' : 'cappuccio_mantello', ...(k.hood ? ['cappuccio_giu'] : [])); else if (k.hood) m.push('mantella', 'cappuccio_giu');
  return m;
}
/** Tinta e materiale di ogni pezzo secondo l’aspetto del personaggio. */
function dye(model: string, k: Look, mod: string): Record<string, [string, number]> {
  const L = LAYER, plate = k.armor && !['croce', 'fascia', 'sopravveste'].includes(mod), cloth = L.tessuto, steel = model === 'portatore' ? '#8d9a94' : model === 'doppio' ? '#4a4f5e' : '#c9d0d6', gold = k.capeTrim ?? (model === 'vala' ? k.trim : k.cape ?? k.trim);
  const sk = new THREE.Color(k.skin).lerp(new THREE.Color('#d8c4b4'), 0.2).getStyle(); return { pelle: [sk, L.pelle], capelli: [k.hair, L.liscio], barba: [k.beard ?? k.hair, L.liscio], occhio: [model === 'doppio' ? '#050505' : '#e6ddd0', L.liscio], iride: [k.eyes, L.liscio], busto: [k.torso, plate ? L.metallo : cloth], finitura: mod === 'croce' ? [k.cross ?? '#a02c2c', cloth] : mod === 'fascia' ? [k.band ?? k.trim, cloth] : mod === 'zaino' ? ['#8c7446', cloth] : [k.trim, plate ? L.metallo : cloth], braccia: [k.arms, plate && !k.worn ? L.metallo : cloth], mani: [k.hands === k.skin ? sk : k.hands, k.hands === k.skin ? L.pelle : L.cuoio], gambe: [k.legs, cloth], stivali: [k.boots, L.cuoio], cintura: [k.belt, L.cuoio], veste: [k.robe ?? k.torso, cloth], sopravveste: [k.tabard ?? k.torso, cloth], mantello: [k.cape ?? '#333', cloth], bordo: [gold, cloth], cappuccio: [k.hood ?? k.cape ?? '#333', cloth], scialle: [k.shawl ?? k.trim, cloth], acciaio: mod === 'elmo' ? ['#8a8982', L.metallo] : [steel, L.metallo], ottone: [mod === 'lenti' ? '#c9a45e' : '#a8854a', L.metallo], scuro: ['#1c1815', mod === 'occhiali' ? L.metallo : cloth], legno: ['#7a5636', L.legno], cuoio: [mod === 'zaino' ? '#6d5530' : mod === 'cappello' ? '#665840' : '#5a4030', L.cuoio], chiaro: ['#d8cfb8', cloth], luce: ['#8fc8ff', L.luce], camicia: ['#cbbf9e', cloth] };
}
const enc = (x: number) => Math.min(255, Math.sqrt(Math.max(0, x) / 1.4) * 255), geoCache = new Map<string, THREE.BufferGeometry>();
/** Fonde i moduli in una sola rete con pelle: una chiamata di disegno per personaggio. */
function weave(model: string, k: Look, mods: string[], lod: boolean): THREE.BufferGeometry {
  const key = model + mods.join() + lod, hit = geoCache.get(key); if (hit) return hit; const ns = mods.map(m => people.get(lod ? m + '_b' : m) ?? (() => { throw new Error('Modulo mancante: ' + m); })()), n = ns.reduce((a, q) => a + q.pos.length / 3, 0), t = ns.reduce((a, q) => a + q.idx.length, 0);
  const pos = new Float32Array(n * 3), aP = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), S = new Uint8Array(n * 4), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), I = new Uint32Array(t); let o = 0, io = 0; const c = new THREE.Color();
  ns.forEach((q, mi) => {
    const d = dye(model, k, mods[mi]), tab = SLOTS.map(s => { const [h, l] = d[s]; c.set(h); return [c.r * 1.6, c.g * 1.6, c.b * 1.6, l]; }), m = q.pos.length / 3; pos.set(q.pos, o * 3); J.set(q.J!, o * 4); W.set(q.W!, o * 4);
    for (let i = 0; i < m; i++) { const s = tab[q.q[i]], j = (o + i) * 4; for (let a = 0; a < 3; a++) { aP[(o + i) * 3 + a] = q.pos[i * 3 + a] * 1.55 + mi * 0.37; N[j + a] = q.nor[i * 3 + a]; C[j + a] = enc(q.col[i * 3 + a] / 255 * s[a]); } C[j + 3] = 255; S[j] = s[3]; if (s[3] === LAYER.luce) S[j + 2] = 255; }
    for (let i = 0; i < q.idx.length; i++) I[io + i] = q.idx[i] + o; o += m; io += q.idx.length;
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aP', new THREE.BufferAttribute(aP, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.6); geoCache.set(key, g); return g;
}
const skinMat = () => { const un = { uDis: { value: 0 }, uHit: { value: 0 }, uGlow: { value: new THREE.Color('#9fd0ff') } }; return { un, m: surface({ skin: true, extra: un }, { side: THREE.DoubleSide }) }; };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TIMES: Record<Anim, number> = { attacco: 0.75, lancio: 1.0, colpito: 0.45, interagisci: 0.9, cadi: 0.8, alzati: 0.7, para: 0.5 };
/** Figura scolpita con pelle continua sullo scheletro; le pose si fondono con molle smorzate, i vestiti seguono in ritardo. */
const QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QC = new THREE.Quaternion();
export class Character {
  root = new THREE.Group(); body = new THREE.Group(); b = {} as Record<Bone, THREE.Bone>; hand!: THREE.Group; off!: THREE.Group; weapon?: THREE.Group; un: ReturnType<typeof skinMat>['un']; mat: THREE.Material;
  pose: Pose = 'libero'; speed = 0; t = Math.random() * 10; phase = 0; look: Look; oneShot?: { a: Anim; t: number; d: number; done?: () => void; hit?: () => void; fired?: boolean };
  target = { x: 0, z: 0 }; yaw = 0; tint = 0; talking = false; dissolve = 0; private cur: Partial<Record<Bone, V3>> = {}; private vel: Partial<Record<Bone, V3>> = {}; private lift = 0; private prevYaw = 0; private halo?: THREE.Mesh; private blob: THREE.Mesh; opacity = 1; private gait = 0; private far!: THREE.SkinnedMesh; private near?: THREE.SkinnedMesh;

  constructor(public model: string) {
    const k = this.look = LOOKS[model] ?? LOOKS.guardia, s = skinMat(); this.un = s.un; this.mat = s.m; this.root.add(this.body);
    const list = BONES.map(([n, , at]) => { const b = new THREE.Bone(); b.name = n; b.rotation.order = 'YXZ'; b.position.set(...at); this.b[n as Bone] = b; return b; }); BONES.forEach(([n, par, at], i) => { if (!par) { this.body.add(list[i]); return; } const p = BONES.find(q => q[0] === par)![2]; list[i].position.set(at[0] - p[0], at[1] - p[1], at[2] - p[2]); this.b[par as Bone].add(list[i]); void n; });
    this.body.updateWorldMatrix(true, true); this.far = this.shape(new THREE.Skeleton(list), true);
    for (const q of ['L', 'R'] as const) { const h = new THREE.Group(); h.position.set(q === 'L' ? -0.016 : -0.016, -0.066, 0.004); this.b[`hand${q}`].add(h); if (q === 'L') this.off = h; else { h.position.x = 0.016; this.hand = h; } }
    this.arm(); const kh = (k.height ?? 1) * 0.965, kb = Math.pow(k.bulk ?? 1, 0.8); this.body.scale.set(kh * kb, kh, kh * kb); if (kh < 0.7) this.b.head.scale.setScalar(1.32); else this.b.head.scale.setScalar(1.09);
    this.blob = new THREE.Mesh(BLOB, blobMat); this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.03; this.blob.scale.setScalar(0.62 * kb); this.blob.renderOrder = 1; this.root.add(this.blob);
  }
  /** Rete del corpo con volume di ingombro fisso: fuori campo non viene disegnata, né nella scena né nelle ombre. */
  private shape(sk: THREE.Skeleton, lod: boolean) { const m = new THREE.SkinnedMesh(weave(this.model, this.look, outfit(this.model, this.look), lod), this.mat); this.body.add(m); m.bind(sk, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.9); m.name = 'corpo'; return m; }
  /** Da vicino (dialoghi, inquadrature strette) la rete piena; da lontano quella alleggerita. */
  private detail() { const d = quality.lod ? 1e9 : this.root.position.distanceTo(U.eye.value), near = d < (this.near?.visible ? 13 : 12); if (near && !this.near) this.near = this.shape(this.far.skeleton, false); this.far.visible = !near; if (this.near) this.near.visible = near; }
  private piece(mod: string) { const q = new THREE.Mesh(weave(this.model, this.look, [mod], false), this.mat); q.castShadow = q.receiveShadow = true; const g = new THREE.Group(); g.add(q); return g; }
  private arm() {
    const k = this.look; if (k.weapon) { this.weapon = this.piece(k.weapon); if (k.weapon === 'libro') { this.off.add(this.weapon); this.weapon.position.set(-0.02, -0.02, 0.06); this.weapon.rotation.set(1.25, 0, 0.2); } else this.hand.add(this.weapon); this.stow(); }
    if (this.model === 'jhoren') { const c = new Kit(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; c.tube([[Math.cos(a) * 0.055, -0.07, Math.sin(a) * 0.055], [Math.cos(a) * 0.058, 0.04, Math.sin(a) * 0.058], [Math.cos(a) * 0.03, 0.09, Math.sin(a) * 0.03], [0, 0.105, 0]], 0.0035, '#b08a48', 'metal', 5); } c.cyl(0.06, 0.063, 0.014, '#8a6a34', { at: [0, -0.075, 0] }, 'metal', 14).torus(0.057, 0.004, '#b08a48', { at: [0, 0.03, 0], rot: [1.571, 0, 0] }, 'metal').torus(0.018, 0.004, '#b08a48', { at: [0, 0.122, 0] }, 'metal'); const g = c.build(); g.position.set(0.2, 0.04, -0.2); g.name = 'gabbia'; this.b.torso.add(g); }
    if (this.model === 'aldren') { const c = new Kit().ico(0.055, '#b5a68a', { at: [0, -0.02, 0], s: [1, 1.15, 0.9], m: LAYER.tessuto }).cyl(0.03, 0.016, 0.045, '#a39377', { at: [0, 0.05, 0], m: LAYER.tessuto }); const g = c.build(); g.position.set(0.17, 0.02, 0.1); g.name = 'sacchetto'; g.visible = false; this.b.hips.add(g); }
  }
  /** Arma al fianco, sulla schiena o in pugno. */
  stow(out = false) {
    const w = this.weapon, k = this.look.weapon; if (!w || k === 'libro') return; if (STAFF.has(k!)) { w.position.set(0, 0, 0); w.rotation.set(0, 0, 0); return; }
    if (out || this.model === 'portatore') { this.hand.add(w); w.position.set(0, 0, 0.004); w.rotation.set(1.35, 0, 0); }
    else if (k === 'spadone') { this.b.torso.add(w); w.position.set(0.17, 0.4, this.look.cape ? -0.21 : -0.16); w.rotation.set(0.04, 0, Math.PI - 0.5); }
    else { this.b.hips.add(w); w.position.set(0.205, 0.09, 0.03); w.rotation.set(Math.PI + 0.5, 0, 0.1); }
  }
  play(a: Anim, d = TIMES[a], hit?: () => void): Promise<void> { this.oneShot?.done?.(); if (a === 'colpito') this.un.uHit.value = 1; return new Promise(r => { this.oneShot = { a, t: 0, d, done: r, hit }; }); }
  face(x: number, z: number) { this.yaw = Math.atan2(x - this.root.position.x, z - this.root.position.z); }
  setGlow(color?: string) {
    if (!color) { if (this.halo) this.halo.visible = false; return; }
    if (!this.halo) { this.halo = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.47, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); this.halo.rotation.x = -Math.PI / 2; this.halo.position.y = 0.05; this.root.add(this.halo); }
    this.halo.visible = true; (this.halo.material as THREE.MeshBasicMaterial).color.set(color).multiplyScalar(1.7);
  }
  update(dt: number) {
    this.detail(); this.t += dt; const t = this.t, v = this.speed, W = this.look.weapon, staff = STAFF.has(W!), book = W === 'libro';
    let dy = this.yaw - this.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.root.rotation.y += dy * Math.min(1, dt * 10);
    const turn = (this.root.rotation.y - this.prevYaw) / Math.max(dt, 0.001); this.prevYaw = this.root.rotation.y; this.gait += ((v > 0.05 ? Math.min(1, v / 1.4) : 0) - this.gait) * Math.min(1, dt * 9); this.phase += dt * (3.3 + v * 2.05) * (v > 0.05 ? 1 : this.gait > 0.05 ? 0.6 : 0);
    const P: Partial<Record<Bone, V3>> = {}, set = (b: Bone, x: number, y = 0, z = 0) => { P[b] = [x, y, z]; }, add = (b: Bone, x: number, y = 0, z = 0) => { const q = P[b] ??= [0, 0, 0]; q[0] += x; q[1] += y; q[2] += z; };
    const br = Math.sin(t * 1.7) * 0.02, robe = this.look.robe ? 0.55 : 1, w = this.gait, run = smooth(2, 4, v), shift = Math.sin(t * 0.37 + this.look.skin.length) * 0.5 + 0.5; let lift = 0, sideways = 0;
    // riposo: respiro, peso che passa da una gamba all’altra, sguardo
    set('hips', 0, 0, (shift - 0.5) * 0.05); set('torso', 0.015 + br, Math.sin(t * 0.6) * 0.03, -(shift - 0.5) * 0.05); set('head', -br + (this.talking ? Math.sin(t * 5.3) * 0.05 : 0), Math.sin(t * 0.43) * 0.18, this.talking ? Math.sin(t * 3.1) * 0.03 : 0);
    set('armL', 0.04 + br, 0, 0.1); set('armR', 0.04 - br, 0, -0.1); set('foreL', -0.2); set('foreR', -0.2); set('handL', 0, 0, 0.05); set('handR', 0, 0, -0.05); set('legL', -0.03 * shift, 0.08, 0.045); set('legR', -0.03 * (1 - shift), -0.08, -0.045); set('shinL', 0.03 + 0.08 * shift); set('shinR', 0.03 + 0.08 * (1 - shift));
    if (this.model === 'jhoren') { set('armL', -0.42, 0, 0.2); set('foreL', -2.0, 0.1, -0.5); set('armR', -0.42, 0, -0.2); set('foreR', -2.0, -0.1, 0.5); set('head', 0.04 + br, Math.sin(t * 0.9) * 0.26, 0); }
    if (staff) { set('armR', -0.5, 0, -0.2); set('foreR', -0.8, 0, 0); }
    if (book) { set('armL', -0.5, 0, 0.1); set('foreL', -1.2, -0.2, 0); set('armR', -0.5, 0, -0.1); set('foreR', -1.25 + Math.sin(t * 6) * 0.04, 0.5, 0); set('head', 0.25, Math.sin(t * 0.4) * 0.2, 0); }
    if (this.talking && !staff && !book) { set('foreR', -1.0 + Math.sin(t * 2.6) * 0.35, 0.25, 0); set('armR', -0.3 + Math.sin(t * 1.9) * 0.08, 0, -0.18); set('handR', Math.sin(t * 2.6 + 1) * 0.3, 0.4, 0); }
    if (this.pose === 'guardia') { set('hips', 0, -0.35, 0); set('torso', 0.13 + br, 0.12, 0); set('head', -0.08, 0.2, 0); set('legL', -0.45, 0.3, 0.06); set('shinL', 0.52); set('legR', 0.24, -0.25, -0.1); set('shinR', 0.34); lift = -0.05 + Math.sin(t * 2.2) * 0.006; if (!staff && !book) { set('armR', -0.75 + br, 0, -0.22); set('foreR', -0.95); set('armL', -0.6 - br, 0, 0.2); set('foreL', -1.15); } }
    if (w > 0.02 && this.pose !== 'terra') {
      const s = Math.sin(this.phase), c = Math.cos(this.phase), A = (0.44 + run * 0.36) * w * robe, sw = (q: number) => Math.max(0, q); lift = Math.abs(c) * 0.03 * w - 0.022 * w - run * 0.02;
      set('legL', s * A - run * 0.1, 0, 0.02); set('legR', -s * A - run * 0.1, 0, -0.02); set('shinL', sw(-c) * (0.72 + run * 0.75) * w * robe + 0.06 + run * 0.12); set('shinR', sw(c) * (0.72 + run * 0.75) * w * robe + 0.06 + run * 0.12);
      set('hips', 0.02 * w, s * 0.1 * w, c * 0.035 * w); set('torso', 0.05 * w + run * 0.2, -s * 0.16 * w, -c * 0.03 * w); set('head', -0.05 * w - run * 0.14, s * 0.07, 0);
      if (this.model !== 'jhoren') { set('armL', -s * A * 0.9, 0, 0.1); set('foreL', -0.28 - run * 0.95 - sw(s) * 0.25); }
      if (staff) { set('armR', -0.5 + s * 0.25 * w, 0, -0.2); set('foreR', -0.75 - s * 0.15 * w); } else if (this.model !== 'jhoren') { set('armR', s * A * 0.9, 0, -0.1); set('foreR', -0.28 - run * 0.95 - sw(-s) * 0.25); }
    }
    if (this.pose === 'ginocchio') { lift = -0.3; set('hips', 0); set('legL', -1.5, 0, 0.05); set('shinL', 1.5); set('legR', -0.05, 0, -0.05); set('shinR', 1.62); set('torso', 0.28 + br, 0, 0); set('head', 0.42, 0, 0); set('armR', -0.5, 0, -0.1); set('foreR', -0.5); set('armL', -0.7, 0, 0.12); set('foreL', -0.5); }
    if (this.pose === 'seduto') { lift = -0.32; set('hips', 0); set('legL', -1.5, 0, 0.12); set('shinL', 1.3); set('legR', -1.4, 0, -0.14); set('shinR', 1.15); set('torso', 0.12 + br, 0, 0); set('armL', -0.6, 0, 0.12); set('foreL', -0.7); set('armR', -0.6, 0, -0.12); set('foreR', -0.7); }
    if (this.pose === 'terra') { lift = 0.06; sideways = 1; set('hips', 0, 0.25, 0); set('torso', -0.05, 0.2, 0.1); set('armR', 0.12, 0, -0.75); set('foreR', -0.12); set('armL', 0.1, 0, 0.5); set('foreL', -0.25); set('legL', -0.45, 0, 0.12); set('shinL', 0.8); set('legR', 0.05, 0, -0.1); set('shinR', 0.15); set('head', 0.1, 0.5, 0.15); }
    // azioni: caricamento, colpo, recupero
    const o = this.oneShot;
    if (o) {
      o.t += dt; const k = Math.min(1, o.t / o.d); if (k > 0.45 && !o.fired) { o.fired = true; o.hit?.(); }
      const up = smooth(0, 0.36, k), dn = smooth(0.36, 0.5, k), m = 1 - smooth(0.62, 1, k), bell = Math.sin(k * Math.PI);
      if (o.a === 'attacco') {
        add('legL', -0.45 * dn * m); add('shinL', 0.2 * dn * m); add('legR', 0.25 * dn * m); lift -= 0.05 * dn * m;
        if (W === 'lancia' || W === 'pugnale') { set('hips', 0, (0.5 * up - 0.75 * dn) * m, 0); set('torso', 0.12 + 0.22 * dn * m, (0.55 * up - 1.0 * dn) * m, 0); set('armR', (0.55 * up - 1.95 * dn) * m - 0.3, 0, -0.2); set('foreR', -1.5 * up * m + 1.3 * dn * m - 0.2); set('armL', -0.9 * up * m, 0, 0.25); set('foreL', -0.9 * m); }
        else if (W === 'arco') { set('torso', 0, -1.1 * up * m, 0); set('head', 0, 1.0 * up * m, 0); set('armR', -1.5 * up * m, 0, -0.1); set('foreR', -0.1); set('armL', -1.35 * up * m, 0, 0.6 * m); set('foreL', -1.9 * (up - dn * 0.4) * m); }
        else { set('hips', 0.05 * dn * m, (-0.45 * up + 0.85 * dn) * m, 0); set('torso', (-0.12 * up + 0.42 * dn) * m, (-0.6 * up + 1.15 * dn) * m, (0.12 * up - 0.2 * dn) * m); set('head', -0.05, (0.7 * up - 1.0 * dn) * m, 0); set('armR', (-2.6 * up + 1.75 * dn) * m - 0.1, (0.2 * up - 0.5 * dn) * m, (-0.5 * up + 0.35 * dn) * m); set('foreR', (-1.25 * up + 1.1 * dn) * m - 0.1); set('handR', (-0.4 * up + 0.75 * dn) * m); if (W === 'spadone') { set('armL', (-2.3 * up + 1.35 * dn) * m, 0, (0.1 * up + 0.35 * dn) * m); set('foreL', (-1.3 * up + 0.7 * dn) * m); } else { set('armL', (-0.7 * up + 1.1 * dn) * m, 0, 0.35 * m); set('foreL', -0.9 * m); } }
      }
      if (o.a === 'lancio') { const c = smooth(0, 0.4, k) * m, r = dn * m; set('armL', -1.0 * c - 0.75 * r, 0, 0.45 * c - 0.3 * r); set('foreL', -1.6 * c + 1.4 * r); set('handL', -0.9 * r); set('armR', -1.5 * c, 0, -0.5 * c); set('foreR', -0.7 * c); set('torso', (-0.16 * c + 0.3 * r), 0.25 * c - 0.4 * r, 0); set('head', -0.15 * c + 0.05 * r); lift += 0.035 * c; }
      if (o.a === 'para') { set('hips', 0, 0.4 * bell, 0); set('torso', -0.08 * bell, 0.5 * bell, 0); set('armR', -1.55 * bell, 0, 0.5 * bell); set('foreR', -1.35 * bell); set('armL', -1.1 * bell, 0, 0); set('foreL', -1.4 * bell); add('legR', 0.25 * bell); lift -= 0.06 * bell; }
      if (o.a === 'colpito') { const q = smooth(0, 0.18, k) * (1 - smooth(0.3, 1, k)); add('hips', -0.1 * q); set('torso', -0.42 * q, 0.35 * q, 0.1 * q); set('head', -0.35 * q, 0.3 * q, 0); set('armL', -0.5 * q, 0, 0.7 * q); set('armR', -0.4 * q, 0, -0.7 * q); add('legR', 0.4 * q); add('shinR', 0.2 * q); }
      if (o.a === 'interagisci') { set('hips', 0.1 * bell); set('torso', 0.36 * bell, -0.15 * bell, 0); set('armR', -1.35 * bell, 0, -0.05); set('foreR', -0.3 * bell - 0.1); set('head', 0.22 * bell); }
      if (o.a === 'cadi') { const q = smooth(0, 0.5, k) * (1 - smooth(0.5, 1, k)); add('shinL', 0.9 * q); add('shinR', 0.7 * q); add('torso', 0.5 * q); }
      if (o.a === 'alzati') { const q = 1 - smooth(0, 1, k); lift = -0.36 * q; set('torso', 0.5 * q); set('legL', -1.2 * q); set('shinL', 1.5 * q); set('shinR', 1.5 * q); }
      if (k >= 1) { this.oneShot = undefined; o.done?.(); }
    }
    for (const s of ['L', 'R'] as const) P[`foot${s}`] = this.pose === 'terra' ? [0.4, 0, 0] : [-((P[`leg${s}`]?.[0] ?? 0) + (P[`shin${s}`]?.[0] ?? 0)) * (this.pose === 'ginocchio' && s === 'R' ? -0.4 : 0.72), 0, 0];
    // molla smorzata: passaggi morbidi con un filo di inerzia
    const f = o ? 26 : 13, h = Math.min(dt, 0.033), steps = Math.max(1, Math.ceil(dt / 0.033));
    for (const n in this.b) { if (n.startsWith('cape')) continue; const q = P[n as Bone] ?? [0, 0, 0], c = (this.cur[n as Bone] ??= [...q]), u = (this.vel[n as Bone] ??= [0, 0, 0]); for (let s = 0; s < steps; s++) for (let i = 0; i < 3; i++) { u[i] += ((q[i] - c[i]) * f * f - u[i] * 2 * f * 0.86) * h; u[i] = Math.max(-40, Math.min(40, u[i])); c[i] += u[i] * h; } this.b[n as Bone].rotation.set(c[0], c[1], c[2]); }
    if (this.weapon && staff && this.pose !== 'terra') { const g = this.weapon; g.parent!.updateWorldMatrix(true, false); g.parent!.getWorldQuaternion(QA).invert(); this.root.getWorldQuaternion(QB); const a = o?.a === 'attacco' ? smooth(0, 0.36, o.t / o.d) * (1 - smooth(0.62, 1, o.t / o.d)) : 0; g.quaternion.copy(QA.multiply(QB.multiply(QC.setFromEuler(new THREE.Euler(W === 'lancia' ? 1.45 * a : W === 'arco' ? 0 : 1.1 * a + 0.05 + Math.min(0.2, v * 0.04), 0, 0))))); }
    const e = Math.min(1, dt * (o ? 20 : 11)); this.lift += (lift - this.lift) * e; this.body.position.y = this.lift + (sideways ? 0.02 : 0); this.body.rotation.x += ((sideways ? -1.5 : 0) - this.body.rotation.x) * Math.min(1, dt * 6);
    if (this.look.cape) { const g = U.wind.value, sw = Math.sin(t * 1.9) * 0.035 * (0.5 + g), d = Math.min(0.8, v * 0.16) + (this.pose === 'terra' ? -0.1 : 0), tw = Math.max(-0.35, Math.min(0.35, -turn * 0.035)), kn = this.pose === 'ginocchio' ? 0.35 : 0, fl = (q: number) => Math.sin(t * 5.2 + q) * (0.02 * g + 0.028 * v); this.b.cape1.rotation.set(0.05 + d * 0.6 + sw - (this.cur.torso?.[0] ?? 0) * 0.8 + 0.08 * g, tw, sw * 0.5); this.b.cape2.rotation.set(0.02 + d * 0.32 + sw * 1.4 + fl(1.4) + kn * 0.5, tw * 0.9, fl(2.5) * 0.7); this.b.cape3.rotation.set(-0.02 - d * 0.12 + sw * 1.7 + fl(0) * 1.6 + kn, tw * 0.8, fl(0.7)); }
    this.un.uHit.value = Math.max(0, this.un.uHit.value - dt * 3.4); this.dissolve = Math.max(0, Math.min(1, this.dissolve + (this.pose === 'svanito' ? dt / 1.1 : -dt / 0.7))); this.un.uDis.value = this.dissolve; this.body.visible = this.dissolve < 0.995; this.blob.visible = this.dissolve < 0.4;
    if (this.halo?.visible) (this.halo.material as THREE.MeshBasicMaterial).opacity = 0.65 + Math.sin(t * 4) * 0.2;
  }
}
/** Ombra di contatto: presente a ogni qualità, ancora i piedi al suolo. */
const BLOB = new THREE.PlaneGeometry(1, 1), blobMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ float r = dot(u, u); gl_FragColor = vec4(0., 0., 0., .5 * smoothstep(1., .05, r)); }' });

/** Creature senza scheletro umano: braccia del pozzo, lame sospese. */
const CREATURE = new Map<string, THREE.BufferGeometry>();
const rigid = (name: string, tint: string, mat: THREE.Material) => { const key = name + tint; let g = CREATURE.get(key); if (!g) { const k = new Kit().model(name, {}, tint); g = k.parts.matte[0]; CREATURE.set(key, g); } const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };
export class Creature {
  root = new THREE.Group(); segs: THREE.Group[] = []; t = Math.random() * 9; yaw = 0; speed = 0; pose: Pose = 'libero'; oneShot?: Character['oneShot']; rise = 0; private halo?: THREE.Mesh; talking = false; private s = skinMat(); private fx?: THREE.Mesh;
  constructor(public model: string) {
    void net; if (model === 'lama') { const g = new THREE.Mesh(weave('myros', LOOKS.myros, ['spadone'], false), this.s.m), s = new THREE.Group(); g.rotation.x = Math.PI; g.position.y = 0.6; g.castShadow = true; s.add(g); this.s.un.uGlow.value.set('#6fa6ff'); this.s.un.uHit.value = 0.35; s.position.y = 0.95; this.root.add(s); this.segs.push(s); return; }
    const lady = model === 'braccio_ladro', skin = lady ? '#d8c4b4' : ['#8f8a80', '#7d7a73', '#6f7570', '#a09484'][Math.floor(Math.random() * 4)], n = lady ? 5 : 6, L = lady ? 0.3 : 0.34; let par: THREE.Object3D = this.root; this.root.add(rigid('pozza_oscura', '#15161a', this.s.m));
    for (let i = 0; i < n; i++) { const g = new THREE.Group(), m = rigid('arto', i < 2 ? '#3a3b42' : skin, this.s.m), r = (1 - i * 0.095) * (lady ? 0.8 : 1); m.scale.set(r, L / 0.34, r); g.add(m); if (lady && i === n - 1) { const b = new Kit().torus(0.062, 0.014, '#b04a50', { at: [0, L * 0.7, 0], rot: [1.57, 0, 0], m: LAYER.tessuto }).tube([[0.06, L * 0.7, 0], [0.1, L * 0.5, 0.04], [0.08, L * 0.2, 0.08]], 0.011, '#b04a50'); g.add(b.build()); } g.position.y = i ? L : 0; par.add(g); par = g; this.segs.push(g); }
    const h = new THREE.Group(), m = rigid('mano_grande', skin, this.s.m); m.scale.set(lady ? 0.85 : 1, lady ? 1.25 : 1, 1); h.add(m); h.position.y = L; par.add(h); this.segs.push(h);
  }
  stow() { /* niente armi */ }
  play(a: Anim, d = 0.7, hit?: () => void): Promise<void> { this.oneShot?.done?.(); if (a === 'colpito') this.s.un.uHit.value = 1; return new Promise(r => { this.oneShot = { a, t: 0, d, done: r, hit }; }); }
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
