/**
 * What every card shares: where things go, and how a reading is read.
 *
 * A wallpaper is not square, so the painting is not a disc. Today is a round
 * centre; time runs outward from it in every direction and arrives at the edge
 * of the screen, whatever its shape, thirteen weeks back. The rings start round
 * and take on the screen's shape as they grow.
 *
 * Positions are in units of half the screen's short side, measured from the
 * centre, so a small preview and a full-size wallpaper are the same picture.
 */

import { DAYS, type Painting, WEEKS } from '@aurascope/model';

/** The radius of today's centre. */
export const CENTRE = 0.26;
/** Where the centre sits, down the height: a little low, under a lock screen's clock. */
export const CENTRE_Y = 0.6;
/** Bare ground left around the oldest day. */
const MARGIN = 0.08;

export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const hash = (x: number, y: number) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** Smooth noise, 0 to 1. `period` makes it repeat, for tiling. */
export function noise(x: number, y: number, period = 0): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const f = x - i;
  const g = y - j;
  const u = f * f * (3 - 2 * f);
  const v = g * g * (3 - 2 * g);
  const w = (n: number) => (period ? n % period : n);
  const a = hash(w(i), w(j));
  const b = hash(w(i + 1), w(j));
  const c = hash(w(i), w(j + 1));
  const d = hash(w(i + 1), w(j + 1));
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

/** Noise at several scales at once, 0 to 1. */
export function fbm(x: number, y: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
    amp *= 0.5;
  }
  return sum / (1 - 0.5 ** octaves);
}

export type Layout = {
  /** The screen's edges, as distances from the centre. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** How far the oldest day is in this direction. The direction need not be unit length. */
  reach: (x: number, y: number) => number;
  /** How many days back a place is; below 0 inside the centre, over `DAYS` past the edge. */
  daysAt: (x: number, y: number) => number;
  /** The radius of a day in this direction. */
  radiusAt: (daysAgo: number, x: number, y: number) => number;
  /** From the painting laid flat to the screen, and back. The same when nothing is tilted. */
  tip: (x: number, y: number) => [number, number];
  lay: (x: number, y: number) => [number, number];
};

/** Lay a painting out on a screen this shape. */
export function layout(width: number, height: number, tilt = 0, centerY = CENTRE_Y): Layout {
  const unit = Math.min(width, height) / 2;
  const side = width / 2 / unit;
  const top = (height * centerY) / unit;
  const bottom = (height * (1 - centerY)) / unit;

  const reach = (x: number, y: number) => {
    const r = Math.hypot(x, y) || 1;
    const across = Math.abs(x / r) / (side - MARGIN);
    const along = Math.abs(y / r) / ((y < 0 ? top : bottom) - MARGIN);
    // Between an ellipse and a rectangle, like the corners of a phone.
    return (across ** 4 + along ** 4) ** (-1 / 4);
  };

  // Tilting presses the painting flat along one slanted direction.
  const press = Math.cos(clamp(tilt) * 0.95);
  const nx = -Math.sin(0.25);
  const ny = Math.cos(0.25);
  const along = (x: number, y: number, by: number): [number, number] => {
    const d = (x * nx + y * ny) * by;
    return [x + d * nx, y + d * ny];
  };
  // The slant also slides the ends sideways, so draw it in just enough to stay on
  // the screen.
  let widest = side - MARGIN;
  for (let i = 0; i < 180; i++) {
    const x = Math.cos((i / 90) * Math.PI);
    const y = Math.sin((i / 90) * Math.PI);
    const r = reach(x, y);
    widest = Math.max(widest, Math.abs(along(x * r, y * r, press - 1)[0]));
  }
  const fit = (side - MARGIN) / widest;

  return {
    left: side,
    right: side,
    top,
    bottom,
    reach,
    daysAt: (x, y) => ((Math.hypot(x, y) - CENTRE) / (reach(x, y) - CENTRE)) * DAYS,
    radiusAt: (daysAgo, x, y) => CENTRE + (daysAgo / DAYS) * (reach(x, y) - CENTRE),
    tip: (x, y) => along(x * fit, y * fit, press - 1),
    lay: (x, y) => along(x / fit, y / fit, 1 / press - 1),
  };
}

export type Reader = {
  /** Days that are known, counting back from today. Beyond them the ground is bare. */
  count: number;
  /** 0 to 1: how much paint a day gets. Thin has to look thin, so doubt counts for more than its share. */
  strengthAt: (daysAgo: number) => number;
  /** 0 to 1: how rough a day looks. Everyday movement sits near 0.2 and is drawn even. */
  roughAt: (daysAgo: number) => number;
};

/** Read a painting the same way in every card. */
export function reader({ days, weeks }: Painting): Reader {
  const firstUnknown = days.findIndex((d) => d.mood === null);
  const count = firstUnknown === -1 ? days.length : firstUnknown;
  return {
    count,
    strengthAt: (d) => {
      const i = clamp(Math.floor(d), 0, count - 1);
      const j = Math.min(count - 1, i + 1);
      return (days[i].confidence + (days[j].confidence - days[i].confidence) * clamp(d - i)) ** 1.5;
    },
    roughAt: (d) => {
      const w = clamp(d / 7 - 0.5, 0, WEEKS - 1);
      const i = Math.floor(w);
      // Unknown roughness is drawn plain; thin paint is what says we do not know.
      const at = (k: number) => weeks[Math.min(WEEKS - 1, k)]?.roughness ?? 0;
      return smooth(0.2, 0.75, at(i) + (at(i + 1) - at(i)) * (w - i));
    },
  };
}

/** What a painter can be told besides the painting itself. */
export type PaintOptions = {
  /** Same seed and history, same painting. */
  seed?: number;
  /** Paint at this size instead of the canvas's CSS box, at 1:1 (an export). */
  size?: { width: number; height: number };
  /** Where the centre sits, as a fraction of the height. Default `CENTRE_Y`. */
  centerY?: number;
};
