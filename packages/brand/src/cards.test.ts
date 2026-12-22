import { describe, expect, it } from 'vitest';
import { CARDS, cardById } from './cards';
import { DAYS, moodPoint, paint, type Painting } from '@aurascope/model';
import { BAD_DAY, GAP, type Life, simulate, UNSETTLED } from '@aurascope/model/simulate';
import { CENTRE, CENTRE_Y, layout } from './field';
import { moodColor, parseHex, type RGB, strokes, toMood } from './orb';
import { washes } from './watercolour';
import { glow, waveRadius } from './waves';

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

/**
 * Every card has to say what the model says. These paint the simulated lives in
 * docs/model.md, on a phone's screen, and measure the paint, so a prettier brush
 * cannot quietly lose a meaning. Each card is reduced to the same thing: for a
 * place on the screen, how much paint is there and what colour.
 */
const TODAY = '2026-12-22';
const [W, H] = [118, 256];
const PAPER: RGB = [243, 239, 230];
// Tokens can't be read without a DOM; tokens.test.ts covers the real values.
const PALETTE: RGB[] = ['#6fa65a', '#f2c230', '#f08a2e', '#e0452b', '#b5345a', '#3b4fa0', '#6f6890', '#4fa3c7'].map(parseHex);

/** `r` from the centre, `day` back in time, how much paint, its colour, and which way it runs. */
type Spot = { r: number; day: number; amount: number; colour: RGB; grain?: number };

const seeded = () => {
  let n = 7;
  const rand = () => ((n = (Math.imul(n, 48271) >>> 0) % 2147483647) / 2147483647);
  return { rand, gauss: () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand()) };
};

/** Every pixel of a painting, placed in time. */
function pixels(p: Painting, at: (i: number) => { amount: number; colour: RGB }): Spot[] {
  const place = layout(W, H, p.tilt);
  return Array.from({ length: W * H }, (_, i) => {
    const sx = ((i % W) + 0.5) / (W / 2) - place.left;
    const sy = (Math.floor(i / W) + 0.5) / (W / 2) - place.top;
    const [x, y] = place.lay(sx, sy);
    return { r: Math.hypot(sx, sy), day: place.daysAt(x, y), ...at(i) };
  });
}

const PAINTERS: Record<string, (p: Painting) => Spot[]> = {
  classical: (p) =>
    strokes(p, W, H, seeded()).map((s) => ({
      r: Math.hypot(s.x, s.y),
      day: s.day,
      amount: s.load,
      colour: moodColor(PALETTE, toMood(p.days[s.from].mood!), PAPER),
      grain: Math.abs(Math.sin(s.heading - Math.atan2(s.y, s.x))),
    })),
  wave: (p) => {
    const { light } = glow(p, PALETTE, PAPER, W, H);
    return pixels(p, (i) => ({ amount: light[i * 4 + 3], colour: [light[i * 4], light[i * 4 + 1], light[i * 4 + 2]] }));
  },
  watercolour: (p) => {
    const { density } = washes(p, PALETTE, W, H);
    return pixels(p, (i) => {
      const d = [density[i * 3], density[i * 3 + 1], density[i * 3 + 2]];
      return { amount: (d[0] + d[1] + d[2]) / 3, colour: d.map((v) => 255 * Math.exp(-v)) as RGB };
    });
  },
};

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
const between = (spots: Spot[], from: number, to: number) => spots.filter((s) => s.day >= from && s.day < to && s.r > CENTRE * 1.5);
const amount = (spots: Spot[]) => mean(spots.map((s) => s.amount));
/** All the paint in a stretch of time: how many places have it, and how much each. */
const paintIn = (spots: Spot[], from: number, to: number) => between(spots, from, to).reduce((a, s) => a + s.amount, 0);
const colour = (spots: Spot[]) => [0, 1, 2].map((c) => mean(spots.map((s) => s.colour[c]))) as RGB;
const variety = (spots: Spot[]) => {
  const m = colour(spots);
  return Math.sqrt(mean(spots.map((s) => s.colour.reduce((a, v, c) => a + (v - m[c]) ** 2, 0))));
};
const lifeOf = (life: Life) => paint(simulate(life, TODAY, { seed: 3 }), TODAY);

it('has a painter here for every card', () => {
  expect(Object.keys(PAINTERS).sort()).toEqual(CARDS.map((c) => c.id).sort());
});

describe.each(Object.entries(PAINTERS))('the %s card', (_, draw) => {
  const steady = draw(lifeOf('steady'));

  it('paints the same picture from the same history', () => {
    expect(draw(lifeOf('steady'))).toEqual(steady);
    expect(steady.every((s) => Number.isFinite(s.amount) && s.amount >= 0 && s.colour.every(Number.isFinite))).toBe(true);
  });

  it('fills the screen, not a square in it', () => {
    const p = lifeOf('steady');
    const place = layout(W, H, p.tilt);
    for (const [x, y] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
      const edge = place.radiusAt(85, x, y);
      expect(edge).toBeGreaterThan((x ? place.left : y < 0 ? place.top : place.bottom) * 0.85);
    }
    expect(paintIn(steady, 70, DAYS)).toBeGreaterThan(0);
  });

  it('leaves the ground bare where nothing is known', () => {
    expect(draw(paint({ checkins: [] }, TODAY)).every((s) => s.amount === 0)).toBe(true);
    expect(draw(lifeOf('newcomer')).filter((s) => s.r > CENTRE * 1.4).every((s) => s.amount === 0)).toBe(true);
    const month = draw(paint({ checkins: simulate('steady', TODAY).checkins.slice(-30) }, TODAY));
    expect(paintIn(month, 5, 15)).toBeGreaterThan(0);
    expect(paintIn(month, 48, DAYS)).toBe(0);
  });

  it('paints steady and low as different colours, everywhere', () => {
    const low = draw({ ...lifeOf('lowSixMonths'), tilt: 0 });
    for (const [from, to] of [[5, 30], [30, 60], [60, 80]]) {
      const [sr, sg, sb] = colour(between(steady, from, to));
      const [lr, lg, lb] = colour(between(low, from, to));
      expect(sg).toBeGreaterThan(Math.max(sr, sb));
      expect(lb).toBeGreaterThan(Math.max(lr, lg) + 20);
    }
  });

  it('shows one bad day where it happened, and nowhere else', () => {
    const bad = draw(lifeOf('oneBadDay'));
    const change = (from: number, to: number) => {
      const [a, b] = [between(steady, from, to), between(bad, from, to)];
      if (a.length !== b.length) return Infinity;
      return mean(a.map((s, i) => Math.hypot(...s.colour.map((v, c) => v - b[i].colour[c]))));
    };
    expect(change(BAD_DAY - 5, BAD_DAY + 5)).toBeGreaterThan(3);
    expect(change(BAD_DAY + 25, DAYS)).toBeLessThan(0.5);
  });

  it('is more varied in the unsettled month than outside it', () => {
    const p = draw(lifeOf('unsettledMonth'));
    const inside = variety(between(p, UNSETTLED.from + 4, UNSETTLED.to - 4));
    expect(inside).toBeGreaterThan(1.4 * variety(between(p, 68, 85)));
    expect(inside).toBeGreaterThan(1.4 * variety(between(steady, UNSETTLED.from + 4, UNSETTLED.to - 4)));
  });

  it('thins the paint where there were no taps', () => {
    const p = draw(lifeOf('twoWeekGap'));
    expect(paintIn(p, GAP.from, GAP.from + 6) / paintIn(steady, GAP.from, GAP.from + 6)).toBeLessThan(0.55);
    expect(paintIn(p, 50, 80) / paintIn(steady, 50, 80)).toBeCloseTo(1, 1);
  });

  it('keeps calm taps calm-coloured when signals are strained, but changes the texture', () => {
    const h = simulate('strainedButCalm', TODAY, { seed: 3 });
    const strained = between(draw(paint(h, TODAY)), 4, 20);
    const plain = between(draw(paint({ checkins: h.checkins, home: h.home }, TODAY)), 4, 20);
    colour(strained).forEach((v, c) => expect(Math.abs(v - colour(plain)[c])).toBeLessThan(16));
    if (plain[0].grain !== undefined) {
      expect(mean(strained.map((s) => s.grain!))).toBeGreaterThan(1.5 * mean(plain.map((s) => s.grain!)));
    } else {
      expect(mean(strained.map((s, i) => Math.hypot(...s.colour.map((v, c) => v - plain[i].colour[c]))))).toBeGreaterThan(3);
    }
  });
});

describe.each(Object.entries(PAINTERS).filter(([id]) => id !== 'classical'))('the centre of the %s card', (_, draw) => {
  const centre = (p: Painting) => amount(draw(p).filter((s) => s.r < CENTRE * 0.6));

  it('fades when the last tap is old', () => {
    const tapped = (day: string) => paint({ checkins: [{ day, mood: moodPoint('Calm') }] }, TODAY);
    expect(centre(tapped('2026-12-01'))).toBeLessThan(centre(tapped(TODAY)) * 0.2);
  });

  it('never tilts, though the rest does', () => {
    const p = lifeOf('steady');
    const covered = (q: Painting) => draw(q).filter((s) => s.amount > 0.02).length;
    expect(centre({ ...p, tilt: 0.8 })).toBeCloseTo(centre(p), 5);
    expect(covered({ ...p, tilt: 0.8 })).toBeLessThan(covered(p) * 0.92);
  });
});

describe('the layout', () => {
  it('is the same picture at any size', () => {
    const [a, b] = [layout(118, 256), layout(1180, 2560)];
    for (const [x, y] of [[0.3, 0.4], [0, -2], [-0.7, 1]]) expect(a.daysAt(x, y)).toBeCloseTo(b.daysAt(x, y), 6);
    expect(a.top / (a.top + a.bottom)).toBeCloseTo(CENTRE_Y, 6);
  });

  it('keeps every day on the screen, in any shape', () => {
    for (const [w, h] of [[1179, 2556], [1000, 1000], [2560, 1600]]) {
      const p = layout(w, h);
      for (let a = 0; a < 6.3; a += 0.1) {
        const [x, y] = [Math.cos(a), Math.sin(a)];
        const r = p.radiusAt(DAYS, x, y);
        expect(Math.abs(x * r)).toBeLessThan(p.left);
        expect(y * r).toBeLessThan(p.bottom);
        expect(-y * r).toBeLessThan(p.top);
        expect(p.radiusAt(40, x, y)).toBeLessThan(r);
        expect(p.daysAt(x * r, y * r)).toBeCloseTo(DAYS, 6);
      }
    }
  });

  it('stays on the screen however far it tilts', () => {
    for (const tilt of [0, 0.3, 0.6, 1]) {
      const place = layout(1179, 2556, tilt);
      for (let i = 0; i < 360; i++) {
        const [x, y] = [Math.cos(i), Math.sin(i)];
        const r = place.reach(x, y);
        const [sx, sy] = place.tip(x * r, y * r);
        expect(Math.abs(sx)).toBeLessThan(place.right - 0.07);
        expect(sy).toBeGreaterThan(-place.top);
        expect(sy).toBeLessThan(place.bottom);
      }
    }
  });

  it('can be laid flat again after tilting', () => {
    const p = layout(W, H, 0.7);
    const [x, y] = p.lay(...p.tip(0.4, -1.2));
    expect([x, y].map((v) => +v.toFixed(6))).toEqual([0.4, -1.2]);
  });
});
