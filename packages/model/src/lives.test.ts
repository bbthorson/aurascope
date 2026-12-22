import { describe, expect, it } from 'vitest';
import { distance, moodPoint, nearestMood, type Point } from './mood';
import { paint, type Painting } from './painting';
import { BAD_DAY, GAP, type Life, simulate, UNSETTLED } from './simulate';

/**
 * The seven lives in docs/model.md, "Validation plan". If one of these fails,
 * the method is wrong, not the test. Each runs on several seeds so that none
 * passes by luck.
 */
const TODAY = '2026-12-22';
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);

const forSeeds = (life: Life, check: (p: Painting, seed: number) => void) =>
  SEEDS.forEach((seed) => check(paint(simulate(life, TODAY, { seed }), TODAY), seed));

/** The average mood over the whole painting. */
const average = (p: Painting): Point => {
  const ms = p.days.map((d) => d.mood).filter((m) => m !== null);
  return { v: ms.reduce((s, m) => s + m.v, 0) / ms.length, a: ms.reduce((s, m) => s + m.a, 0) / ms.length };
};
const roughness = (p: Painting) => p.weeks.map((w) => w.roughness);

describe('the seven lives', () => {
  it('a new person: one clear centre and bare canvas', () => {
    const p = paint(simulate('newcomer', TODAY), TODAY);
    expect(p.days[0]).toMatchObject({ mood: moodPoint('Joyful'), confidence: 1 });
    expect(p.days.slice(1).every((d) => d.mood === null && d.confidence === 0)).toBe(true);
    expect(p.weeks.every((w) => w.roughness === null)).toBe(true);
    expect(p.tilt).toBe(0);
  });

  it('steady and content: even and smooth', () => {
    forSeeds('steady', (p) => {
      expect(nearestMood(average(p))).toBe('Content');
      const rough = roughness(p) as number[];
      expect(rough.reduce((a, b) => a + b, 0) / rough.length).toBeLessThan(0.25);
      expect(Math.max(...rough)).toBeLessThan(0.45);
    });
  });

  it('one bad day: changes that day and its week, and nothing else', () => {
    const week = Math.floor(BAD_DAY / 7);
    for (const seed of SEEDS) {
      const bad = paint(simulate('oneBadDay', TODAY, { seed }), TODAY);
      const steady = paint(simulate('steady', TODAY, { seed }), TODAY);
      expect(bad.days.flatMap((d, i) => (distance(d.mood!, steady.days[i].mood!) > 1e-9 ? [i] : []))).toEqual([BAD_DAY]);
      expect(bad.weeks[week].roughness!).toBeGreaterThan(steady.weeks[week].roughness! + 0.1);
      bad.weeks.forEach((w, i) => i !== week && expect(w).toEqual(steady.weeks[i]));
    }
  });

  it('an unsettled month: rough then, and only then', () => {
    forSeeds('unsettledMonth', (p) => {
      const inside = roughness(p).slice(UNSETTLED.from / 7, (UNSETTLED.to + 1) / 7) as number[];
      const outside = [...p.weeks.slice(0, 3), ...p.weeks.slice(9)].map((w) => w.roughness!);
      expect(Math.min(...inside)).toBeGreaterThan(0.35);
      const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      expect(mean(inside)).toBeGreaterThan(mean(outside) + 0.25);
    });
  });

  it('low for six months: still low, and nothing like steady', () => {
    const steady = average(paint(simulate('steady', TODAY), TODAY));
    forSeeds('lowSixMonths', (p) => {
      expect(nearestMood(average(p))).toBe('Low');
      expect(distance(average(p), steady)).toBeGreaterThan(1);
      expect(p.days.every((d) => d.mood!.v < 0.1)).toBe(true);
      expect(p.tilt).toBeGreaterThan(0.4);
    });
  });

  it('low for six months, tapping once a week: still low every day, just fainter', () => {
    for (const seed of SEEDS) {
      const p = paint(simulate('lowSixMonths', TODAY, { seed, tapEvery: 7 }), TODAY);
      const { home } = simulate('lowSixMonths', TODAY, { seed });
      expect(p.days.every((d) => distance(d.mood!, moodPoint('Low')) < distance(d.mood!, home!))).toBe(true);
      expect(p.days.some((d) => d.confidence < 0.6)).toBe(true);
    }
  });

  it('two weeks without taps: the colour holds, fades, and is of unknown roughness', () => {
    for (const seed of SEEDS) {
      const h = simulate('twoWeekGap', TODAY, { seed });
      // Without signals, nothing at all is known about the gap.
      const p = paint({ checkins: h.checkins, home: h.home }, TODAY);
      const gap = p.days.slice(GAP.from, GAP.to + 1);
      for (let i = 1; i < gap.length; i++) expect(gap[i - 1].confidence).toBeLessThan(gap[i].confidence);
      expect(gap[0].confidence).toBeLessThan(0.3);
      expect(gap.every((d) => d.mood === p.days[GAP.to + 1].mood)).toBe(true);
      expect(p.weeks[3].roughness).toBeNull();
      expect(p.weeks[4].roughness).toBeNull();
      expect(p.days[GAP.from - 1].confidence).toBe(1);
    }
  });

  it('strained signals and calm taps: calm colours, rougher texture', () => {
    for (const seed of SEEDS) {
      const h = simulate('strainedButCalm', TODAY, { seed });
      const p = paint(h, TODAY);
      const tapsOnly = paint({ checkins: h.checkins, home: h.home }, TODAY);
      expect(p.days).toEqual(tapsOnly.days);
      expect(nearestMood(average(p))).toBe('Calm');
      for (const w of [0, 1, 2]) {
        expect(p.weeks[w].from).toBe('signals');
        expect(p.weeks[w].roughness!).toBeGreaterThan(tapsOnly.weeks[w].roughness! + 0.2);
      }
    }
  });
});
