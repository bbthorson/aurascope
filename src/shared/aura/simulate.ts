/**
 * A simulator for the model: synthetic people, so the picture can be tuned and
 * tested before any real signal exists. Seeded, so a scenario is always the
 * same scenario.
 *
 * Every scenario has the same 90 ordinary days first, so the person has a
 * baseline, and then diverges. See docs/model.md, "Validation plan".
 */

import type { Day } from './model';

export type Scenario = 'calm' | 'chaotic' | 'depleted' | 'newcomer';

/** A small seeded generator (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal from two uniforms (Box–Muller). */
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/** A typical person's ordinary day, around these means. */
const USUAL = { hrv: 55, restingHr: 58, sleepHours: 7.3, calendarHours: 3, consumption: 0.4 };
const SPREAD = { hrv: 5, restingHr: 1.5, sleepHours: 0.45, calendarHours: 1, consumption: 0.07 };

export const BASELINE_PERIOD = 90;

/**
 * `days` of data ending today. The last `recent` days follow the scenario; the
 * ones before are ordinary. A newcomer has only a few days at all.
 */
export function simulate(scenario: Scenario, seed = 1, recent = 28): Day[] {
  const r = rng(seed);
  const total = scenario === 'newcomer' ? 5 : BASELINE_PERIOD + recent;
  const out: Day[] = [];
  for (let day = 0; day < total; day++) {
    const inScenario = day >= BASELINE_PERIOD;
    // Alternating sign makes consecutive days differ, which is what chaos is.
    const swing = day % 2 === 0 ? 1 : -1;
    const d: Day = { day };
    let noise = 1;
    if (inScenario && scenario === 'chaotic') noise = 2.2;
    d.hrv = USUAL.hrv + gauss(r) * SPREAD.hrv * noise;
    d.restingHr = USUAL.restingHr + gauss(r) * SPREAD.restingHr * noise;
    d.sleepHours = USUAL.sleepHours + gauss(r) * SPREAD.sleepHours * noise;
    d.calendarHours = USUAL.calendarHours + gauss(r) * SPREAD.calendarHours * noise;
    d.consumption = USUAL.consumption + gauss(r) * SPREAD.consumption * noise;

    if (inScenario && scenario === 'chaotic') {
      d.sleepHours! += swing * -1.6;
      d.hrv! += swing * 9;
      d.restingHr! += swing * -3;
      d.calendarHours! += swing * -2;
      d.consumption! += swing * -0.18;
    }
    if (inScenario && scenario === 'depleted') {
      d.hrv! -= 14;
      d.restingHr! += 5;
      d.sleepHours! -= 1.3;
      d.calendarHours! += 2.2;
      d.consumption! += 0.2;
    }
    out.push(d);
  }
  return out;
}

/** Remove a run of days, as if the phone were off. Absence is not a score. */
export function withGap(days: readonly Day[], from: number, to: number): Day[] {
  return days.filter((d) => d.day < from || d.day > to);
}
