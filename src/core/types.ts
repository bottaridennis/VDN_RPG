import type { RngState } from './rng';

export type HeroId = 'aldren' | 'myros' | 'vala' | 'jhoren';
export const HEROES: HeroId[] = ['aldren', 'myros', 'vala', 'jhoren'];
export type Ability = 'for' | 'des' | 'cos' | 'int' | 'sag' | 'car';
export type Skill =
  | 'acrobazia' | 'addestrare' | 'arcano' | 'atletica' | 'furtivita' | 'indagare' | 'inganno' | 'intimidire'
  | 'intrattenere' | 'intuizione' | 'medicina' | 'natura' | 'percezione' | 'persuasione' | 'rapidita'
  | 'religione' | 'sopravvivenza' | 'storia';

export interface HeroDef {
  id: HeroId; name: string; epithet: string; className: string; subclass: string; level: number;
  abilities: Record<Ability, number>; hp: number; ac: number; speed: number; hitDie: number;
  saves: Ability[]; skills: Skill[]; expertise: Skill[]; jackOfAllTrades?: boolean;
  saveBonus?: Partial<Record<Ability, number>>;
  spellAbility?: Ability; slots: number[]; cantrips: string[]; spells: string[]; features: string[];
  resources: Record<string, { max: number; recover: 'breve' | 'lungo'; label: string }>;
  attacks: string[]; bio: string; portrait: string; color: string;
}

export interface HeroState {
  id: HeroId; level: number; hp: number; maxHp: number; tempHp: number;
  slots: number[]; resources: Record<string, number>; hitDice: number;
  status: 'presente' | 'separato' | 'morto' | 'perduto' | 'prigioniero' | 'custode';
  effects: string[]; portent: number[];
}

export interface MemoryState { id: string; owner: HeroId; state: 'vivo' | 'alterato' | 'sacrificato'; source: string; cost: string }
export interface WitnessState { id: string; consent: boolean; copies: number; keeper: string; verified: boolean; lost: boolean }
export interface RollEntry {
  id: number; event: string; actor: string; kind: string; dice: number[]; sides: number; mode: 'normale' | 'vantaggio' | 'svantaggio';
  mod: number; total: number; dc?: number; success?: boolean; substitution?: string; extra?: string; effect?: string;
}
export interface OutcomeEntry { node: string; choice: string; label: string; chapter: number; result?: 'successo' | 'fallimento'; time: number }
export type FactionId = 'ordine' | 'accademia' | 'reggente' | 'principe' | 'corona' | 'civili';

export interface GameState {
  version: number; seed: string; rng: RngState; playSeconds: number;
  time: number; chapter: number;
  map: string; pos: { x: number; z: number; rot: number }; leader: HeroId; party: HeroId[];
  heroes: Record<HeroId, HeroState>;
  relations: Record<string, number>;
  flags: Record<string, boolean | number>;
  clues: string[]; items: Record<string, number>;
  witnesses: Record<string, WitnessState>;
  memories: Record<string, MemoryState>;
  heart: { location: HeartLocation; note: string };
  factions: Record<FactionId, { rep: number; susp: number }>;
  resonance: number;
  quests: Record<string, string>;
  npc: Record<string, string>;
  consumed: Record<string, true>;
  rolls: RollEntry[]; history: OutcomeEntry[]; rollCounter: number;
  ending?: string;
}
export type HeartLocation = 'sala_cuore' | 'aldren' | 'gabbia_jhoren' | 'pozzo' | 'corona' | 'myros' | 'vala' | 'vaeron';
export const HEART_LOCATIONS: HeartLocation[] = ['sala_cuore', 'aldren', 'gabbia_jhoren', 'pozzo', 'corona', 'myros', 'vala', 'vaeron'];
/** Luoghi in cui il Cuore viaggia con il gruppo. */
export const HEART_CARRIED: HeartLocation[] = ['aldren', 'gabbia_jhoren', 'vala', 'myros'];

/* --- grafo narrativo --- */
export type Cond = string | { any: Cond[] } | { all: Cond[] } | { not: Cond };
export interface CheckDef {
  actor: HeroId | 'leader'; skill?: Skill; save?: Ability; ability?: Ability; dc: number;
  adv?: Cond; advWhy?: string; dis?: Cond; disWhy?: string; dcMod?: { if: Cond; delta: number; why: string }[];
}
export interface Branch { effects?: string[]; next?: string; text?: string }
export interface ChoiceDef {
  id: string; label: string; actor?: HeroId; requires?: Cond[]; /** più requisiti, ciascuno col suo motivo */ needs?: { if: Cond[]; why: string }[]; showIf?: Cond[]; locked?: string;
  check?: CheckDef; effects?: string[]; next?: string; success?: Branch; failure?: Branch; repeat?: boolean; cost?: string;
}
export interface LineDef { who?: string; text: string; if?: Cond[] }
export interface NodeDef {
  id: string; chapter?: number; cam?: string; art?: string; requires?: Cond[];
  onEnter?: string[]; lines: LineDef[]; choices?: ChoiceDef[]; next?: string;
  /** instradamento condizionale senza input del giocatore: vale il primo ramo vero */
  route?: { if?: Cond[]; next: string }[];
}
export interface DialogueFile { id: string; chapter: number; nodes: NodeDef[] }

/* --- mappe --- */
export interface EntityDef {
  id: string; kind: 'npc' | 'oggetto' | 'uscita' | 'innesco'; model?: string; x: number; z: number; rot?: number; r?: number;
  label?: string; node?: string; if?: Cond[]; once?: boolean; pose?: string; solid?: boolean; scale?: number;
  /** dove poggia il segnale: x, z e altezza da terra della cosa vera e propria. Manca se coincide con la figura. */ segno?: [number, number, number];
}
export interface PropDef { m: string; x: number; z: number; r?: number; s?: number; y?: number; solid?: number; v?: number; if?: Cond[]; /** ingombro a terra quando non è tondo: x0, x1, z0, z1 nelle coordinate dell’oggetto, in metri */ area?: [number, number, number, number] }
export interface LightDef { x: number; z: number; y?: number; color: string; int?: number; dist?: number; flicker?: boolean }
export interface MapDef {
  id: string; name: string; subtitle: string; chapter: number; music: string; ambience: string[];
  theme: string; generator?: 'spirale'; grid: string[]; elev?: string[];
  spawns: Record<string, { x: number; z: number; rot?: number }>;
  entities: EntityDef[]; props: PropDef[]; lights: LightDef[]; intro?: string; safe?: boolean;
}

/* --- combattimento --- */
export interface EnemyDef {
  id: string; name: string; model: string; ac: number; hp: number; speed: number; abilities: Record<Ability, number>;
  saveProf?: Ability[]; attacks: { name: string; bonus: number; dmg: string; type: string; reach?: number; range?: number; rider?: string }[];
  multiattack?: number; immune?: string[]; resist?: string[]; condImmune?: string[]; spells?: string[]; spellDc?: number; prof: number;
  ai: 'aggressivo' | 'custode' | 'arpiona' | 'guardia' | 'notaio' | 'incantatore'; surrenderAt?: number; /** sotto questi PF la persona si ferma */ yieldAt?: number; rooted?: boolean; note: string;
}
export interface EncounterDef {
  id: string; name: string; map: string; objective: string; objectiveText: string;
  /** `min`: l'avversario c'è soltanto se il gruppo conta almeno tante persone. Regola fissa, uguale per tutti. */
  enemies: { def: string; x: number; z: number; id?: string; delay?: number; min?: number; /** presente solo se */ if?: Cond[] }[];
  party: { x: number; z: number }[];
  goal: { type: 'sconfiggi' } | { type: 'fuga'; cells: { x: number; z: number; w: number; h: number }; need: number }
    | { type: 'resisti'; rounds: number } | { type: 'libera'; enemy: string; rounds: number };
  reinforce?: { every: number; def: string; max: number; spots: { x: number; z: number }[] };
  special?: { id: string; label: string; actor?: HeroId; skill?: Skill; save?: Ability; dc: number; need: number; hint: string; at?: { x: number; z: number } }[];
  /** tutti gli obiettivi speciali servono, non uno solo */
  specialAll?: boolean; /** chi resta a terra è catturato, non ucciso */ captive?: boolean;
  retreat?: { label: string; next: string };
  nonLethal?: boolean; onWin: string; onLose: string; onSpecial?: string; onSurrender?: string; winText?: string;
}
