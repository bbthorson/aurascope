/**
 * The Watercolour card: washes of pigment on rough paper.
 *
 * The first card painted from `@aurascope/model`, so it draws exactly what
 * docs/model.md says and nothing else:
 *
 * - **Time** is distance from the centre. Every day lays its own dabs, so no
 *   day is ever skipped.
 * - **Colour** is that day's mood. Neighbouring days bleed into each other.
 * - **Roughness** makes a week's edges harder and its washes wander.
 * - **Confidence** is how much pigment there is. Unsure is thin, and unknown is
 *   bare paper.
 * - **Tilt** tips the disc.
 *
 * Pigment is worked out as optical density, which adds up where washes overlap,
 * the way glazes do. That part (`washes`) is pure, at a fixed detail, so it can
 * be tested without a canvas and one history paints the same picture at any
 * size. `paintWatercolour` then lays it on paper.
 */

import { angleOf, DAYS, type Painting, type Point, strengthOf, WEEKS } from '@aurascope/model';
import { css, mix, prepareCanvas, type RGB } from './orb';

/** Where today's disc ends and where the oldest day sits, as fractions of the painting's half-width. */
export const CENTRE = 0.15;
export const EDGE = 0.88;
/** The most detail the washes are worked out at; larger paintings are scaled up from it. */
const MAX_DETAIL = 480;
const LAYERS = 3;

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const hash = (x: number, y: number) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** Smooth noise, 0 to 1. `period` makes it repeat, for tiling. */
function noise(x: number, y: number, period = 0): number {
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

function fbm(x: number, y: number, octaves: number): number {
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

/** The radius a day sits at. Day 0 is today, at the rim of the centre. */
export const radiusOf = (daysAgo: number) => CENTRE + (daysAgo / DAYS) * (EDGE - CENTRE);

/** A mood's pigment as optical density per channel: how much of each light one wash takes away. */
function densityOf(palette: readonly RGB[], mood: Point): RGB {
  const a = (angleOf(mood) / 360) * palette.length;
  const i = Math.floor(a);
  const c = mix(palette[i % palette.length], palette[(i + 1) % palette.length], a - i);
  const amount = 0.35 + 0.65 * strengthOf(mood);
  return c.map((v) => -Math.log(clamp(v / 255, 0.04, 0.99)) * amount) as RGB;
}

type Dab = { x: number; y: number; density: RGB };

export type Washes = {
  /** Pixels along each side. The painting's box is −1 to 1 both ways. */
  size: number;
  /** Optical density, three channels a pixel. Zero is bare paper. */
  density: Float32Array;
};

/** Every wash in the painting, as optical density. Pure: the same inputs always give the same washes. */
export function washes(painting: Painting, palette: readonly RGB[], size: number, seed = 7): Washes {
  const out = new Float32Array(size * size * 3);
  const { days, weeks } = painting;
  const known = days.findIndex((d) => d.mood === null);
  const count = known === -1 ? days.length : known;
  if (!count) return { size, density: out };

  const pigment = days.slice(0, count).map((d) => densityOf(palette, d.mood!));
  // Thin paint has to look thin, so confidence counts for more than its share.
  const strengthAt = (d: number) => {
    const i = clamp(Math.floor(d), 0, count - 1);
    const j = Math.min(count - 1, i + 1);
    const c = days[i].confidence + (days[j].confidence - days[i].confidence) * clamp(d - i);
    return c ** 1.5;
  };
  // Unknown roughness is drawn plain; thin paint is what says we do not know.
  const roughAt = (d: number) => {
    const w = clamp(d / 7 - 0.5, 0, WEEKS - 1);
    const i = Math.floor(w);
    const at = (k: number) => weeks[Math.min(WEEKS - 1, k)].roughness ?? 0;
    // Everyday movement sits near 0.2 and should not look rough.
    return smooth(0.2, 0.75, at(i) + (at(i + 1) - at(i)) * (w - i));
  };

  // Dabs of paint, sorted into a grid so each pixel only looks at those nearby.
  // Where they land depends on the day and the seed, never on the mood.
  const CELL = 0.11;
  const N = Math.ceil(2.4 / CELL);
  const cellOf = (v: number) => clamp(Math.floor((v + 1.2) / CELL), 0, N - 1);
  const layers = Array.from({ length: LAYERS }, (_, layer) => {
    const grid: Dab[][] = Array.from({ length: N * N }, () => []);
    for (let d = 0; d < count; d++) {
      const n = Math.max(2, Math.round(radiusOf(d) * 8));
      const turn = hash(d + 1, layer * 7 + seed);
      for (let k = 0; k < n; k++) {
        const angle = ((k + turn + (hash(d * 31 + k, layer + seed) - 0.5) * 0.7) / n) * Math.PI * 2;
        const r = radiusOf(d + 0.5 + (hash(k + 5, d * 17 + layer + seed) - 0.5) * 2);
        const x = r * Math.cos(angle);
        const y = r * Math.sin(angle);
        grid[cellOf(y) * N + cellOf(x)].push({ x, y, density: pigment[d] });
      }
    }
    return grid;
  });

  const rim = radiusOf(count);
  const flat = Math.cos(clamp(painting.tilt) * 0.95);
  const PHI = 0.35;
  const cos = Math.cos(PHI);
  const sin = Math.sin(PHI);
  const s0 = seed * 3.7;

  const nearby: Dab[] = [];
  const reach: number[] = [];
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const sx = ((px + 0.5) / size) * 2 - 1;
      const sy = ((py + 0.5) / size) * 2 - 1;
      const at = (py * size + px) * 3;

      // The centre, never tilted: today, as one full brush of paint.
      const r0 =
        Math.hypot(sx, sy) + (fbm(sx * 5 + s0 + 40, sy * 5 + 40, 3) - 0.5) * 0.09 + (noise(sx * 34 + s0, sy * 34 + 8) - 0.5) * 0.007;
      if (r0 < CENTRE) {
        const inside = smooth(CENTRE, CENTRE - 0.008, r0);
        const drying = Math.exp(-(CENTRE - r0) / 0.009) * 0.55;
        const pool = 0.55 + 1.5 * fbm(sx * 9 + s0, sy * 9 + 9, 4) ** 1.6;
        for (let c = 0; c < 3; c++) out[at + c] = pigment[0][c] * inside * (pool + drying) * strengthAt(0);
        continue;
      }
      if (count === 1) continue;

      // Lay the disc flat again before asking what is painted here.
      const x = sx * cos + sy * sin;
      const y = (-sx * sin + sy * cos) / flat;
      const r = Math.hypot(x, y);
      if (r > rim + 0.12) continue;
      const rough = roughAt(((r - CENTRE) / (EDGE - CENTRE)) * DAYS);
      // A sliver of dry paper keeps today apart from the days behind it.
      const dry = 0.022 * fbm(sx * 8 + s0 + 3, sy * 8 + 70, 2);
      const halo = 0.12 + 0.88 * smooth(CENTRE + dry, CENTRE + dry + 0.012, r0);

      for (let layer = 0; layer < LAYERS; layer++) {
        const o = s0 + layer * 31.7;
        // How far the wash has wandered from where the brush put it.
        const wander = 0.05 + 0.07 * rough;
        const wx = x + (fbm(x * 3 + o, y * 3 + 60, 3) - 0.5) * wander * 2 + (noise(x * 15 + o, y * 15 + 30) - 0.5) * 0.02;
        const wy = y + (fbm(x * 3 + 90, y * 3 + o, 3) - 0.5) * wander * 2 + (noise(x * 15 + 50, y * 15 + o) - 0.5) * 0.02;
        const wr = Math.hypot(wx, wy);
        const inside = rim + (fbm(x * 2.2 + o + 7, y * 2.2 + 20, 3) - 0.5) * 0.13 - wr;
        if (inside <= 0) continue;

        const day = clamp(((wr - CENTRE) / (EDGE - CENTRE)) * DAYS, 0, count - 1);
        // Tighter where rough, so colours meet at an edge instead of melting together.
        const tight = 1 / (0.05 - 0.022 * rough) ** 2;
        const gx = cellOf(wx);
        const gy = cellOf(wy);
        const grid = layers[layer];
        let near = Infinity;
        let next = Infinity;
        let found = 0;
        for (let v = Math.max(0, gy - 1); v <= Math.min(N - 1, gy + 1); v++) {
          for (let u = Math.max(0, gx - 1); u <= Math.min(N - 1, gx + 1); u++) {
            for (const dab of grid[v * N + u]) {
              const q = (dab.x - wx) ** 2 + (dab.y - wy) ** 2;
              nearby[found] = dab;
              reach[found++] = q;
              if (q < near) {
                next = near;
                near = q;
              } else if (q < next) next = q;
            }
          }
        }
        if (!found) continue;
        // Measured from the nearest dab, so a spot between dabs still takes paint from the closest.
        let weight = 0;
        let d0 = 0;
        let d1 = 0;
        let d2 = 0;
        for (let n = 0; n < found; n++) {
          const far = (reach[n] - near) * tight;
          if (far > 8) continue;
          const g = Math.exp(-far);
          const { density } = nearby[n];
          weight += g;
          d0 += density[0] * g;
          d1 += density[1] * g;
          d2 += density[2] * g;
        }

        const pool = 0.35 + 1.25 * fbm(x * 2.7 + o * 2, y * 2.7 + o, 4) ** 2;
        // Pigment gathers where a wash dries: at the rim always, between dabs where rough.
        const drying = Math.exp(-inside / 0.012) * 0.55;
        const seams = rough * Math.exp(-(Math.sqrt(next) - Math.sqrt(near)) / 0.008) * 0.45;
        const bloom = 1 - 0.35 * smooth(0.58, 0.68, fbm(x * 3.2 + o + 11, y * 3.2 + 70, 4));
        const amount = (0.5 * smooth(0, 0.008, inside) * halo * (pool + drying + seams) * bloom * strengthAt(day)) / weight;
        out[at] += d0 * amount;
        out[at + 1] += d1 * amount;
        out[at + 2] += d2 * amount;
      }
    }
  }
  return { size, density: out };
}

/** The last washes made for a painting, so a second paint of it (a resize, night falling) is quick. */
const made = new WeakMap<Painting, { key: string; washes: Washes }>();
function recall(painting: Painting, palette: readonly RGB[], size: number, seed?: number): Washes {
  const key = `${size}/${seed}/${palette.join(';')}`;
  const last = made.get(painting);
  if (last?.key === key) return last.washes;
  const fresh = washes(painting, palette, size, seed);
  made.set(painting, { key, washes: fresh });
  return fresh;
}

/** Paper tooth as a repeating tile, −0.5 to 0.5. */
function tooth(tile: number, cell: number): Float32Array {
  const period = Math.max(4, Math.round(tile / cell));
  const out = new Float32Array(tile * tile);
  for (let y = 0; y < tile; y++) {
    for (let x = 0; x < tile; x++) {
      const u = (x / tile) * period;
      const v = (y / tile) * period;
      out[y * tile + x] = 0.65 * noise(u, v, period) + 0.35 * noise(u * 2, v * 2, period * 2) - 0.5;
    }
  }
  return out;
}

export type WatercolourOptions = {
  /** Same seed and history, same painting. */
  seed?: number;
  /** Paint at this size instead of the canvas's CSS box, at 1:1 (an export). */
  size?: { width: number; height: number };
  /** Where the disc sits vertically, as a fraction of the height. Default 0.5. */
  centerY?: number;
};

/**
 * Paint into a canvas, filling it. The paper is the surface's own `--ground` and
 * the pigments its `--mood-*` tokens, read against the canvas element. At night
 * the paper is dark, so pigment is laid on as body colour instead of a stain.
 */
export function paintWatercolour(canvas: HTMLCanvasElement, painting: Painting, opts: WatercolourOptions = {}): void {
  const prep = prepareCanvas(canvas, opts);
  if (!prep) return;
  const { ctx, night, ground, palette } = prep;
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = css(ground);
  ctx.fillRect(0, 0, prep.W, prep.H);

  const across = Math.min(W, H);
  const { size, density } = recall(painting, palette, Math.min(MAX_DETAIL, Math.round(across)), opts.seed);
  const left = (W - across) / 2;
  const top = H * (opts.centerY ?? 0.5) - across / 2;

  const TILE = 512;
  const grain = tooth(TILE, Math.max(1.6, across / 340));
  const image = ctx.getImageData(0, 0, W, H);
  const px = image.data;
  const step = Math.max(1, Math.round(across / 700));
  const margin = across * 0.15;

  for (let y = 0; y < H; y++) {
    const fy = ((y + 0.5 - top) / across) * size - 0.5;
    const j = Math.floor(fy);
    const v = fy - j;
    const row = (y % TILE) * TILE;
    const rowNext = ((y + step) % TILE) * TILE;
    for (let x = 0; x < W; x++) {
      const at = (y * W + x) * 4;
      const t = grain[row + (x % TILE)];
      // Light from the upper left across the tooth of the paper.
      // On a page the tooth fades out at the edges, so the paper has no visible border.
      const fade = opts.size ? 1 : smooth(0, margin, Math.min(x, y, W - 1 - x, H - 1 - y));
      const lit = 1 + (grain[rowNext + ((x + step) % TILE)] - t) * (night ? 0.2 : 0.1) * fade;
      const fx = ((x + 0.5 - left) / across) * size - 0.5;
      const i = Math.floor(fx);
      const painted = i >= 0 && j >= 0 && i < size - 1 && j < size - 1;
      const u = fx - i;
      const base = painted ? (j * size + i) * 3 : 0;
      // Pigment settles in the hollows.
      const settle = 1 + t * 0.7;
      const d = [0, 0, 0];
      if (painted) {
        for (let c = 0; c < 3; c++) {
          const a = density[base + c] * (1 - u) + density[base + 3 + c] * u;
          const b = density[base + size * 3 + c] * (1 - u) + density[base + size * 3 + 3 + c] * u;
          d[c] = (a * (1 - v) + b * v) * settle;
        }
      }
      if (!night) {
        for (let c = 0; c < 3; c++) px[at + c] = ground[c] * lit * Math.exp(-d[c]);
      } else {
        const total = (d[0] + d[1] + d[2]) / 3;
        const least = Math.min(d[0], d[1], d[2]);
        const cover = 1 - Math.exp(-Math.max(d[0], d[1], d[2]) * 1.1);
        for (let c = 0; c < 3; c++) {
          // The hue alone, at full light: how much is there is `cover`'s job.
          const body = total > 0 ? 215 * Math.exp(((least - d[c]) / total) * 0.85) : 0;
          px[at + c] = ground[c] * lit * (1 - cover) + body * cover;
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}
