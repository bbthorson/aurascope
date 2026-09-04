/**
 * The aura, as something to look at.
 *
 * `supply-demand.ts` already turns a request into per-planet weights — that is
 * the arithmetic the feed ranks with. This file says how those same weights are
 * *printed*: which plate each planet gets, and in what order they go down.
 *
 * Nothing new is computed here, deliberately. If the picture were derived from
 * its own numbers it would be decoration that happens to sit near the data; as
 * it is, the mark is the ranking, and a heavier ring means the feed will
 * genuinely send more of that. It is also why the mark can never say more than
 * the reading does: a faint aura draws faint.
 */

import type { PlanetKey } from '../types';
import type { Axes } from './need';
import { PLANETS, needToPlanetWeights } from './supply-demand';

/**
 * One ink per planet. The colour is which planet — that is the whole of the
 * legend — so these are not available for anything else, the same rule the two
 * riso inks live under.
 *
 * The inks resolve from the brand's tokens at paint time, so the mark follows
 * the stock: on black cotton the plates are pitched up rather than inverted.
 */
export const PLANET_PLATE: Record<PlanetKey, string> = {
  // Loud, hot, in public.
  mars: '--ink-flame',
  // Soft, and about other people.
  venus: '--ink-rose',
  // The strange, quick one — and the ink that already classifies.
  mercury: '--riso-blue',
  // Quiet, familiar, cool.
  moon: '--ink-slate',
  // Effortful, and done alone.
  saturn: '--ink-ochre',
};

/**
 * The order plates go down, innermost ring first.
 *
 * Fixed rather than sorted by weight: the rings are always the same five plates
 * in the same places, which is what lets two auras be told apart at a glance.
 * Sorting would make every mark look like every other one.
 */
export const PLATE_ORDER: PlanetKey[] = ['moon', 'venus', 'mercury', 'saturn', 'mars'];

export type PlateBand = {
  planet: PlanetKey;
  /** The brand token to resolve for this plate's ink. */
  tokenName: string;
  /** 0–1, straight from the ranking weights. */
  weight: number;
  /**
   * How heavily to lay this plate down, 0–1 — the weights stretched against
   * each other rather than read absolutely. See `coverage()` for why.
   */
  coverage: number;
};

/** Nothing is ever left completely off the sheet. */
const FLOOR = 0.16;

/** Below this spread, the request has not really asked for one plate over another. */
const FLAT = 0.02;

/**
 * The weights, stretched so the difference between them is visible.
 *
 * `needToPlanetWeights` lives on (0, 1] with 0.5 at neutral, and in practice a
 * strong request still only spans about 0.44–0.56 — they are multiplied into a
 * ranking, so small differences do real work there. Printed literally, five
 * plates within twelve percent of each other come out as five identical rings,
 * and a picture that cannot tell "calmer" from "stranger" is decoration.
 *
 * So the mark shows the weights **relative to each other**: the heaviest plate
 * in a given aura prints full, the lightest prints at the floor, and everything
 * between keeps its order and its spacing. It is the same information with the
 * axis zoomed in, which is why the legend beside it says "relative to each
 * other" rather than implying these are shares of anything.
 *
 * A request that asks for nothing in particular has no spread to stretch, so
 * every plate prints level — which is the honest picture of the unfiltered
 * ordering, and visibly different from a request that does lean.
 */
function coverage(weights: number[]): number[] {
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  const span = max - min;
  if (span < FLAT) return weights.map(() => 0.5);
  return weights.map((w) => FLOOR + (1 - FLOOR) * ((w - min) / span));
}

/**
 * The bands for a request.
 *
 * A request of nothing in particular produces five equal bands — the same
 * property `needToPlanetWeights` protects at the other end of the join. An aura
 * that asks for nothing looks like a plain ring, not like nothing at all, which
 * is the truth of it: the unfiltered ordering is still an ordering.
 */
export function auraBands(axes: Axes): PlateBand[] {
  const weights = needToPlanetWeights(axes);
  const raw = PLATE_ORDER.map((planet) => weights[planet]);
  const inked = coverage(raw);
  return PLATE_ORDER.map((planet, i) => ({
    planet,
    tokenName: PLANET_PLATE[planet],
    weight: raw[i],
    coverage: inked[i],
  }));
}

/** The plate laid down heaviest — what the feed will send most of. */
export function dominantPlate(axes: Axes): PlanetKey {
  const bands = auraBands(axes);
  return bands.reduce((best, band) => (band.weight > best.weight ? band : best)).planet;
}

/** Every planet has a plate, and no two share one. Guarded by a test. */
export const PLATE_COUNT = PLANETS.length;
