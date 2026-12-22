import { describe, it, expect } from 'vitest';
import { fit, needToPlanetWeights, PLANETS } from './weights';
import { zeroAxes, type Axes } from './need';

const ask = (partial: Partial<Axes>): Axes => ({ ...zeroAxes(), ...partial });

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

  it('answers a request for more energy from Mars, not the Moon', () => {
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
