import { afterEach, describe, it, expect, vi } from 'vitest';
import { daysBetween, loadSaved, record, save, MAX_CHECKINS, type Checkin } from './checkins';

const day = (n: number) => new Date(Date.UTC(2026, 9, 1 + n)).toISOString().slice(0, 10);

describe('days', () => {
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

describe('what this device remembers', () => {
  const store = (initial?: unknown) => {
    let raw = initial === undefined ? null : JSON.stringify(initial);
    vi.stubGlobal('localStorage', { getItem: () => raw, setItem: (_: string, v: string) => (raw = v) });
  };
  afterEach(() => vi.unstubAllGlobals());

  it('keeps their usual, and when it was asked', () => {
    store();
    const saved = { checkins: [{ day: day(0), angle: 315 }], card: 'wave' as const, home: { v: 0.6, a: -0.6 }, homeAsked: day(0) };
    save(saved);
    expect(loadSaved()).toEqual(saved);
  });

  it('drops a damaged usual and keeps the rest', () => {
    for (const home of [null, 'Calm', { v: 0.6 }, { v: 9, a: 0 }]) {
      store({ checkins: [{ day: day(0), angle: 315 }], card: 'wave', home, homeAsked: 'soon' });
      expect(loadSaved()).toEqual({ checkins: [{ day: day(0), angle: 315 }], card: 'wave' });
    }
  });
});
