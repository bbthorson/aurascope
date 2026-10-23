import { describe, it, expect } from 'vitest';
import {
  circularMean,
  daysBetween,
  gap,
  record,
  churnOf,
  tiltOf,
  weeklyMoods,
  paintingFromCheckins,
  MAX_CHECKINS,
  type Checkin,
} from './checkins';

const day = (n: number) => new Date(Date.UTC(2026, 9, 1 + n)).toISOString().slice(0, 10);
const run = (angles: number[], start = 0): Checkin[] => angles.map((angle, i) => ({ day: day(start + i), angle }));

describe('the wheel', () => {
  it('takes the short way round', () => {
    expect(gap(350, 10)).toBe(20);
    expect(gap(0, 180)).toBe(180);
  });

  it('averages angles on a circle', () => {
    expect(circularMean([350, 10])).toBeCloseTo(0, 5);
    expect(circularMean([])).toBe(0);
  });

  it('counts calendar days across a month end', () => {
    expect(daysBetween('2026-10-30', '2026-11-02')).toBe(3);
  });
});

describe('record', () => {
  it('replaces a second answer on the same day', () => {
    const list = record(record([], day(0), 100), day(0), 200);
    expect(list).toEqual([{ day: day(0), angle: 200 }]);
  });

  it('keeps the list in day order and capped', () => {
    const shuffled = record(record([], day(3), 10), day(1), 20);
    expect(shuffled.map((c) => c.day)).toEqual([day(1), day(3)]);
    let big: Checkin[] = [];
    for (let i = 0; i < MAX_CHECKINS + 20; i++) big = record(big, day(i), 0);
    expect(big).toHaveLength(MAX_CHECKINS);
    expect(big[big.length - 1].day).toBe(day(MAX_CHECKINS + 19));
  });
});

describe('churn', () => {
  it('is zero until there are enough answers to see a pattern', () => {
    expect(churnOf(run([0, 180]), day(1))).toBe(0);
  });

  it('is low for steady answers and high for ones all over the wheel', () => {
    const steady = run([315, 320, 310, 318, 312, 316, 314]);
    const jumpy = run([0, 180, 45, 225, 90, 270, 135]);
    expect(churnOf(steady, day(6))).toBeLessThan(0.1);
    expect(churnOf(jumpy, day(6))).toBeGreaterThan(0.8);
  });

  it('only looks at the last four weeks', () => {
    const old = run([0, 180, 0, 180, 0, 180]);
    const now = run([315, 315, 315, 315], 60);
    expect(churnOf([...old, ...now], day(63))).toBe(0);
  });
});

describe('tilt', () => {
  it('is zero until there is a usual to compare with', () => {
    expect(tiltOf(run([0]), day(0))).toBe(0);
    expect(tiltOf(run([0, 180]), day(1))).toBe(0);
  });

  it('is flat on a usual day and tipped on an unusual one', () => {
    const usual = run([315, 320, 310, 315]);
    const odd = run([315, 320, 310, 135]);
    expect(tiltOf(usual, day(3))).toBeLessThan(0.1);
    expect(tiltOf(odd, day(3))).toBeGreaterThan(0.6);
  });
});

describe('weeks and the painting', () => {
  it('day one is a big soft centre and no field', () => {
    const p = paintingFromCheckins(run([90]), day(0));
    expect(p.history).toBe(0);
    expect(p.tilt).toBe(0);
    expect(p.churn).toBe(0);
    expect(p.now.angle).toBe(90);
  });

  it('with nothing recorded it paints nothing', () => {
    expect(paintingFromCheckins([], day(0))).toMatchObject({ history: 0, weeks: [] });
  });

  it('history is days since the first check-in, capped', () => {
    expect(paintingFromCheckins(run([0, 0, 0], 0), day(2)).history).toBe(2);
    expect(paintingFromCheckins(run([0], 0), day(500)).history).toBe(90);
  });

  it('a gap in visits does not turn into a mood: the earlier colour carries', () => {
    const list = [...run([315, 315]), { day: day(20), angle: 90 }];
    const weeks = weeklyMoods(list, day(20));
    expect(weeks[0].angle).toBeCloseTo(90, 5);
    expect(weeks[1].angle).toBeCloseTo(90, 5); // no check-ins in the week before: carries
    expect(weeks[weeks.length - 1].angle).toBeCloseTo(315, 5);
  });

  it('is deterministic and stays in range', () => {
    const list = run([0, 180, 45, 225, 90, 270, 135, 315, 20, 200]);
    const a = paintingFromCheckins(list, day(9));
    expect(paintingFromCheckins(list, day(9))).toEqual(a);
    for (const v of [a.tilt, a.churn]) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});
