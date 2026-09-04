import { describe, it, expect } from 'vitest';
import { classifyText } from '../feed-builder';
import { observeNeed, PUBLIC_ONLY_CEILING } from './observe';
import { fit, needToPlanetWeights, PLANETS, axisProfile } from './supply-demand';
import { zeroAxes, type Axes } from './need';

/**
 * Every account in this file is invented. No real person's posts appear here
 * and no real person's aura is asserted — `aura-schema.md` rail 5: computing an
 * aura from public posts is fine for showing someone their own, and is not
 * licence to publish a claim about anyone who has not opted in. A fixture file
 * in a public repo asserting what a named third party is asking for would be
 * exactly that publication.
 */

const ask = (partial: Partial<Axes>): Axes => ({ ...zeroAxes(), ...partial });

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-09-01T12:00:00.000Z');
const daysAgo = (n: number) => new Date(NOW.getTime() - n * DAY).toISOString();

const MOON_POST = 'feeling cozy and slow this evening';
const MARS_POST = 'another fight about the same protest again';

describe('the supply/demand join', () => {
  it('invents no preference for someone who asked for nothing', () => {
    // The load-bearing property of the midpoint. A need of all zeros must come
    // out as equal weights — the unfiltered ordering — rather than as some
    // house default dressed up as the person's request.
    const weights = needToPlanetWeights(zeroAxes());
    for (const planet of PLANETS) expect(weights[planet]).toBe(0.5);
  });

  it('serves "hard but calm" from Saturn, which is the request nothing else serves', () => {
    // aura-schema.md: demand and arousal are kept apart precisely so this ask
    // is expressible. If the join collapsed them, this test would fail.
    const weights = needToPlanetWeights(ask({ arousal: -60, demand: 60 }));
    const ranked = [...PLANETS].sort((a, b) => weights[b] - weights[a]);
    expect(ranked[0]).toBe('saturn');
    expect(weights.saturn).toBeGreaterThan(weights.mars);
    expect(weights.saturn).toBeGreaterThan(weights.mercury);
  });

  it('serves "calm and restful" from the Moon instead — the same arousal, opposite demand', () => {
    const weights = needToPlanetWeights(ask({ arousal: -60, demand: -60 }));
    const ranked = [...PLANETS].sort((a, b) => weights[b] - weights[a]);
    expect(ranked[0]).toBe('moon');
    expect(weights.moon).toBeGreaterThan(weights.saturn);
  });

  it('reads the same table both ways', () => {
    // A bag of nothing but Mars posts profiles as exactly the Mars row, and
    // Mars answers a request for more arousal. One table, two directions.
    expect(axisProfile({ mars: 7 })).toEqual({
      arousal: 80,
      valence: 30,
      novelty: 0,
      demand: -10,
      company: 30,
    });
    expect(fit('mars', ask({ arousal: 100 }))).toBeGreaterThan(0);
    expect(fit('moon', ask({ arousal: 100 }))).toBeLessThan(0);
  });

  it('keeps every weight inside the range the feed builder expects', () => {
    const extreme = ask({ arousal: -100, valence: -100, novelty: -100, demand: -100, company: -100 });
    for (const planet of PLANETS) {
      expect(needToPlanetWeights(extreme)[planet]).toBeGreaterThan(0);
      expect(needToPlanetWeights(extreme)[planet]).toBeLessThanOrEqual(1);
    }
  });
});

describe('reading a need from public posts', () => {
  const post = (text: string, days: number) => ({ text, createdAt: daysAgo(days) });

  /** A season of quiet, then a fortnight of shouting. */
  const shifted = [
    ...Array.from({ length: 10 }, (_, i) => post(MOON_POST, 60 - i * 2)),
    ...Array.from({ length: 10 }, (_, i) => post(MARS_POST, 10 - i)),
  ];

  it('asks for calm when the recent half runs louder than the account’s own baseline', () => {
    const { need, note } = observeNeed(shifted, classifyText, NOW);
    expect(need.axes.arousal).toBeLessThan(-40);
    expect(need.source).toBe('observed');
    expect(need.figure).toBe('Waning Mars');
    expect(note).toContain('Mars');
    expect(note).toContain('calmer');
  });

  it('asks for the opposite when the shift runs the other way', () => {
    const reversed = [
      ...Array.from({ length: 10 }, (_, i) => post(MARS_POST, 60 - i * 2)),
      ...Array.from({ length: 10 }, (_, i) => post(MOON_POST, 10 - i)),
    ];
    expect(observeNeed(reversed, classifyText, NOW).need.axes.arousal).toBeGreaterThan(40);
  });

  it('never claims to know more than public posts can support', () => {
    // docs/social.md: computed from public posts alone is LOW resolution, and
    // principle 3 forbids flooring it upward to look impressive. Resolution
    // drives auraInk(), so a dishonest number here prints a confident aura we
    // have not earned.
    const rich = Array.from({ length: 200 }, (_, i) => post(i % 2 ? MOON_POST : MARS_POST, 400 - i));
    expect(observeNeed(rich, classifyText, NOW).need.resolution).toBeLessThanOrEqual(
      PUBLIC_ONLY_CEILING,
    );
  });

  it('prints faintly from a thin repo, and asks for nothing it cannot support', () => {
    const thin = [post(MOON_POST, 1), post(MARS_POST, 0), post(MOON_POST, 0)];
    const { need, basis } = observeNeed(thin, classifyText, NOW);

    expect(need.resolution).toBeLessThan(5);
    // The gain is scaled by the same evidence as the resolution, so a repo this
    // thin cannot produce a strong ask however far apart its two posts look.
    for (const value of Object.values(need.axes)) expect(Math.abs(value)).toBeLessThanOrEqual(2);
    expect(basis.classified).toBe(3);
    expect(basis.spanDays).toBe(1);
  });

  it('says so when there is nothing to read at all', () => {
    const { need, note, basis } = observeNeed([], classifyText, NOW);
    expect(need.resolution).toBe(0);
    expect(need.axes).toEqual(zeroAxes());
    expect(need.figure).toBe('Unprinted');
    expect(note).toContain('No public posts');
    expect(basis).toEqual({ posts: 0, classified: 0, recent: 0, baseline: 0, spanDays: 0 });
  });

  it('always produces a figure and a sentence, both printable on a card', () => {
    // phenotyping.md rail 9 as a test: if we cannot say why the aura sits where
    // it does in one sentence, we should not have computed it. `figure` also has
    // to stay inside the lexicon's 64-character cap or the record will not write.
    for (const posts of [[], shifted, [post(MARS_POST, 0)]]) {
      const { need, note } = observeNeed(posts, classifyText, NOW);
      expect(need.figure).toBeTruthy();
      expect(need.figure!.length).toBeLessThanOrEqual(64);
      expect(note.length).toBeGreaterThan(0);
      expect(note.length).toBeLessThan(160);
      expect(note.split('. ').length).toBe(1);
    }
  });

  it('expires, because a stale need is misinformation', () => {
    const { need } = observeNeed(shifted, classifyText, NOW);
    expect(Date.parse(need.expiresAt)).toBeGreaterThan(Date.parse(need.settledAt));
    expect(Date.parse(need.expiresAt)).toBeLessThan(NOW.getTime() + 7 * DAY);
  });

  it('drops posts it cannot date rather than guessing at an order', () => {
    const undated = [{ text: MARS_POST, createdAt: 'not a date' }];
    expect(observeNeed(undated, classifyText, NOW).basis.classified).toBe(0);
  });
});
