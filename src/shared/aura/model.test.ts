import { describe, it, expect } from 'vitest';
import {
  median,
  robustZ,
  rmssd,
  scoreDays,
  read,
  toPainting,
  moodFor,
  levelUnit,
  type Day,
} from './model';
import { simulate, withGap, rng, type Scenario } from './simulate';

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const avg = (sc: Scenario, f: (r: ReturnType<typeof read>) => number) =>
  SEEDS.reduce((a, s) => a + f(read(simulate(sc, s))), 0) / SEEDS.length;

describe('robust z', () => {
  it('measures distance from the median in robust deviations', () => {
    const base = [10, 11, 9, 10, 12, 8, 10, 11, 9];
    expect(robustZ(10, base)).toBeCloseTo(0, 5);
    expect(robustZ(13, base)!).toBeGreaterThan(1);
    expect(robustZ(7, base)!).toBeLessThan(-1);
  });

  it('is not dragged by one terrible night in the baseline', () => {
    const base = [7, 7.2, 6.9, 7.1, 7, 7.3, 7.1, 7, 7.2];
    const withOutlier = [...base, 1];
    expect(Math.abs(median(withOutlier) - median(base))).toBeLessThan(0.15);
    expect(Math.abs(robustZ(7.1, withOutlier)!)).toBeLessThan(1);
  });

  it('says nothing without enough baseline', () => {
    expect(robustZ(5, [1, 2, 3])).toBeUndefined();
  });

  it('cannot go infinite on a flat baseline, and is clamped', () => {
    const z = robustZ(100, Array(30).fill(5))!;
    expect(Number.isFinite(z)).toBe(true);
    expect(z).toBeLessThanOrEqual(4);
  });
});

describe('rmssd', () => {
  it('is zero for a flat series and large for a jumpy one', () => {
    expect(rmssd([1, 1, 1, 1, 1])).toBe(0);
    expect(rmssd([0, 2, 0, 2, 0, 2])).toBeGreaterThan(rmssd([0, 0.1, 0.2, 0.3, 0.4, 0.5]));
  });
});

describe('orientation', () => {
  const baseline: Day[] = Array.from({ length: 30 }, (_, day) => ({
    day,
    hrv: 55 + (day % 3),
    restingHr: 58 + (day % 2),
    sleepHours: 7.3 + (day % 3) * 0.1,
  }));

  it('scores low HRV, high resting heart rate and short sleep as strain', () => {
    const [last] = scoreDays([...baseline, { day: 30, hrv: 30, restingHr: 70, sleepHours: 4.5 }]).slice(-1);
    expect(last.parts.hrv!).toBeGreaterThan(0);
    expect(last.parts.restingHr!).toBeGreaterThan(0);
    expect(last.parts.sleepHours!).toBeGreaterThan(0);
    expect(last.composite).toBeGreaterThan(1);
  });

  it('scores the opposite as rest', () => {
    const [last] = scoreDays([...baseline, { day: 30, hrv: 80, restingHr: 52, sleepHours: 9 }]).slice(-1);
    expect(last.composite).toBeLessThan(-1);
  });
});

describe('the scenarios', () => {
  it('a calm person reads flat: no level, no tilt, no churn', () => {
    expect(Math.abs(avg('calm', (r) => r.level))).toBeLessThan(0.5);
    const tilts = SEEDS.map((seed) => toPainting(simulate('calm', seed)).tilt);
    expect(tilts.reduce((a, b) => a + b, 0) / tilts.length).toBeLessThan(0.1);
    expect(toPainting(simulate('calm', 1)).churn).toBeLessThan(0.2);
  });

  it('a chaotic person is far more unstable than a calm one, and the painting churns', () => {
    const calm = avg('calm', (r) => r.instability.medium);
    const chaos = avg('chaotic', (r) => r.instability.medium);
    expect(chaos).toBeGreaterThan(calm * 1.8);
    expect(toPainting(simulate('chaotic', 1)).churn).toBeGreaterThan(0.6);
  });

  it('a steadily depleted person is uniform but not good: high level, low instability', () => {
    // The point of the design: uniform does not mean well.
    expect(avg('depleted', (r) => r.level)).toBeGreaterThan(1.5);
    expect(avg('depleted', (r) => r.instability.medium)).toBeLessThan(avg('chaotic', (r) => r.instability.medium));
    const p = toPainting(simulate('depleted', 1));
    expect(p.now.angle).toBeGreaterThan(60);
    expect(p.now.angle).toBeLessThanOrEqual(135);
    expect(p.churn).toBeLessThan(0.3);
  });

  it('one bad day inside a steady month is disagreement, not level', () => {
    const calm = simulate('calm', 3);
    const last = calm[calm.length - 1];
    const bad = [...calm.slice(0, -1), { ...last, hrv: 25, restingHr: 75, sleepHours: 3.5, calendarHours: 8 }];
    const a = read(calm);
    const b = read(bad);
    expect(b.axes.short).toBeGreaterThan(2);
    expect(Math.abs(b.axes.long)).toBeLessThan(0.5);
    expect(b.disagreement).toBeGreaterThan(a.disagreement + 1);
    expect(toPainting(bad).tilt).toBeGreaterThan(toPainting(calm).tilt);
  });
});

describe('uncertainty', () => {
  it('a newcomer is uncertain and draws a small history', () => {
    const r = read(simulate('newcomer', 1));
    expect(r.uncertainty).toBe(1);
    expect(toPainting(simulate('newcomer', 1)).history).toBeLessThan(10);
  });

  it('a person with a full baseline is sure', () => {
    expect(read(simulate('calm', 1)).uncertainty).toBeLessThan(0.1);
  });

  it('absence lowers confidence and changes nothing else', () => {
    const full = simulate('calm', 2);
    const gone = withGap(full, 110, 200); // the last stretch with the phone off
    const a = read(full, 117);
    const b = read(gone, 117);
    expect(b.uncertainty).toBeGreaterThan(a.uncertainty);
    // What data there is still reads the same; no day is scored as zero.
    expect(read(gone).days).toBe(read(full).days - 8);
    expect(Number.isFinite(b.level)).toBe(true);
  });
});

describe('explicability', () => {
  it('names the timescale and the signal that moved it', () => {
    const r = read(simulate('depleted', 1));
    expect(r.because).toMatch(/more strained than usual/);
    expect(r.because).toMatch(/working against you/);
  });

  it('says plainly when nothing stands out', () => {
    expect(read(simulate('calm', 1)).because).toMatch(/Nothing stands out/);
  });

  it('is honest when there is no data', () => {
    expect(read([]).because).toMatch(/Not enough/);
  });
});

describe('painting', () => {
  it('maps rested to cool and strained to warm, and stays on the palette', () => {
    expect(moodFor(-1).angle).toBeCloseTo(315, 5);
    expect(moodFor(1).angle).toBeCloseTo(135, 5);
    expect(moodFor(0).angle).toBeCloseTo(0, 5); // your own usual reads as content green
    for (const l of [-1, -0.5, 0, 0.5, 1]) {
      const m = moodFor(l);
      expect(m.angle).toBeGreaterThanOrEqual(0);
      expect(m.angle).toBeLessThan(360);
      expect(m.strength).toBeGreaterThan(0);
      expect(m.strength).toBeLessThanOrEqual(1);
    }
  });

  it('is deterministic', () => {
    expect(toPainting(simulate('chaotic', 7))).toEqual(toPainting(simulate('chaotic', 7)));
    expect(rng(5)()).toBe(rng(5)());
  });

  it('stays in bounds under absurd input', () => {
    const wild: Day[] = Array.from({ length: 60 }, (_, day) => ({
      day,
      hrv: day % 2 ? 1 : 500,
      restingHr: day % 2 ? 20 : 200,
      sleepHours: day % 2 ? 0.1 : 20,
    }));
    const p = toPainting(wild);
    for (const v of [p.tilt, p.churn]) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(Math.abs(levelUnit(read(wild).level))).toBeLessThanOrEqual(1);
  });
});
