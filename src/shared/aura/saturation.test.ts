import { describe, it, expect } from 'vitest';
import {
  saturation,
  plateInk,
  auraInk,
  plateState,
  COMFORTABLE_RUN,
  DEEP_DWELL_MS,
  type SessionRead,
} from './saturation';

const reads = (n: number, dwellMs: number): SessionRead[] =>
  Array.from({ length: n }, (_, i) => ({ at: i * 1000, dwellMs }));

describe('saturation', () => {
  it('is zero for a short run, however fast', () => {
    expect(saturation(reads(COMFORTABLE_RUN, 500))).toBe(0);
    expect(saturation([])).toBe(0);
  });

  it('climbs past the comfortable run', () => {
    const a = saturation(reads(COMFORTABLE_RUN + 3, DEEP_DWELL_MS));
    const b = saturation(reads(COMFORTABLE_RUN + 12, DEEP_DWELL_MS));
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
  });

  it('punishes shallowness, not volume', () => {
    // Same card count. The attentive reader keeps a wetter plate — this is the
    // whole thesis, and if this assertion ever flips the design is broken.
    const shallow = saturation(reads(15, 1_500));
    const deep = saturation(reads(15, 45_000));
    expect(deep).toBeLessThan(shallow);
  });

  it('stays within bounds under absurd input', () => {
    const s = saturation(reads(5000, 1));
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThanOrEqual(1);
  });
});

describe('plateInk', () => {
  it('never floors below legibility', () => {
    // A dry plate must still be readable. Saturation is a signal, not an
    // obstacle — below 0.5 the mono metadata disappears.
    expect(plateInk(1)).toBeGreaterThanOrEqual(0.5);
    expect(plateInk(5)).toBeGreaterThanOrEqual(0.5);
  });

  it('is full on a fresh plate regardless of how new the reader is', () => {
    // Resolution must not reach this function: a stranger's post should not
    // print faintly because we have not got the reader's measure yet.
    expect(plateInk(0)).toBe(1);
  });

  it('drains as the plate dries', () => {
    expect(plateInk(0.6)).toBeLessThan(plateInk(0.1));
  });
});

describe('auraInk', () => {
  it('ghosts a poorly founded aura but keeps it visible', () => {
    expect(auraInk(0)).toBe(0.25);
    expect(auraInk(100)).toBe(1);
    expect(auraInk(20)).toBeLessThan(auraInk(80));
  });
});

describe('plateState', () => {
  it('names each band', () => {
    expect(plateState(0)).toBe('fresh');
    expect(plateState(0.25)).toBe('inked');
    expect(plateState(0.5)).toBe('drying');
    expect(plateState(0.9)).toBe('dry');
  });
});
