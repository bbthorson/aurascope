/**
 * The Ambient wave card: the same reading as the Classical card, painted as
 * soft, slowly undulating bands of light instead of oil.
 *
 * It encodes exactly what the orb does (docs/app.md, "The orb"): a centre
 * that is you now, sized by reactivity; a field that is your history, read
 * outward; and a mood shift that tips the disc and churns the colours. Only
 * the medium differs: blurred contours layered from the outside in, like a
 * long exposure of light through water.
 */

import {
  css,
  moodAt,
  moodColor,
  prepareCanvas,
  scatter,
  reactivity,
  type Mood,
  type OrbOptions,
} from './orb';

/**
 * The radius of a band at an angle: a circle with two slow ripples in it. The
 * ripples grow with age (older bands are looser) and with tilt (a shift
 * agitates everything). Pure, so it can be tested.
 */
export function waveRadius(r: number, theta: number, ripple: number, phase: number): number {
  return r * (1 + ripple * (0.6 * Math.sin(3 * theta + phase) + 0.4 * Math.sin(5 * theta - phase * 1.7)));
}

export function paintWaves(canvas: HTMLCanvasElement, opts: OrbOptions): void {
  const prep = prepareCanvas(canvas, opts);
  if (!prep) return;
  const { ctx, W, H, night, ground, palette, rand, gauss } = prep;
  const { history, weeks } = opts;
  const tilt = Math.min(1, Math.max(0, opts.tilt));
  const churn = Math.min(1, Math.max(0, opts.churn ?? opts.tilt));
  const now = opts.now ?? moodAt(weeks, 0);
  const colourOf = (m: Mood) => moodColor(palette, m, ground);

  ctx.fillStyle = css(ground);
  ctx.fillRect(0, 0, W, H);

  const radius = Math.min(W, H) / 2;
  const k = radius / 255;
  const cx = W / 2;
  const cy = H * (opts.centerY ?? 0.5);
  const R = reactivity(history) * radius * (200 / 255);
  const reach = (10 + 175 * Math.min(1, history / 75)) * k;
  const cosT = Math.cos(tilt * 0.95);
  const phi = 0.35;

  // A closed band, projected through the tilt, as a path.
  const band = (r: number, ripple: number, phase: number) => {
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const th = (i / 180) * Math.PI * 2;
      const rr = waveRadius(r, th, ripple, phase);
      const lx = rr * Math.cos(th);
      const ly = rr * Math.sin(th) * cosT;
      const x = cx + lx * Math.cos(phi) - ly * Math.sin(phi);
      const y = cy + lx * Math.sin(phi) + ly * Math.cos(phi);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  // The field, oldest (outermost) first, each band laid over the last. A shift
  // churns time: a band takes its colour from a day near, not at, its own.
  if (history >= 1) {
    const bands = 28;
    for (let i = 0; i < bands; i++) {
      const frac = 1 - i / bands; // 1 at the edge, near 0 by the centre
      const r = R + reach * frac;
      const days = Math.max(0, frac * history + (rand() - 0.5) * churn * 40);
      ctx.save();
      ctx.filter = `blur(${Math.round((2 + 7 * frac + 6 * churn) * k)}px)`;
      ctx.globalAlpha = 0.55 - 0.2 * frac;
      ctx.fillStyle = css(colourOf(scatter(moodAt(weeks, days), churn, gauss)));
      band(r, 0.03 + 0.05 * frac + 0.1 * churn, i * 0.45 + rand() * 0.3);
      ctx.fill();
      ctx.restore();
    }
  }

  // The centre: a glow, solid when nothing has shifted, clouded when it has.
  const core = colourOf(now);
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(R * 1.3, 4));
  glow.addColorStop(0, css(core));
  glow.addColorStop(0.55, css(core));
  glow.addColorStop(1, `rgba(${core.map(Math.round).join(',')},0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(R * 1.3, 4), 0, Math.PI * 2);
  ctx.fill();
  if (history >= 7 && churn > 0) {
    for (let s = 0; s < 3; s++) {
      const c = colourOf(moodAt(weeks, rand() * history));
      const a = rand() * Math.PI * 2;
      const off = R * 0.5 * rand();
      ctx.save();
      ctx.filter = `blur(${Math.round(R * 0.25 + 2)}px)`;
      ctx.globalAlpha = 0.45 * churn;
      ctx.fillStyle = css(c);
      ctx.beginPath();
      ctx.arc(cx + off * Math.cos(a), cy + off * Math.sin(a), R * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // A fine grain, so the light reads as a surface rather than a screen.
  for (let i = 0; i < (W * H) / 90; i++) {
    const v = rand();
    ctx.fillStyle = night ? `rgba(255,255,255,${0.02 + v * 0.03})` : `rgba(60,50,40,${0.015 + v * 0.03})`;
    ctx.fillRect(rand() * W, rand() * H, 1, 1);
  }
  ctx.globalAlpha = 1;
}
