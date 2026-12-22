/**
 * The Watercolour card: washes of pigment on rough paper.
 *
 * The first card painted from `@aurascope/model`, so it draws exactly what
 * docs/model.md says and nothing else:
 *
 * - **Time** is distance from the centre, out to the edge of the screen. Every day lays its own dabs, so no
 *   day is ever skipped.
 * - **Colour** is that day's mood. Neighbouring days bleed into each other.
 * - **Roughness** makes a week's edges harder and its washes wander.
 * - **Confidence** is how much pigment there is. Unsure is thin, and unknown is
 *   bare paper.
 * - **Tilt** tips the painting.
 *
 * Pigment is worked out as optical density, which adds up where washes overlap,
 * the way glazes do. That part (`washes`) is pure, at a fixed detail, so it can
 * be tested without a canvas and one history paints the same picture at any
 * size. `paintWatercolour` then lays it on paper.
 */

import { angleOf, type Painting, type Point, strengthOf } from '@aurascope/model';
import { CENTRE, clamp, fbm, hash, type Layout, layout, noise, type PaintOptions, reader, smooth } from './field';
import { css, mix, prepareCanvas, type RGB } from './orb';

/** The most detail the washes are worked out at, across; larger paintings are scaled up from it. */
const MAX_DETAIL = 480;
const LAYERS = 3;
/** Dabs of paint for each square unit of paper, in each layer. */
const DABS = 160;

/** A mood's pigment as optical density per channel: how much of each light one wash takes away. */
function densityOf(palette: readonly RGB[], mood: Point): RGB {
  const a = (angleOf(mood) / 360) * palette.length;
  const i = Math.floor(a);
  const c = mix(palette[i % palette.length], palette[(i + 1) % palette.length], a - i);
  const amount = 0.35 + 0.65 * strengthOf(mood);
  return c.map((v) => -Math.log(clamp(v / 255, 0.04, 0.99)) * amount) as RGB;
}

type Dab = { x: number; y: number; density: RGB };

/**
 * Where one day's dabs land: spread evenly along its ring, more of them where
 * the ring is wider. It depends on the day and the seed, never on the mood.
 */
function dabsOf(day: number, place: Layout, seed: number): { x: number; y: number }[] {
  const STEPS = 72;
  const areas: number[] = [];
  let area = 0;
  for (let i = 0; i < STEPS; i++) {
    const a = ((i + 0.5) / STEPS) * Math.PI * 2;
    const r = place.radiusAt(day + 0.5, Math.cos(a), Math.sin(a));
    const deep = place.radiusAt(day + 1, Math.cos(a), Math.sin(a)) - place.radiusAt(day, Math.cos(a), Math.sin(a));
    area += r * deep * ((Math.PI * 2) / STEPS);
    areas.push(area);
  }
  const n = Math.max(2, Math.round(area * DABS));
  const turn = hash(day + 1, seed * 7);
  return Array.from({ length: n }, (_, k) => {
    const along = (((k + turn + (hash(day * 31 + k, seed) - 0.5) * 0.7) / n + 1) % 1) * area;
    const i = areas.findIndex((v) => v >= along);
    const before = i ? areas[i - 1] : 0;
    const a = ((i + (along - before) / (areas[i] - before)) / STEPS) * Math.PI * 2;
    const r = place.radiusAt(day + 0.5 + (hash(k + 5, day * 17 + seed) - 0.5) * 2, Math.cos(a), Math.sin(a));
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  });
}

export type Washes = {
  width: number;
  height: number;
  /** Optical density, three channels a pixel. Zero is bare paper. */
  density: Float32Array;
};

/** Every wash in the painting, as optical density. Pure: the same inputs always give the same washes. */
export function washes(painting: Painting, palette: readonly RGB[], width: number, height: number, seed = 7, centerY?: number): Washes {
  const out = new Float32Array(width * height * 3);
  const { count, strengthAt, roughAt } = reader(painting);
  if (!count) return { width, height, density: out };
  const place = layout(width, height, painting.tilt, centerY);
  const pigment = painting.days.slice(0, count).map((d) => densityOf(palette, d.mood!));

  // Dabs of paint, sorted into a grid so each pixel only looks at those nearby.
  const CELL = 0.11;
  const COLS = Math.ceil((place.left + place.right + 0.4) / CELL);
  const ROWS = Math.ceil((place.top + place.bottom + 0.4) / CELL);
  const colOf = (x: number) => clamp(Math.floor((x + place.left + 0.2) / CELL), 0, COLS - 1);
  const rowOf = (y: number) => clamp(Math.floor((y + place.top + 0.2) / CELL), 0, ROWS - 1);
  const layers = Array.from({ length: LAYERS }, (_, layer) => {
    const grid: Dab[][] = Array.from({ length: COLS * ROWS }, () => []);
    for (let d = 0; d < count; d++) {
      for (const { x, y } of dabsOf(d, place, layer + seed)) {
        grid[rowOf(y) * COLS + colOf(x)].push({ x, y, density: pigment[d] });
      }
    }
    return grid;
  });

  const s0 = seed * 3.7;
  const nearby: Dab[] = [];
  const reach: number[] = [];
  const unit = Math.min(width, height) / 2;
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const sx = (px + 0.5) / unit - place.left;
      const sy = (py + 0.5) / unit - place.top;
      const at = (py * width + px) * 3;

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
      const [x, y] = place.lay(sx, sy);
      const rim = place.radiusAt(count, x, y);
      if (Math.hypot(x, y) > rim + 0.12) continue;
      const rough = roughAt(place.daysAt(x, y));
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

        const day = clamp(place.daysAt(wx, wy), 0, count - 1);
        // Tighter where rough, so colours meet at an edge instead of melting together.
        const tight = 1 / (0.05 - 0.022 * rough) ** 2;
        const gx = colOf(wx);
        const gy = rowOf(wy);
        const grid = layers[layer];
        let near = Infinity;
        let next = Infinity;
        let found = 0;
        for (let v = Math.max(0, gy - 1); v <= Math.min(ROWS - 1, gy + 1); v++) {
          for (let u = Math.max(0, gx - 1); u <= Math.min(COLS - 1, gx + 1); u++) {
            for (const dab of grid[v * COLS + u]) {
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
  return { width, height, density: out };
}

/** The last washes made for a painting, so a second paint of it (a resize, night falling) is quick. */
const made = new WeakMap<Painting, { key: string; washes: Washes }>();
function recall(painting: Painting, palette: readonly RGB[], width: number, height: number, opts: PaintOptions): Washes {
  const key = `${width}x${height}/${opts.seed}/${opts.centerY}/${palette.join(';')}`;
  const last = made.get(painting);
  if (last?.key === key) return last.washes;
  const fresh = washes(painting, palette, width, height, opts.seed, opts.centerY);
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

/**
 * Paint into a canvas, filling it. The paper is the surface's own `--ground` and
 * the pigments its `--mood-*` tokens, read against the canvas element. At night
 * the paper is dark, so pigment is laid on as body colour instead of a stain.
 */
export function paintWatercolour(canvas: HTMLCanvasElement, painting: Painting, opts: PaintOptions = {}): void {
  const prep = prepareCanvas(canvas, opts);
  if (!prep) return;
  const { ctx, night, ground, palette } = prep;
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = css(ground);
  ctx.fillRect(0, 0, prep.W, prep.H);

  const across = Math.min(W, H);
  const detail = Math.min(1, MAX_DETAIL / across);
  const { width, height, density } = recall(painting, palette, Math.round(W * detail), Math.round(H * detail), opts);

  const TILE = 512;
  const grain = tooth(TILE, Math.max(1.6, across / 340));
  const image = ctx.getImageData(0, 0, W, H);
  const px = image.data;
  const step = Math.max(1, Math.round(across / 700));


  for (let y = 0; y < H; y++) {
    const fy = clamp(((y + 0.5) / H) * height - 0.5, 0, height - 1);
    const j = Math.min(height - 2, Math.floor(fy));
    const v = fy - j;
    const row = (y % TILE) * TILE;
    const rowNext = ((y + step) % TILE) * TILE;
    for (let x = 0; x < W; x++) {
      const at = (y * W + x) * 4;
      const t = grain[row + (x % TILE)];
      // Light from the upper left across the tooth of the paper.
      const lit = 1 + (grain[rowNext + ((x + step) % TILE)] - t) * (night ? 0.2 : 0.1);
      const fx = clamp(((x + 0.5) / W) * width - 0.5, 0, width - 1);
      const i = Math.min(width - 2, Math.floor(fx));
      const u = fx - i;
      const base = (j * width + i) * 3;
      // Pigment settles in the hollows.
      const settle = 1 + t * 0.7;
      const d = [0, 0, 0];
      for (let c = 0; c < 3; c++) {
        const a = density[base + c] * (1 - u) + density[base + 3 + c] * u;
        const b = density[base + width * 3 + c] * (1 - u) + density[base + width * 3 + 3 + c] * u;
        d[c] = (a * (1 - v) + b * v) * settle;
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
