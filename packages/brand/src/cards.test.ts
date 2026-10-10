import { describe, expect, it } from 'vitest';
import { CARDS, cardById } from './cards';
import { waveRadius } from './waves';

describe('cards', () => {
  it('have unique ids, names and a painter each', () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);
    expect(new Set(CARDS.map((c) => c.name)).size).toBe(CARDS.length);
    for (const c of CARDS) expect(typeof c.paint).toBe('function');
  });

  it('fall back to the first card for an unknown id', () => {
    expect(cardById('wave').id).toBe('wave');
    expect(cardById('nope').id).toBe(CARDS[0].id);
  });
});

describe('waveRadius', () => {
  it('is a plain circle with no ripple', () => {
    for (const th of [0, 1, 2, 4]) expect(waveRadius(100, th, 0, 0.3)).toBe(100);
  });

  it('never strays further than the ripple allows', () => {
    for (let th = 0; th < Math.PI * 2; th += 0.1) {
      const r = waveRadius(100, th, 0.05, 1.2);
      expect(r).toBeGreaterThanOrEqual(95);
      expect(r).toBeLessThanOrEqual(105);
    }
  });
});
