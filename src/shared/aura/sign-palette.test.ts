import { describe, expect, it } from 'vitest';
import { chartWeeks, SIGN_MOOD } from './sign-palette';

const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

describe('sign palette', () => {
  it('places every sign on the wheel', () => {
    for (const sign of SIGNS) {
      const m = SIGN_MOOD[sign];
      expect(m, sign).toBeDefined();
      expect(m.angle).toBeGreaterThanOrEqual(0);
      expect(m.angle).toBeLessThan(360);
    }
  });

  it('gives no two signs the same colour', () => {
    expect(new Set(SIGNS.map((s) => SIGN_MOOD[s].angle)).size).toBe(12);
  });

  it('paints rising inside, then moon, then sun at the edge', () => {
    const w = chartWeeks('Leo', 'Pisces', 'Virgo');
    expect(w[0]).toBe(SIGN_MOOD.Virgo);
    expect(w[4]).toBe(SIGN_MOOD.Pisces);
    expect(w[w.length - 1]).toBe(SIGN_MOOD.Leo);
  });

  it('lets the sun paint everything when the rest is unknown', () => {
    expect(new Set(chartWeeks('Leo'))).toEqual(new Set([SIGN_MOOD.Leo]));
  });
});
