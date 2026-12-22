/**
 * The demand model.
 *
 * A `need` says what someone is asking the network to send them. It is never a
 * statement about what they are feeling — see docs/archive/aura-schema.md for why that
 * distinction is load-bearing rather than cosmetic.
 *
 * How someone actually is has no lexicon, on purpose. Only the request goes on
 * the wire.
 */

export const AXES = ['arousal', 'valence', 'novelty', 'demand', 'company'] as const;
type Axis = (typeof AXES)[number];

/** Signed request per axis, -100 (send less) to 100 (send more). */
export type Axes = Record<Axis, number>;

export type NeedRecord = {
  axes: Axes;
  resolution: number; // 0-100, how well-founded this is
  source: 'observed' | 'declared' | 'blended';
  figure?: string;
  settledAt: string;
  expiresAt: string;
};

export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function zeroAxes(): Axes {
  return { arousal: 0, valence: 0, novelty: 0, demand: 0, company: 0 };
}
