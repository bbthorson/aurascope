import { describe, expect, it } from 'vitest';
import { chartWeeks, drift, SIGN_MOOD, tiltFor } from './sign-palette';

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

describe('drift', () => {
  const palette = [SIGN_MOOD.Leo, SIGN_MOOD.Pisces, SIGN_MOOD.Virgo];

  it('is zero when how you are is one of your own colours', () => {
    expect(drift(SIGN_MOOD.Pisces, palette)).toBe(0);
  });

  it('measures to the nearest colour, the short way round', () => {
    // Leo sits at 80°; 350° is 18° from Virgo (348°) the long way, 2° the short.
    expect(drift({ angle: 350, strength: 1 }, palette)).toBeCloseTo(2 / 180);
  });

  it('tips the painting more the further off you are, and caps it', () => {
    expect(tiltFor(0)).toBe(0);
    expect(tiltFor(0.25)).toBeGreaterThan(tiltFor(0.1));
    expect(tiltFor(1)).toBe(0.85);
  });
});
