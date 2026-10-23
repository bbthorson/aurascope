import { describe, it, expect } from 'vitest';
import { postTension, dailyTension, readFeed, MIN_DAYS, MIN_POSTS_PER_DAY, type FeedPost, type DayTension } from './consumption';

const dayOf = (iso: string) => iso.slice(0, 10);
const date = (n: number) => new Date(Date.UTC(2026, 9, 1 + n)).toISOString().slice(0, 10);

const TENSE = 'so much anger and fight in the news about this protest today';
const SOFT = 'a quiet afternoon of poetry and love and beauty in the design';

const posts = (n: number, kind: string, count = MIN_POSTS_PER_DAY): FeedPost[] =>
  Array.from({ length: count }, (_, i) => ({ text: kind, createdAt: `${date(n)}T1${i % 10}:00:00Z` }));

/** A day with a given mix: `tense` of `total` posts are the tense kind. */
const mixed = (n: number, tense: number, total = 8): FeedPost[] => [
  ...posts(n, TENSE, tense),
  ...posts(n, SOFT, total - tense),
];

const days = (tensions: number[], start = 0): DayTension[] =>
  tensions.map((tension, i) => ({ day: date(start + i), tension, posts: 8 }));

describe('postTension', () => {
  it('scores a loud, heavy post above a soft one', () => {
    expect(postTension(TENSE)!).toBeGreaterThan(postTension(SOFT)!);
  });

  it('has nothing to say about a post with no matches, or too little text', () => {
    expect(postTension('lorem ipsum dolor sit amet consectetur')).toBeNull();
    expect(postTension('anger')).toBeNull();
    expect(postTension(undefined)).toBeNull();
  });
});

describe('dailyTension', () => {
  it('drops a day with too few scored posts instead of scoring it zero', () => {
    const all = [...posts(0, TENSE, MIN_POSTS_PER_DAY), ...posts(1, TENSE, MIN_POSTS_PER_DAY - 1)];
    const out = dailyTension(all, dayOf);
    expect(out.map((d) => d.day)).toEqual([date(0)]);
  });

  it('ignores posts that classify as nothing, and bad timestamps', () => {
    const junk: FeedPost[] = [
      { text: 'lorem ipsum dolor sit amet consectetur', createdAt: `${date(0)}T10:00:00Z` },
      { text: TENSE, createdAt: 'not a date' },
    ];
    expect(dailyTension([...junk, ...posts(0, TENSE)], dayOf)[0].posts).toBe(MIN_POSTS_PER_DAY);
  });

  it('averages a day and sorts days oldest first', () => {
    const out = dailyTension([...mixed(2, 8), ...mixed(1, 0)], dayOf);
    expect(out.map((d) => d.day)).toEqual([date(1), date(2)]);
    expect(out[1].tension).toBeGreaterThan(out[0].tension);
  });
});

describe('readFeed', () => {
  it('says plainly when there is not enough to read', () => {
    const r = readFeed(days([0.3, 0.3, 0.3]), date(2));
    expect(r.painting).toBeNull();
    expect(r.because).toMatch(/Only 3 days/);
    expect(MIN_DAYS).toBeGreaterThan(3);
  });

  it('reads a steady feed as flat: no tilt, little churn', () => {
    const steady = days(Array.from({ length: 21 }, (_, i) => 0.3 + (i % 3) * 0.005));
    const r = readFeed(steady, date(20));
    expect(r.painting!.tilt).toBeLessThan(0.15);
    expect(r.painting!.churn).toBeLessThan(0.3);
  });

  it('reads two sharply tenser days after a calm run as warm and tipped', () => {
    const t = [...Array.from({ length: 19 }, (_, i) => 0.1 + (i % 3) * 0.01), 0.55, 0.55];
    const r = readFeed(days(t), date(20));
    expect(r.because).toMatch(/more tense/);
    expect(r.painting!.now.angle).toBeGreaterThan(30);
    expect(r.painting!.now.angle).toBeLessThanOrEqual(135);
    expect(r.painting!.tilt).toBeGreaterThan(0.2);
  });

  it('reads a calmer stretch as cool', () => {
    const t = [...Array.from({ length: 19 }, (_, i) => 0.4 + (i % 3) * 0.01), 0.05, 0.05];
    const r = readFeed(days(t), date(20));
    expect(r.because).toMatch(/calmer/);
    expect(r.painting!.now.angle).toBeGreaterThan(300);
  });

  it('churns when the feed swings day to day', () => {
    const swing = days(Array.from({ length: 21 }, (_, i) => (i % 2 ? 0.55 : 0.05)));
    const steady = days(Array.from({ length: 21 }, (_, i) => 0.3 + (i % 3) * 0.005));
    expect(readFeed(swing, date(20)).painting!.churn).toBeGreaterThan(readFeed(steady, date(20)).painting!.churn + 0.4);
  });

  it('does not turn a gap in the feed into a score', () => {
    const t = days(Array.from({ length: 21 }, () => 0.3));
    const gappy = t.filter((_, i) => i < 8 || i > 14);
    const r = readFeed(gappy, date(20));
    expect(r.painting).not.toBeNull();
    expect(r.painting!.weeks.length).toBeGreaterThan(0);
    for (const w of r.painting!.weeks) expect(Number.isFinite(w.angle)).toBe(true);
  });

  it('stays in range and is deterministic', () => {
    const wild = days(Array.from({ length: 30 }, (_, i) => (i % 2 ? 1 : 0)));
    const a = readFeed(wild, date(29));
    expect(readFeed(wild, date(29))).toEqual(a);
    for (const v of [a.painting!.tilt, a.painting!.churn]) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});
