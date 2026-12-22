/**
 * The Ambient wave card: the same reading as every other card, as soft,
 * undulating bands of light instead of paint.
 *
 * It draws from `@aurascope/model` and nothing else (docs/model.md). Light
 * spreads outward from today; each band is a real day, blended only with the
 * days beside it. A rough week ripples and lets neighbouring days run into each
 * other, an unsure day is dim, and an unknown one is dark ground.
 *
 * `glow` works the light out and is pure. It is all soft, so it is made small
 * and scaled up, which also avoids canvas blur filters.
 */

import type { Painting } from '@aurascope/model';
import { CENTRE, clamp, fbm, layout, noise, type PaintOptions, reader, smooth } from './field';
import { css, moodColor, prepareCanvas, type RGB, toMood } from './orb';

/** The most detail the light is worked out at, across. */
const MAX_DETAIL = 260;

/**
 * The radius of a band at an angle: a circle with two slow ripples in it.
 * Pure, so it can be tested.
 */
export function waveRadius(r: number, theta: number, ripple: number, phase: number): number {
  return r * (1 + ripple * (0.6 * Math.sin(3 * theta + phase) + 0.4 * Math.sin(5 * theta - phase * 1.7)));
}

export type Glow = {
  width: number;
  height: number;
  /** Red, green, blue (0 to 255) and how much of it covers the ground (0 to 1), for each pixel. */
  light: Float32Array;
};

/** The light in the painting. Pure: the same inputs always give the same light. */
export function glow(
  painting: Painting,
  palette: readonly RGB[],
  ground: RGB,
  width: number,
  height: number,
  seed = 7,
  centerY?: number,
): Glow {
  const light = new Float32Array(width * height * 4);
  const { count, strengthAt, roughAt } = reader(painting);
  if (!count) return { width, height, light };
  const place = layout(width, height, painting.tilt, centerY);
  const colours = painting.days.slice(0, count).map((d) => moodColor(palette, toMood(d.mood!), ground));
  // Light spreads: each day is softened by the two on either side of it.
  const soft = colours.map((_, d) => {
    const sum = [0, 0, 0];
    let weight = 0;
    for (let n = Math.max(0, d - 2); n <= Math.min(count - 1, d + 2); n++) {
      const w = Math.exp(-((n - d) ** 2) / 1.6);
      weight += w;
      for (let c = 0; c < 3; c++) sum[c] += colours[n][c] * w;
    }
    return sum.map((v) => v / weight) as RGB;
  });

  const unit = Math.min(width, height) / 2;
  const s0 = seed * 5.3;
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const sx = (px + 0.5) / unit - place.left;
      const sy = (py + 0.5) / unit - place.top;
      const at = (py * width + px) * 4;
      let [r, g, b, cover] = [0, 0, 0, 0];

      if (count > 1) {
        const [x, y] = place.lay(sx, sy);
        const theta = Math.atan2(y, x);
        const flat = place.daysAt(x, y);
        const rough = roughAt(flat);
        const age = clamp(flat / painting.days.length);
        // Older bands are looser; a rough week swells and breaks up.
        const slow = waveRadius(1, theta, 0.03 + 0.05 * age, s0 + flat * 0.05);
        const swell = 1 + (fbm(x * 3.4 + s0, y * 3.4 + 20, 3) - 0.5) * 0.34 * rough;
        const day = place.daysAt(x * slow * swell, y * slow * swell);
        const inside = smooth(count, count - Math.min(9, count * 0.35), day);
        if (inside > 0) {
          const mixed = clamp(day + (fbm(x * 4 + 9, y * 4 + s0, 3) - 0.5) * 14 * rough, 0, count - 1);
          const i = Math.floor(mixed);
          const j = Math.min(count - 1, i + 1);
          const f = mixed - i;
          // The crest of each band is brighter than its trough.
          const crest = 0.5 + 0.5 * Math.sin(day * 0.62 + 1.6 * Math.sin(2 * theta + s0) + rough * 5 * noise(x * 5, y * 5 + s0));
          cover = inside * strengthAt(clamp(day, 0, count - 1)) * (0.66 + 0.3 * crest);
          const lift = 0.22 * crest ** 3;
          r = soft[i][0] + (soft[j][0] - soft[i][0]) * f;
          g = soft[i][1] + (soft[j][1] - soft[i][1]) * f;
          b = soft[i][2] + (soft[j][2] - soft[i][2]) * f;
          r += (255 - r) * lift;
          g += (255 - g) * lift;
          b += (255 - b) * lift;
        }
      }

      // The centre, never tilted: today, as a steady glow with a ring of quiet around it.
      const r0 = Math.hypot(sx, sy);
      cover *= 1 - 0.75 * smooth(CENTRE * 1.45, CENTRE * 1.05, r0);
      const core = smooth(CENTRE * 1.12, CENTRE * 0.72, r0) * strengthAt(0);
      if (core > 0) {
        const total = core + cover * (1 - core);
        const own = core / total;
        r += (colours[0][0] - r) * own;
        g += (colours[0][1] - g) * own;
        b += (colours[0][2] - b) * own;
        cover = total;
      }
      light[at] = r;
      light[at + 1] = g;
      light[at + 2] = b;
      light[at + 3] = cover;
    }
  }
  return { width, height, light };
}

/** Paint into a canvas, filling it, on the surface's own `--ground`. */
export function paintWaves(canvas: HTMLCanvasElement, painting: Painting, opts: PaintOptions = {}): void {
  const prep = prepareCanvas(canvas, opts);
  if (!prep) return;
  const { ctx, W, H, night, ground, palette, rand } = prep;
  const detail = Math.min(1, MAX_DETAIL / Math.min(W, H));
  const { width, height, light } = glow(painting, palette, ground, Math.round(W * detail), Math.round(H * detail), opts.seed, opts.centerY);

  const small = document.createElement('canvas');
  small.width = width;
  small.height = height;
  const sctx = small.getContext('2d');
  if (!sctx) return;
  const image = sctx.createImageData(width, height);
  for (let i = 0; i < light.length; i += 4) {
    for (let c = 0; c < 3; c++) image.data[i + c] = ground[c] + (light[i + c] - ground[c]) * light[i + 3];
    image.data[i + 3] = 255;
  }
  sctx.putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = css(ground);
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(small, 0, 0, W, H);

  // A fine grain, so the light reads as a surface rather than a screen. The
  // same number of specks at any size, so a preview and a wallpaper match.
  const speck = Math.min(W, H) / 400;
  for (let i = 0; i < 9000; i++) {
    const v = rand();
    ctx.fillStyle = night ? `rgba(255,255,255,${0.02 + v * 0.03})` : `rgba(60,50,40,${0.015 + v * 0.03})`;
    ctx.fillRect(rand() * W, rand() * H, speck, speck);
  }
}
