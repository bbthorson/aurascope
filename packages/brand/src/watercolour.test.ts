import { describe, expect, it } from 'vitest';
import { DAYS, moodPoint, paint, type Painting } from '@aurascope/model';
import { BAD_DAY, GAP, type Life, simulate, UNSETTLED } from '@aurascope/model/simulate';
import { parseHex, type RGB } from './orb';
import { CENTRE, radiusOf, washes } from './watercolour';

/**
 * A card has to say what the model says. These paint the simulated lives in
 * docs/model.md and measure the paint, so a prettier brush cannot quietly lose
 * a meaning. Tilted lives are measured flat, so that radius is time.
 */
const TODAY = '2026-12-22';
const SIZE = 180;
// Tokens can't be read without a DOM; tokens.test.ts covers the real values.
const PALETTE: RGB[] = ['#6fa65a', '#f2c230', '#f08a2e', '#e0452b', '#b5345a', '#3b4fa0', '#6f6890', '#4fa3c7'].map(parseHex);

const life = (name: Life, seed = 3): Painting => {
  const h = simulate(name, TODAY, { seed });
  return paint(h, TODAY);
};
const lay = (p: Painting, tilt = 0) => washes({ ...p, tilt }, PALETTE, SIZE).density;

/** The density of every pixel whose radius falls between two ages in days. */
function ring(density: Float32Array, from: number, to: number): RGB[] {
  return between(density, radiusOf(from), radiusOf(to));
}
function between(density: Float32Array, lo: number, hi: number): RGB[] {
  const out: RGB[] = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const r = Math.hypot(((x + 0.5) / SIZE) * 2 - 1, ((y + 0.5) / SIZE) * 2 - 1);
      const i = (y * SIZE + x) * 3;
      if (r >= lo && r < hi) out.push([density[i], density[i + 1], density[i + 2]]);
    }
  }
  return out;
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const amount = (px: RGB[]) => mean(px.map((d) => d[0] + d[1] + d[2]));
const colour = (px: RGB[]): RGB => [0, 1, 2].map((c) => mean(px.map((d) => Math.exp(-d[c])))) as RGB;
/** How much the hue varies from place to place: spread of each pixel's share of density per channel. */
const variety = (px: RGB[]) => {
  const shares = px.filter((d) => d[0] + d[1] + d[2] > 0.05).map((d) => d.map((v) => v / (d[0] + d[1] + d[2])));
  return mean([0, 1, 2].map((c) => {
    const m = mean(shares.map((s) => s[c]));
    return Math.sqrt(mean(shares.map((s) => (s[c] - m) ** 2)));
  }));
};

const steady = lay(life('steady'));

describe('the Watercolour card', () => {
  it('paints the same picture from the same history, and another from another seed', () => {
    expect(lay(life('steady'))).toEqual(steady);
    expect(washes({ ...life('steady'), tilt: 0 }, PALETTE, SIZE, 8).density).not.toEqual(steady);
  });

  it('paints no pixel with a number that is not a density', () => {
    expect(steady.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
  });

  it('leaves the paper bare with no check-ins, and around a new person', () => {
    expect(lay(paint({ checkins: [] }, TODAY)).every((v) => v === 0)).toBe(true);
    const p = lay(life('newcomer'));
    expect(amount(between(p, 0, CENTRE * 0.6))).toBeGreaterThan(0.5);
    expect(amount(between(p, CENTRE * 1.4, 1.5))).toBe(0);
  });

  it('stops where history stops', () => {
    const checkins = simulate('steady', TODAY).checkins.slice(-30);
    const p = lay(paint({ checkins }, TODAY));
    expect(amount(ring(p, 5, 20))).toBeGreaterThan(0.5);
    expect(amount(between(p, radiusOf(30) + 0.14, 1.5))).toBe(0);
  });

  it('paints steady and low as different colours, everywhere', () => {
    const low = lay(life('lowSixMonths'));
    for (const [from, to] of [[5, 30], [30, 60], [60, 80]]) {
      const [sr, sg, sb] = colour(ring(steady, from, to));
      const [lr, lg, lb] = colour(ring(low, from, to));
      expect(sg).toBeGreaterThan(sr);
      expect(sg).toBeGreaterThan(sb);
      expect(lb).toBeGreaterThan(lr + 0.15);
      expect(lb).toBeGreaterThan(lg + 0.15);
    }
  });

  it('shows one bad day where it happened, and nowhere else', () => {
    const bad = lay(life('oneBadDay'));
    const change = (from: number, to: number) => {
      const a = ring(bad, from, to);
      return mean(ring(steady, from, to).map((d, i) => Math.abs(d[0] - a[i][0]) + Math.abs(d[1] - a[i][1]) + Math.abs(d[2] - a[i][2])));
    };
    expect(change(BAD_DAY - 6, BAD_DAY + 6)).toBeGreaterThan(0.05);
    expect(change(BAD_DAY + 25, DAYS)).toBeLessThan(0.002);
  });

  it('is more varied in the unsettled month than outside it', () => {
    const p = lay(life('unsettledMonth'));
    const inside = variety(ring(p, UNSETTLED.from + 4, UNSETTLED.to - 4));
    expect(inside).toBeGreaterThan(1.5 * variety(ring(p, 70, 88)));
    expect(inside).toBeGreaterThan(1.5 * variety(ring(steady, UNSETTLED.from + 4, UNSETTLED.to - 4)));
  });

  it('thins the paint where there were no taps', () => {
    const p = lay(life('twoWeekGap'));
    const kept = amount(ring(p, GAP.from, GAP.from + 6)) / amount(ring(steady, GAP.from, GAP.from + 6));
    expect(kept).toBeLessThan(0.6);
    expect(amount(ring(p, 50, 80)) / amount(ring(steady, 50, 80))).toBeCloseTo(1, 1);
  });

  it('keeps calm taps calm-coloured when signals are strained, but changes the texture', () => {
    const h = simulate('strainedButCalm', TODAY, { seed: 3 });
    const strained = ring(lay(paint(h, TODAY)), 4, 20);
    const plain = ring(lay(paint({ checkins: h.checkins, home: h.home }, TODAY)), 4, 20);
    const [a, b] = [colour(strained), colour(plain)];
    a.forEach((v, c) => expect(Math.abs(v - b[c])).toBeLessThan(0.06));
    expect(mean(strained.map((d, i) => Math.abs(d[0] - plain[i][0])))).toBeGreaterThan(0.03);
  });

  it('tips the disc, and never the centre', () => {
    const p = life('steady');
    const tipped = lay(p, 0.8);
    expect(between(tipped, 0, CENTRE * 0.6)).toEqual(between(steady, 0, CENTRE * 0.6));
    const covered = (d: Float32Array) => ring(d, 0, DAYS).filter((q) => q[0] + q[1] + q[2] > 0).length;
    expect(covered(tipped)).toBeLessThan(covered(steady) * 0.9);
  });

  it('paints an old tap faint', () => {
    const at = (n: number) => {
      const checkins = [{ day: n ? '2026-12-01' : TODAY, mood: moodPoint('Calm') }];
      return amount(between(lay(paint({ checkins }, TODAY)), 0, CENTRE * 0.6));
    };
    expect(at(21)).toBeLessThan(at(0) * 0.2);
  });
});
