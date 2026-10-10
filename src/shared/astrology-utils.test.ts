import { describe, it, expect } from 'vitest';
import { AstroTime, Horizon, Observer } from 'astronomy-engine';
import {
  getZodiacSignFromDegrees,
  getElementFromSign,
  calculateNatalChart,
  ascendant,
  moonAndRising,
  sunSign,
  zonedTimeToUtc,
} from './astrology-utils';

describe('Astrology Utilities', () => {
  describe('getZodiacSignFromDegrees', () => {
    it('should map ecliptic longitude degrees to the correct zodiac sign', () => {
      expect(getZodiacSignFromDegrees(0)).toBe('Aries');
      expect(getZodiacSignFromDegrees(15)).toBe('Aries');
      expect(getZodiacSignFromDegrees(30)).toBe('Taurus');
      expect(getZodiacSignFromDegrees(75)).toBe('Gemini');
      expect(getZodiacSignFromDegrees(105)).toBe('Cancer');
      expect(getZodiacSignFromDegrees(135)).toBe('Leo');
      expect(getZodiacSignFromDegrees(165)).toBe('Virgo');
      expect(getZodiacSignFromDegrees(195)).toBe('Libra');
      expect(getZodiacSignFromDegrees(225)).toBe('Scorpio');
      expect(getZodiacSignFromDegrees(255)).toBe('Sagittarius');
      expect(getZodiacSignFromDegrees(285)).toBe('Capricorn');
      expect(getZodiacSignFromDegrees(315)).toBe('Aquarius');
      expect(getZodiacSignFromDegrees(345)).toBe('Pisces');
    });

    it('should handle wrapping for degrees outside [0, 360)', () => {
      expect(getZodiacSignFromDegrees(365)).toBe('Aries');
      expect(getZodiacSignFromDegrees(-15)).toBe('Pisces');
      expect(getZodiacSignFromDegrees(720)).toBe('Aries');
    });
  });

  describe('getElementFromSign', () => {
    it('should map zodiac signs to their correct elemental categories', () => {
      expect(getElementFromSign('Aries')).toBe('Fire');
      expect(getElementFromSign('Leo')).toBe('Fire');
      expect(getElementFromSign('Sagittarius')).toBe('Fire');

      expect(getElementFromSign('Taurus')).toBe('Earth');
      expect(getElementFromSign('Virgo')).toBe('Earth');
      expect(getElementFromSign('Capricorn')).toBe('Earth');

      expect(getElementFromSign('Gemini')).toBe('Air');
      expect(getElementFromSign('Libra')).toBe('Air');
      expect(getElementFromSign('Aquarius')).toBe('Air');

      expect(getElementFromSign('Cancer')).toBe('Water');
      expect(getElementFromSign('Scorpio')).toBe('Water');
      expect(getElementFromSign('Pisces')).toBe('Water');
    });
  });

  describe('calculateNatalChart', () => {
    it('should calculate the correct Sun sign for a known historical date (Jan 1, 1980)', () => {
      // On Jan 1, 1980, the Sun is in Capricorn
      const chart = calculateNatalChart('1980-01-01', '12:00', 40.7128, -74.0060);
      expect(chart.sun.sign).toBe('Capricorn');
      expect(chart.sun.element).toBe('Earth');
    });

    it('should calculate the correct Sun sign for a mid-year date (Jul 15, 1995)', () => {
      // On Jul 15, 1995, the Sun is in Cancer
      const chart = calculateNatalChart('1995-07-15', '08:30', 51.5074, -0.1278); // London
      expect(chart.sun.sign).toBe('Cancer');
      expect(chart.sun.element).toBe('Water');
    });

    it('should calculate placements for Moon and outer/inner planets', () => {
      const chart = calculateNatalChart('1990-05-15', '18:45', 34.0522, -118.2437); // Los Angeles
      expect(chart.sun.sign).toBe('Taurus');
      expect(chart.moon.sign).toBeDefined();
      expect(chart.mercury.sign).toBeDefined();
      expect(chart.venus.sign).toBeDefined();
      expect(chart.mars.sign).toBeDefined();
      expect(chart.saturn.sign).toBeDefined();
    });
  });
});

describe('birth-chart helpers', () => {
  it('reads a birth time in its own timezone, daylight saving included', () => {
    // London in July is BST, UTC+1.
    expect(zonedTimeToUtc('1995-07-15', '08:30', 'Europe/London').toISOString()).toBe('1995-07-15T07:30:00.000Z');
    // London in January is GMT.
    expect(zonedTimeToUtc('1995-01-15', '08:30', 'Europe/London').toISOString()).toBe('1995-01-15T08:30:00.000Z');
    // Los Angeles in May is PDT, UTC-7.
    expect(zonedTimeToUtc('1990-05-15', '18:45', 'America/Los_Angeles').toISOString()).toBe('1990-05-16T01:45:00.000Z');
  });

  it('puts the ascendant on the eastern horizon', () => {
    // Convert the ascendant's ecliptic point to sky coordinates and ask the
    // ephemeris where it is: it should be on the horizon, in the east.
    const e = 23.4393 * (Math.PI / 180);
    for (const [iso, lat, lon] of [
      ['1995-07-15T07:30:00Z', 51.5074, -0.1278],
      ['1990-05-16T01:45:00Z', 34.0522, -118.2437],
      ['2010-12-01T22:10:00Z', -33.8688, 151.2093],
    ] as const) {
      const t = new Date(iso);
      const l = ascendant(t, lat, lon) * (Math.PI / 180);
      const ra = Math.atan2(Math.sin(l) * Math.cos(e), Math.cos(l)) / (Math.PI / 180);
      const dec = Math.asin(Math.sin(e) * Math.sin(l)) / (Math.PI / 180);
      const hor = Horizon(new AstroTime(t), new Observer(lat, lon, 0), (((ra % 360) + 360) % 360) / 15, dec);
      expect(Math.abs(hor.altitude)).toBeLessThan(0.6);
      expect(hor.azimuth).toBeGreaterThan(0);
      expect(hor.azimuth).toBeLessThan(180);
    }
  });

  it('turns the rising sign through the whole zodiac in a day', () => {
    const seen = new Set<number>();
    for (let h = 0; h < 24; h += 0.5) {
      const t = new Date(Date.UTC(2000, 0, 1) + h * 3600_000);
      seen.add(Math.floor(ascendant(t, 51.5, -0.13) / 30));
    }
    expect(seen.size).toBe(12);
  });

  it('gives the sun sign from a date alone', () => {
    expect(sunSign('1990-08-01')).toBe('Leo');
    expect(sunSign('1990-01-01')).toBe('Capricorn');
  });

  it('gives moon and rising for a time and place', () => {
    const r = moonAndRising('1995-07-15', '08:30', { lat: 51.5074, lon: -0.1278, timeZone: 'Europe/London' });
    expect(typeof r.moon).toBe('string');
    expect(typeof r.rising).toBe('string');
  });
});
