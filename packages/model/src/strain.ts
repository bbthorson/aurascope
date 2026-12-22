import { REFERENCE_DAYS, Z_LIMIT } from './constants';
import { type Day, daysBetween } from './day';
import { clamp, median } from './math';

/**
 * Strain: how far a day's signals sit from the person's own reference period
 * (docs/model.md, 6). Positive is more strained. It never sets a mood.
 */

export type Signal = 'hrv' | 'restingHr' | 'sleepHours' | 'calendarHours';

/** One day of signals. A missing signal is absent, never zero. */
export type SignalDay = { day: Day } & Partial<Record<Signal, number>>;

/** `strain` is the direction that means more strained. */
export const SIGNALS: Record<Signal, { label: string; weight: number; strain: 1 | -1; log?: boolean }> = {
  hrv: { label: 'heart-rate variability', weight: 1, strain: -1, log: true },
  restingHr: { label: 'resting heart rate', weight: 1, strain: 1 },
  sleepHours: { label: 'sleep', weight: 1, strain: -1 },
  calendarHours: { label: 'time in your calendar', weight: 0.5, strain: 1 },
};
const ALL = Object.keys(SIGNALS) as Signal[];

/** What a signal usually is for this person. Stored by the app, replaced only when they agree. */
export type Reference = Partial<Record<Signal, { median: number; mad: number }>>;

/** The signal on the scale it is compared on, or undefined if there is no usable value. */
function value(d: SignalDay, signal: Signal): number | undefined {
  const x = d[signal];
  if (x === undefined || !Number.isFinite(x)) return undefined;
  if (!SIGNALS[signal].log) return x;
  return x > 0 ? Math.log(x) : undefined;
}

/**
 * A reference from the first 28 days that have each signal, starting at `from`
 * if given. A signal with fewer days is left out and says nothing yet.
 */
export function buildReference(days: readonly SignalDay[], from?: Day): Reference {
  const usable = days
    .filter((d) => !from || daysBetween(from, d.day) >= 0)
    .sort((a, b) => daysBetween(b.day, a.day));
  const ref: Reference = {};
  for (const signal of ALL) {
    const xs = usable.map((d) => value(d, signal)).filter((x) => x !== undefined).slice(0, REFERENCE_DAYS);
    if (xs.length < REFERENCE_DAYS) continue;
    const m = median(xs);
    ref[signal] = { median: m, mad: median(xs.map((x) => Math.abs(x - m))) };
  }
  return ref;
}

export type Strain = {
  day: Day;
  value: number;
  /** The signal that contributed most, and whether it sat above or below its usual. */
  driver: { signal: Signal; above: boolean };
};

/** A day's strain, or null when no signal can be compared. */
export function strainOf(d: SignalDay, ref: Reference): Strain | null {
  let total = 0;
  let weights = 0;
  let most = -1;
  let driver: Strain['driver'] | undefined;
  for (const signal of ALL) {
    const x = value(d, signal);
    const r = ref[signal];
    if (x === undefined || !r) continue;
    const { weight, strain } = SIGNALS[signal];
    // The floor stops a very regular signal from making a tiny change look huge.
    const scale = Math.max(1.4826 * r.mad, 0.02 * Math.abs(r.median), 1e-6);
    const z = clamp((x - r.median) / scale, -Z_LIMIT, Z_LIMIT);
    total += z * strain * weight;
    weights += weight;
    if (Math.abs(z) * weight > most) {
      most = Math.abs(z) * weight;
      driver = { signal, above: z > 0 };
    }
  }
  return driver ? { day: d.day, value: total / weights, driver } : null;
}

