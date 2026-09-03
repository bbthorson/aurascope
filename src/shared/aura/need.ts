/**
 * The demand model.
 *
 * A `need` says what someone is asking the network to send them. It is never a
 * statement about what they are feeling — see docs/aura-schema.md for why that
 * distinction is load-bearing rather than cosmetic.
 *
 * State (the affect estimate this is derived from) is client-local and has no
 * lexicon on purpose. Only the request goes on the wire.
 */

export const AXES = ['arousal', 'valence', 'novelty', 'demand', 'company'] as const;
export type Axis = (typeof AXES)[number];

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

/** One tier of the estimate, with a confidence per axis. */
export type AxisEstimate = Record<Axis, { value: number; confidence: number }>;

/**
 * Local only. Deliberately has no lexicon: a schema is a wire format, and
 * defining one for this would be an invitation to transmit it.
 */
export type AuraState = {
  long: AxisEstimate; // trait   — months to years
  medium: AxisEstimate; // season — weeks
  short: AxisEstimate; // state   — hours to days
  observedAt: string;
};

export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function zeroAxes(): Axes {
  return { arousal: 0, valence: 0, novelty: 0, demand: 0, company: 0 };
}

/**
 * Need is not any single tier — it is the gap between them.
 *
 * Sustained deviation from your OWN baseline produces a request to come back
 * toward it. The baseline is the person, never a population norm: that is both
 * better inference (affect baselines vary enormously between people) and it
 * makes the system structurally incapable of telling anyone they are abnormal.
 *
 * `gain` comes from the medium term — a long hard season warrants more
 * correction than an odd afternoon.
 */
export function deriveNeed(state: AuraState, gain = 1.6): Axes {
  const axes = zeroAxes();
  for (const axis of AXES) {
    const deviation = state.short[axis].value - state.long[axis].value;
    axes[axis] = Math.round(clamp(-deviation * gain, -100, 100));
  }
  return axes;
}

/**
 * Resolution is how much we actually know, rendered to the person as ink
 * density rather than a number. Long-term confidence counts for most of it:
 * a week of readings tells us less than a year of them.
 */
export function resolutionOf(state: AuraState): number {
  const mean = (est: AxisEstimate) =>
    AXES.reduce((sum, a) => sum + est[a].confidence, 0) / AXES.length;
  const weighted = mean(state.long) * 0.5 + mean(state.medium) * 0.3 + mean(state.short) * 0.2;
  return Math.round(clamp(weighted, 0, 1) * 100);
}

/**
 * A declared request wins outright and is never silently corrected back toward
 * what we observed. Knobloch-Westerwick's mood *adjustment* finding is the
 * reason: people select counter-hedonic content deliberately when bracing for
 * something, and a purely homeostatic model would fight them.
 */
export function blend(observed: Axes, declared: Partial<Axes> | null): {
  axes: Axes;
  source: NeedRecord['source'];
} {
  if (!declared || Object.keys(declared).length === 0) {
    return { axes: observed, source: 'observed' };
  }
  const axes = { ...observed };
  for (const axis of AXES) {
    if (typeof declared[axis] === 'number') axes[axis] = clamp(declared[axis]!, -100, 100);
  }
  const complete = AXES.every((a) => typeof declared[a] === 'number');
  return { axes, source: complete ? 'declared' : 'blended' };
}

/** Needs are perishable. A stale need is misinformation, so it expires. */
export function toRecord(
  axes: Axes,
  resolution: number,
  source: NeedRecord['source'],
  now = new Date(),
): NeedRecord {
  const expires = new Date(now.getTime() + 36 * 60 * 60 * 1000);
  return {
    axes,
    resolution,
    source,
    settledAt: now.toISOString(),
    expiresAt: expires.toISOString(),
  };
}

export function isStale(record: NeedRecord, now = new Date()): boolean {
  return new Date(record.expiresAt).getTime() <= now.getTime();
}
