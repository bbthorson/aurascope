import { describe, it, expect } from 'vitest';
import { auraBands, dominantPlate, PLANET_PLATE, PLATE_ORDER, PLATE_COUNT } from './figure';
import { PLANETS, needToPlanetWeights } from './supply-demand';
import { zeroAxes } from './need';

describe('the plates', () => {
  it('gives every planet a plate, and no two the same ink', () => {
    expect(PLATE_ORDER).toHaveLength(PLATE_COUNT);
    expect([...PLATE_ORDER].sort()).toEqual([...PLANETS].sort());
    const inks = PLANETS.map((p) => PLANET_PLATE[p]);
    expect(new Set(inks).size).toBe(inks.length);
  });

  it('prints in a fixed order, so two auras can be compared', () => {
    const calm = auraBands({ ...zeroAxes(), arousal: -80 });
    const loud = auraBands({ ...zeroAxes(), arousal: 80 });
    expect(calm.map((b) => b.planet)).toEqual(loud.map((b) => b.planet));
  });
});

describe('auraBands', () => {
  it('is the ranking, not a second set of numbers', () => {
    const axes = { ...zeroAxes(), arousal: -60, demand: 40 };
    const weights = needToPlanetWeights(axes);
    for (const band of auraBands(axes)) {
      expect(band.weight).toBe(weights[band.planet]);
    }
  });

  it('draws a plain ring for a request of nothing in particular', () => {
    const bands = auraBands(zeroAxes());
    expect(new Set(bands.map((b) => b.weight)).size).toBe(1);
    expect(bands[0].weight).toBeCloseTo(0.5, 5);
    // Nothing to stretch, so the plates print level rather than at random.
    expect(new Set(bands.map((b) => b.coverage))).toEqual(new Set([0.5]));
  });

  it('stretches the plates against each other so the mark can be read', () => {
    const bands = auraBands({ ...zeroAxes(), arousal: -70, demand: 40 });
    const spread = Math.max(...bands.map((b) => b.weight)) -
      Math.min(...bands.map((b) => b.weight));
    // The ranking weights barely differ...
    expect(spread).toBeLessThan(0.25);
    // ...but the ink laid down does, or the picture says nothing.
    expect(Math.max(...bands.map((b) => b.coverage))).toBeCloseTo(1, 5);
    expect(Math.min(...bands.map((b) => b.coverage))).toBeCloseTo(0.16, 5);
  });

  it('keeps the order of the ranking when it stretches it', () => {
    const bands = auraBands({ ...zeroAxes(), novelty: 60, arousal: -30 });
    const byWeight = [...bands].sort((a, b) => b.weight - a.weight).map((b) => b.planet);
    const byInk = [...bands].sort((a, b) => b.coverage - a.coverage).map((b) => b.planet);
    expect(byInk).toEqual(byWeight);
  });

  it('lays down most of the plate that answers the ask', () => {
    // Saturn is the row that is quiet, heavy and effortful.
    expect(dominantPlate({ ...zeroAxes(), demand: 90, arousal: -40 })).toBe('saturn');
    // Mars is loud and activating.
    expect(dominantPlate({ ...zeroAxes(), arousal: 90 })).toBe('mars');
  });

  it('stays inside the range the mark can print', () => {
    for (const axes of [zeroAxes(), { ...zeroAxes(), arousal: 100, novelty: -100 }]) {
      for (const band of auraBands(axes)) {
        expect(band.weight).toBeGreaterThan(0);
        expect(band.weight).toBeLessThanOrEqual(1);
        // Every plate reaches the sheet: nothing is dropped entirely.
        expect(band.coverage).toBeGreaterThanOrEqual(0.16);
        expect(band.coverage).toBeLessThanOrEqual(1);
      }
    }
  });
});
