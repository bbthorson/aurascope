/**
 * The model: from daily signals to a position in the three-timescale space.
 *
 * Each timescale (short, medium, long) is one signed number: how strained or
 * how rested a person is compared with their own trailing baseline. Together
 * they are a point `a = (short, medium, long)`; the point's projection on the
 * diagonal is the level, and what is left over is the disagreement between
 * timescales. This predates the method in docs/model.md; see "What the code
 * does today" there for the differences.
 *
 * Everything here is pure and deterministic. The weights and the display
 * constants are fixed and published, so a move of the wallpaper can always be
 * explained in one sentence (`explain`).
 *
 * Sign convention: positive means more strained, negative means more rested.
 */

import { clamp } from './need';

export type Signal = 'hrv' | 'restingHr' | 'sleepHours' | 'calendarHours' | 'consumption';

/** One day of signals. A missing signal is simply absent, never zero. */
export type Day = { day: number } & Partial<Record<Signal, number>>;

/**
 * How each signal enters the model. `strain` is the sign that makes positive
 * mean more strained: lower HRV and shorter sleep strain; a higher resting
 * heart rate, a fuller calendar and a tenser feed strain.
 */
export const SIGNALS: Record<Signal, { weight: number; strain: 1 | -1; log?: boolean; label: string }> = {
  hrv: { weight: 1, strain: -1, log: true, label: 'heart-rate variability' },
  restingHr: { weight: 1, strain: 1, label: 'resting heart rate' },
  sleepHours: { weight: 1, strain: -1, label: 'sleep' },
  calendarHours: { weight: 0.5, strain: 1, label: 'time in meetings' },
  consumption: { weight: 0.5, strain: 1, label: 'how tense your feed was' },
};

export const BASELINE_DAYS = 90;
/** Fewer baseline days than this and a signal says nothing yet. */
export const MIN_BASELINE = 7;
/** Days of data at which the baseline is trusted. */
export const FULL_CONFIDENCE_DAYS = 28;
/** A single odd day may not move a score past this many robust deviations. */
export const Z_LIMIT = 4;

export type Timescale = 'short' | 'medium' | 'long';
export const TIMESCALES: Timescale[] = ['short', 'medium', 'long'];
/** Days each axis averages over. Short is today alone. */
export const AXIS_SPAN: Record<Timescale, number> = { short: 1, medium: 7, long: 90 };
/** Days each axis measures instability over. */
export const INSTABILITY_SPAN: Record<Timescale, number> = { short: 7, medium: 28, long: 90 };

export const median = (xs: readonly number[]): number => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/**
 * Robust z: how many robust deviations `x` is from the baseline's median.
 * Median and MAD, so one terrible night never moves the baseline. The scale
 * has a floor so a flat baseline cannot make everything infinite.
 */
export function robustZ(x: number, baseline: readonly number[]): number | undefined {
  if (baseline.length < MIN_BASELINE) return undefined;
  const m = median(baseline);
  const mad = median(baseline.map((b) => Math.abs(b - m)));
  const scale = Math.max(1.4826 * mad, 0.02 * Math.abs(m), 1e-6);
  return clamp((x - m) / scale, -Z_LIMIT, Z_LIMIT);
}

/** Root mean square of successive differences: how much a series jumps about. */
export function rmssd(xs: readonly number[]): number {
  if (xs.length < 3) return 0;
  let sum = 0;
  for (let i = 1; i < xs.length; i++) sum += (xs[i] - xs[i - 1]) ** 2;
  return Math.sqrt(sum / (xs.length - 1));
}

export type Scored = {
  day: number;
  /** Weighted mean of the day's strain scores. */
  composite: number;
  /** Each signal's strain score that day, before weighting. */
  parts: Partial<Record<Signal, number>>;
};

const raw = (signal: Signal, v: number) => (SIGNALS[signal].log ? Math.log(v) : v);

/** Score every day against the 90 days before it. Days with no usable signal are dropped. */
export function scoreDays(days: readonly Day[]): Scored[] {
  const sorted = [...days].sort((a, b) => a.day - b.day);
  const out: Scored[] = [];
  for (const d of sorted) {
    const parts: Partial<Record<Signal, number>> = {};
    let total = 0;
    let weights = 0;
    for (const signal of Object.keys(SIGNALS) as Signal[]) {
      const v = d[signal];
      if (v === undefined || !Number.isFinite(v)) continue;
      const history = sorted
        .filter((p) => p.day < d.day && p.day >= d.day - BASELINE_DAYS)
        .map((p) => p[signal])
        .filter((p): p is number => p !== undefined && Number.isFinite(p))
        .map((p) => raw(signal, p));
      const z = robustZ(raw(signal, v), history);
      if (z === undefined) continue;
      const strain = z * SIGNALS[signal].strain;
      parts[signal] = strain;
      total += strain * SIGNALS[signal].weight;
      weights += SIGNALS[signal].weight;
    }
    if (weights) out.push({ day: d.day, composite: total / weights, parts });
  }
  return out;
}

export type Reading = {
  /** The point: strain against the person's own baseline, per timescale. */
  axes: Record<Timescale, number>;
  /** Projection on the diagonal: overall strain (+) or rest (−), in z-units. */
  level: number;
  /** Distance from the diagonal: how far the timescales disagree, in z-units. */
  disagreement: number;
  /** RMSSD of the daily score over each axis's window. */
  instability: Record<Timescale, number>;
  /** 0 (sure) to 1 (new, or gone quiet). */
  uncertainty: number;
  /** Days of data the reading rests on. */
  days: number;
  /** One sentence on why the reading is what it is. */
  because: string;
};

/**
 * Split the point along the diagonal (1,1,1)/√3: the level is how far along it,
 * the disagreement is how far off it.
 */
export function levelAndDisagreement(axes: Record<Timescale, number>): { level: number; disagreement: number } {
  const unit = 1 / Math.sqrt(3);
  const level = (axes.short + axes.medium + axes.long) * unit;
  const disagreement = Math.hypot(
    axes.short - level * unit,
    axes.medium - level * unit,
    axes.long - level * unit,
  );
  return { level, disagreement };
}

const windowOf = (scored: readonly Scored[], today: number, span: number) =>
  scored.filter((s) => s.day > today - span && s.day <= today);

/**
 * The reading for `today` (default: the last day given). Absence lowers
 * confidence and nothing else: a day with no data is skipped, not scored.
 */
export function read(days: readonly Day[], today?: number): Reading {
  const scored = scoreDays(days);
  const now = today ?? (scored.length ? scored[scored.length - 1].day : 0);

  const axes = {} as Record<Timescale, number>;
  const instability = {} as Record<Timescale, number>;
  for (const k of TIMESCALES) {
    axes[k] = mean(windowOf(scored, now, AXIS_SPAN[k]).map((s) => s.composite));
    instability[k] = rmssd(windowOf(scored, now, INSTABILITY_SPAN[k]).map((s) => s.composite));
  }

  const { level, disagreement } = levelAndDisagreement(axes);

  const upto = scored.filter((s) => s.day <= now);
  const recent = windowOf(scored, now, 7).length;
  const confidence = Math.min(1, upto.length / FULL_CONFIDENCE_DAYS) * Math.min(1, (recent + 1) / 4);

  return {
    axes,
    level,
    disagreement,
    instability,
    uncertainty: 1 - confidence,
    days: upto.length,
    because: explain(scored, now, axes),
  };
}

/**
 * One sentence on why the reading is what it is: the timescale that is
 * furthest from usual, and the signal that moved it most there. If this cannot
 * be said plainly, the quantity should not be computed (docs/phenotyping.md).
 */
export function explain(scored: readonly Scored[], today: number, axes: Record<Timescale, number>): string {
  if (!scored.some((s) => s.day <= today)) return 'Not enough yet to say anything.';
  const k = [...TIMESCALES].sort((a, b) => Math.abs(axes[b]) - Math.abs(axes[a]))[0];
  const when = { short: 'today', medium: 'this week', long: 'these past months' }[k];
  if (Math.abs(axes[k]) < 0.5) return `Nothing stands out ${when} against your own usual.`;

  const window = windowOf(scored, today, AXIS_SPAN[k]);
  let top: Signal | undefined;
  let best = 0;
  let topValue = 0;
  for (const signal of Object.keys(SIGNALS) as Signal[]) {
    const vals = window.map((s) => s.parts[signal]).filter((v): v is number => v !== undefined);
    if (!vals.length) continue;
    const v = mean(vals);
    const impact = Math.abs(v) * SIGNALS[signal].weight;
    if (impact > best) {
      best = impact;
      top = signal;
      topValue = v;
    }
  }
  if (!top) return `Nothing stands out ${when} against your own usual.`;
  const direction = axes[k] > 0 ? 'more strained' : 'more rested';
  const driver = `${SIGNALS[top].label} is ${topValue > 0 ? 'working against you' : 'on your side'}`;
  return `You are ${direction} than usual ${when}; ${driver}.`;
}

// ---------------------------------------------------------------------------
// From a reading to a painting.
//
// The constants below are tuning, not science: they say where the picture's
// noise floor sits so a quiet person is drawn quiet. They are fixed and public.
// ---------------------------------------------------------------------------

/** What a painter takes: the same shape as the front page's `painting`. */
export type Mood = { angle: number; strength: number };
export type Painting = { history: number; tilt: number; churn: number; weeks: Mood[]; now: Mood };

/** Level in z-units to −1 (rested) … +1 (strained). */
export const levelUnit = (level: number) => Math.tanh(level / 2);

/**
 * Where strain sits on the display palette: calm cerulean (315°) when rested,
 * content green (0°) at your own usual, then yellow and orange to vermilion
 * (135°) when strained. The mood wheel is a display palette here, not a
 * detected state (docs/model.md).
 */
export function moodFor(unitLevel: number): Mood {
  const l = clamp(unitLevel, -1, 1);
  const angle = l < 0 ? 360 + l * 45 : l * 135;
  return { angle: angle % 360, strength: 0.35 + 0.6 * Math.abs(l) };
}

/** Noise floor and span for disagreement, in z-units. Tuned against the simulator. */
export const DISAGREEMENT_FLOOR = 0.35;
export const DISAGREEMENT_SPAN = 1.2;
/** The same for instability: an ordinary person's day-to-day jitter sits near 0.7. */
export const CHURN_FLOOR = 0.8;
export const CHURN_SPAN = 0.9;

export function tiltOf(disagreement: number): number {
  return clamp((disagreement - DISAGREEMENT_FLOOR) / DISAGREEMENT_SPAN, 0, 1) * 0.85;
}

/** How much the paint churns, 0 (settled) to 1, from the widest-window instability. */
export function churnOf(instability: Record<Timescale, number>): number {
  const worst = Math.max(instability.short, instability.medium);
  return clamp((worst - CHURN_FLOOR) / CHURN_SPAN, 0, 1);
}

/** The weekly colours, newest first, for the painter's field. */
export function weeklyMoods(days: readonly Day[], weeks = 9, today?: number): Mood[] {
  const scored = scoreDays(days);
  const now = today ?? (scored.length ? scored[scored.length - 1].day : 0);
  const out: Mood[] = [];
  for (let w = 0; w < weeks; w++) {
    const window = scored.filter((s) => s.day > now - 7 * (w + 1) && s.day <= now - 7 * w);
    out.push(moodFor(levelUnit(mean(window.map((s) => s.composite)))));
  }
  return out;
}

/**
 * The reading as the painter's inputs. `history` is the days of data, so a
 * newcomer's small history gives the big, soft centre the orb already draws for
 * uncertainty.
 */
export function toPainting(days: readonly Day[], today?: number): Painting {
  const r = read(days, today);
  return {
    history: Math.min(BASELINE_DAYS, r.days),
    tilt: tiltOf(r.disagreement),
    churn: churnOf(r.instability),
    weeks: weeklyMoods(days, 9, today),
    now: moodFor(levelUnit(r.axes.short)),
  };
}
