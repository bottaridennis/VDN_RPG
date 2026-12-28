import { EPILOGUES } from './data';
import { all } from './conditions';
import type { GameState } from './types';
/** Una sola voce per argomento: la prima che corrisponde a com’è finita davvero. */
export const epilogues = (s: GameState) => EPILOGUES.filter((x, i, a) => all(s, x.if) && !a.slice(0, i).some(y => y.g === x.g && all(s, y.if)));
