/** Generatore deterministico (sfc32). Lo stato è serializzato nel salvataggio:
 *  ricaricare lo stesso punto non rigenera un tiro già uscito. */
export type RngState = [number, number, number, number];

export function seedRng(seed: string): RngState {
  let h = 1779033703 ^ seed.length;
  const next = () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  const s: RngState = [next(), next(), next(), next()];
  for (let i = 0; i < 15; i++) nextU32(s);
  return s;
}

export function nextU32(s: RngState): number {
  const t = (((s[0] + s[1]) | 0) + s[3]) | 0;
  s[3] = (s[3] + 1) | 0;
  s[0] = s[1] ^ (s[1] >>> 9);
  s[1] = (s[2] + (s[2] << 3)) | 0;
  s[2] = (s[2] << 21) | (s[2] >>> 11);
  s[2] = (s[2] + t) | 0;
  return t >>> 0;
}

/** Dado a n facce, senza distorsione da modulo. */
export function die(s: RngState, sides: number): number {
  const limit = Math.floor(0x100000000 / sides) * sides;
  let v: number;
  do v = nextU32(s); while (v >= limit);
  return (v % sides) + 1;
}

export interface DiceExpr { n: number; sides: number; bonus: number }
export function parseDice(e: string): DiceExpr {
  const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(e.trim());
  if (m) return { n: +m[1], sides: +m[2], bonus: m[3] ? +m[3] : 0 };
  if (/^\d+$/.test(e.trim())) return { n: 0, sides: 1, bonus: +e };
  throw new Error(`Espressione di dado non valida: "${e}"`);
}
export function rollDice(s: RngState, expr: string, crit = false): { rolls: number[]; total: number; bonus: number } {
  const d = parseDice(expr);
  const n = crit ? d.n * 2 : d.n; // critico: raddoppiano i dadi, non i modificatori
  const rolls = Array.from({ length: n }, () => die(s, d.sides));
  return { rolls, bonus: d.bonus, total: Math.max(0, rolls.reduce((a, b) => a + b, 0) + d.bonus) };
}
const SEED_CHARS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
/** Seme leggibile e trascrivibile, mostrato nel registro dei dadi. */
export const randomSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => SEED_CHARS[b % SEED_CHARS.length]).join('');
