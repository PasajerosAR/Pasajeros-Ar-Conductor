import { distanceM } from './tripPlan';
import type { HeadingFix } from './gpsHeading';

export type FixVerdict = { ok: true; jumps: 0 } | { ok: false; reason: 'weak' | 'old' | 'jump'; jumps: number };

export const MAX_FIX_ACCURACY_M = 50;
const MAX_JUMP_MPS = 60;          // ~216 km/h: más que eso entre dos lecturas es un salto falso
const JUMP_MIN_DISTANCE_M = 100;
const JUMP_WINDOW_S = 30;
const MAX_CONSECUTIVE_JUMPS = 3;  // si tres lecturas seguidas coinciden en el nuevo lugar, se acepta (túnel, pérdida de señal)

// Decide si una lectura del GPS se usa en pantalla. Se descartan las imprecisas, las más viejas que la última buena y los saltos imposibles.
export function acceptFix(lastGood: HeadingFix | null, fix: HeadingFix, jumps: number): FixVerdict {
  if (fix.accuracyM > MAX_FIX_ACCURACY_M) return { ok: false, reason: 'weak', jumps };
  if (!lastGood) return { ok: true, jumps: 0 };
  if (fix.timestamp <= lastGood.timestamp) return { ok: false, reason: 'old', jumps };
  const elapsed = Math.max(1, (fix.timestamp - lastGood.timestamp) / 1000);
  const distance = distanceM(lastGood.pos, fix.pos);
  if (elapsed <= JUMP_WINDOW_S && distance >= JUMP_MIN_DISTANCE_M && distance / elapsed > MAX_JUMP_MPS && jumps < MAX_CONSECUTIVE_JUMPS) {
    return { ok: false, reason: 'jump', jumps: jumps + 1 };
  }
  return { ok: true, jumps: 0 };
}
