/**
 * The orb: the aura as an oil painting.
 *
 * A burst of paint from a centre, on primed canvas. The centre is the person
 * now, and its size is how reactive the reading is; the field around it is
 * their history, read outward, so distance from the centre is time. A mood
 * shift tips the whole disc and churns the paint, so colours from other days
 * land out of place. See docs/app.md, "The orb".
 *
 * Colours come from the mood palette (`--mood-*` in css/tokens.css), read at
 * paint time with `token()`, so the painter follows the stock and never keeps a
 * second copy of the palette. The colour arithmetic is pure and exported so it
 * can be tested without a DOM.
 */

import { MOOD_TOKENS, currentStock, token } from './tokens';

export type RGB = [number, number, number];

/** A mood on the circumplex: angle in degrees (0° pleasant, 90° energetic), strength 0–1. */
export type Mood = { angle: number; strength: number };

/** The eight anchors, in the same order as MOOD_TOKENS. */
export const MOODS = [
  { name: 'Content', angle: 0, pigment: 'sap green' },
  { name: 'Joyful', angle: 45, pigment: 'cadmium yellow' },
  { name: 'Energised', angle: 90, pigment: 'cadmium orange' },
  { name: 'Tense', angle: 135, pigment: 'vermilion' },
  { name: 'Upset', angle: 180, pigment: 'crimson' },
  { name: 'Low', angle: 225, pigment: 'ultramarine' },
  { name: 'Tired', angle: 270, pigment: 'grey-violet' },
  { name: 'Calm', angle: 315, pigment: 'cerulean' },
] as const;

/** The anchor nearest an angle, for naming a colour in words. */
export function nearestMood(angle: number): (typeof MOODS)[number] {
  const a = ((angle % 360) + 360) % 360;
  return MOODS[Math.round(a / 45) % MOODS.length];
}

/**
 * A colour in words: the pigment when the angle is close to one, otherwise the
 * nearer pigment "with" the other, so two nearby colours never share a name.
 */
export function pigmentName(angle: number): string {
  const a = ((angle % 360) + 360) % 360;
  const step = 360 / MOODS.length;
  const near = nearestMood(a);
  const off = a - near.angle - (a - near.angle > 180 ? 360 : a - near.angle < -180 ? -360 : 0);
  if (Math.abs(off) <= 12) return near.pigment;
  const other = nearestMood(near.angle + Math.sign(off) * step);
  return `${near.pigment} with ${other.pigment}`;
}

export function parseHex(hex: string): RGB {
  const h = hex.trim().replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export const css = (c: RGB) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;

/**
 * The colour of a mood: interpolated between the two nearest anchors, then
 * laid over the ground by strength — a mild mood is mostly bare canvas, a
 * strong one is full pigment. Never fully transparent: 20% is the floor.
 */
export function moodColor(palette: readonly RGB[], mood: Mood, ground: RGB): RGB {
  const steps = palette.length;
  const a = (((mood.angle % 360) + 360) % 360) / (360 / steps);
  const i = Math.floor(a);
  const pigment = mix(palette[i % steps], palette[(i + 1) % steps], a - i);
  const strength = Math.min(1, Math.max(0, mood.strength));
  return mix(ground, pigment, 0.2 + 0.8 * strength);
}

/**
 * The mood on a given day back, from a history of weekly moods (newest first),
 * interpolated between weeks the short way round the wheel so calm (315°) to
 * content (0°) passes through 337°, not through every mood in between.
 */
export function moodAt(weeks: readonly Mood[], daysAgo: number): Mood {
  if (!weeks.length) return { angle: 0, strength: 0 };
  const w = Math.max(0, daysAgo) / 7;
  const i = Math.floor(w) % weeks.length;
  const j = (i + 1) % weeks.length;
  const f = w - Math.floor(w);
  let d = weeks[j].angle - weeks[i].angle;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return {
    angle: weeks[i].angle + d * f,
    strength: weeks[i].strength + (weeks[j].strength - weeks[i].strength) * f,
  };
}

/**
 * Scatter a mood by churn: an unsettled stretch lands as neighbouring colours
 * at different strengths, so a chaotic history reads as several colours at
 * different depths. With no churn the mood comes back unchanged.
 */
export function scatter(m: Mood, churn: number, gauss: () => number): Mood {
  if (churn <= 0) return m;
  return {
    angle: m.angle + gauss() * churn * 55,
    strength: Math.min(1, Math.max(0, m.strength + gauss() * churn * 0.25)),
  };
}

/** How big the centre is: large with no history, settling as it builds. A fraction of the painting's scale. */
export function reactivity(historyDays: number): number {
  return 0.06 + 0.31 * Math.exp(-Math.max(0, historyDays) / 18);
}

/** Example histories for demonstrations, newest week first. */
export const SAMPLE_WEEKS: Record<'variable' | 'consistent', Mood[]> = {
  variable: [
    [315, 0.7], [0, 0.6], [315, 0.5], [270, 0.6], [225, 0.7], [135, 0.6],
    [135, 0.8], [90, 0.7], [45, 0.8], [0, 0.5], [315, 0.6], [45, 0.5],
  ].map(([angle, strength]) => ({ angle, strength })),
  consistent: [
    [315, 0.75], [320, 0.7], [310, 0.72], [318, 0.68], [305, 0.7], [315, 0.74],
    [322, 0.7], [312, 0.66], [300, 0.68], [315, 0.72], [325, 0.7], [310, 0.7],
  ].map(([angle, strength]) => ({ angle, strength })),
};

export type OrbOptions = {
  /** Days of history behind the reading. */
  history: number;
  /** How far the timescales disagree: tips the disc, 0–1. */
  tilt: number;
  /** How unsettled the stretch has been: churns and scatters the paint, 0–1. Defaults to `tilt`. */
  churn?: number;
  /** Weekly moods, newest first. */
  weeks: readonly Mood[];
  /** The mood now; defaults to the newest week. */
  now?: Mood;
  /** Seed, so the same reading always paints the same picture. */
  seed?: number;
  /** Paint the canvas weave under the orb. Default true. */
  weave?: boolean;
  /** Paint at this size instead of the canvas's CSS box, at 1:1 (an export). */
  size?: { width: number; height: number };
  /** Where the orb sits vertically, as a fraction of the height. Default 0.5. */
  centerY?: number;
};

/** What every card needs before it paints: a sized context, the palette in scope, and seeded randomness. */
export type Prepared = {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  night: boolean;
  ground: RGB;
  palette: RGB[];
  rand: () => number;
  gauss: () => number;
};

/**
 * Size a canvas for painting and read the palette in scope. Shared by every
 * card, so they all agree on size, stock and colour, and the same reading with
 * the same seed always paints the same picture.
 */
export function prepareCanvas(canvas: HTMLCanvasElement, opts: Pick<OrbOptions, 'size' | 'seed'>): Prepared | null {
  const W = opts.size?.width ?? canvas.clientWidth;
  const H = opts.size?.height ?? canvas.clientHeight;
  if (!W || !H) return null;
  const dpr = opts.size ? 1 : Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const night = currentStock() === 'night';
  const ground = parseHex(token('--ground', canvas) || '#f3efe6');
  let palette = MOOD_TOKENS.map((name) => parseHex(token(name, canvas) || '#888888'));
  // On a dark ground, pigment is lifted rather than inverted.
  if (night) palette = palette.map((c) => mix(c, [255, 255, 255], 0.22));

  let seed = opts.seed ?? 7;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
  return { ctx, W, H, night, ground, palette, rand, gauss };
}

/**
 * The Classical card: the aura as an oil painting, radial strokes on primed
 * canvas. Paints into a canvas, filling it. The canvas's CSS size is used; the
 * backing store is scaled for the device. Tokens are read against the canvas
 * element, so a scoped surface (`.surface-canvas`) is honoured.
 */
export function paintOrb(canvas: HTMLCanvasElement, opts: OrbOptions): void {
  const prep = prepareCanvas(canvas, opts);
  if (!prep) return;
  const { ctx, W, H, night, ground, palette, rand, gauss } = prep;

  const { history, weeks } = opts;
  const tilt = Math.min(1, Math.max(0, opts.tilt));
  const churn = Math.min(1, Math.max(0, opts.churn ?? opts.tilt));
  const now = opts.now ?? moodAt(weeks, 0);

  const shade = (c: RGB, amt: number) => css(mix(c, amt > 0 ? [255, 255, 255] : [0, 0, 0], Math.abs(amt)));

  // The ground: primed canvas with a visible weave.
  ctx.fillStyle = css(ground);
  ctx.fillRect(0, 0, W, H);
  if (opts.weave !== false) {
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = night ? 'rgba(255,255,255,0.035)' : 'rgba(90,75,55,0.06)';
    ctx.beginPath();
    for (let y = 0; y < H; y += 2.6) { ctx.moveTo(0, y + rand() * 0.6); ctx.lineTo(W, y + rand() * 0.6); }
    for (let x = 0; x < W; x += 2.6) { ctx.moveTo(x + rand() * 0.6, 0); ctx.lineTo(x + rand() * 0.6, H); }
    ctx.stroke();
  }

  // One loaded brush, flicked outward: heavy where it lands, tapering as it
  // leaves. Shadow, body, the light on its ridge, and the drag of the bristles.
  const brush = (pts: [number, number][], w: number, col: RGB, impasto: number, alpha: number) => {
    const n = pts.length;
    const width = (t: number) => w * Math.min(1, 0.25 + t * 5) * (1 - 0.82 * t);
    const pass = (dx: number, dy: number, style: string, wMul: number, a: number) => {
      ctx.strokeStyle = style;
      ctx.globalAlpha = a;
      for (let i = 0; i < n - 1; i++) {
        ctx.lineWidth = Math.max(0.35, width(i / (n - 1)) * wMul);
        ctx.beginPath();
        ctx.moveTo(pts[i][0] + dx, pts[i][1] + dy);
        ctx.lineTo(pts[i + 1][0] + dx, pts[i + 1][1] + dy);
        ctx.stroke();
      }
    };
    pass(1.2, 1.4, shade(col, -0.4), 1, 0.4 * impasto * alpha);
    pass(0, 0, css(col), 1, 0.92 * alpha);
    pass(-0.8, -1, shade(col, 0.5), 0.3, 0.55 * impasto * alpha);
    ctx.lineWidth = 0.55;
    for (let b = 0; b < 3; b++) {
      const off = (b / 2 - 0.5) * w * 0.55;
      ctx.strokeStyle = shade(col, b % 2 ? 0.25 : -0.25);
      ctx.globalAlpha = 0.28 * alpha;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const j = Math.min(n - 1, i + 1);
        const k = Math.max(0, i - 1);
        const tx = pts[j][0] - pts[k][0];
        const ty = pts[j][1] - pts[k][1];
        const len = Math.hypot(tx, ty) || 1;
        const o = off * (1 - 0.8 * (i / (n - 1)));
        const x = pts[i][0] - (ty / len) * o;
        const y = pts[i][1] + (tx / len) * o;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const radius = Math.min(W, H) / 2;
  // Scaled so the longest stroke at full reach still lands inside the box.
  const k = radius / 255;
  const cx = W / 2;
  const cy = H * (opts.centerY ?? 0.5);
  const R = reactivity(history) * radius * (200 / 255);
  // The field grows outward as history accumulates.
  const reach = (10 + 175 * Math.min(1, history / 75)) * k;
  const rMax = R + reach;
  // A mood shift tips the whole disc: a 3D field seen from an angle.
  const cosT = Math.cos(tilt * 0.95);
  const phi = 0.35;
  const project = (th: number, rr: number): [number, number] => {
    const lx = rr * Math.cos(th);
    const ly = rr * Math.sin(th) * cosT;
    return [cx + lx * Math.cos(phi) - ly * Math.sin(phi), cy + lx * Math.sin(phi) + ly * Math.cos(phi)];
  };
  const colourOf = (m: Mood) => moodColor(palette, m, ground);

  // The field. Each stroke takes the colour of the day it sits on; a shift
  // churns time, so strokes from other days land out of place.
  if (history >= 1) {
    const count = Math.floor((rMax * rMax - R * R) / (15 * k * k));
    const strokes: { start: number; frac: number; days: number }[] = [];
    for (let s = 0; s < count; s++) {
      const start = R * 0.9 + Math.sqrt(rand()) * reach;
      const frac = (start - R) / reach;
      const days = Math.max(0, frac * history + gauss() * (1.5 + churn * 22));
      strokes.push({ start, frac, days });
    }
    strokes.sort((a, b) => b.start - a.start); // oldest first, newer paint on top
    for (const st of strokes) {
      const th0 = rand() * Math.PI * 2;
      const curl = (rand() - 0.5) * 0.08 + gauss() * churn * 0.06;
      const len = (18 + rand() * 26) * k * (1 + 0.4 * st.frac);
      const pts: [number, number][] = [];
      for (let p = 0; p < 10; p++) {
        const t = p / 9;
        pts.push(project(th0 + curl * t, st.start + len * t));
      }
      let col = colourOf(scatter(moodAt(weeks, st.days), churn, gauss));
      if (rand() < 0.35) col = mix(col, rand() < 0.5 ? [255, 255, 255] : [0, 0, 0], rand() * 0.18);
      brush(pts, (4 + rand() * 6) * (1 - 0.35 * st.frac) * k, col, 1 - 0.6 * st.frac, 1 - 0.35 * st.frac);
    }
  }

  // The centre: a burst from the self. Solid when nothing has shifted.
  const core = colourOf(now);
  ctx.fillStyle = css(core);
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  const burst = Math.floor((R / k) * 3) + 20;
  for (let s = 0; s < burst; s++) {
    const th = rand() * Math.PI * 2;
    const r0 = rand() * R * 0.15;
    const len = R * (0.55 + rand() * 0.5);
    const pts: [number, number][] = [];
    for (let p = 0; p < 10; p++) {
      const rr = r0 + len * (p / 9);
      pts.push([cx + rr * Math.cos(th), cy + rr * Math.sin(th)]);
    }
    const intruder = history >= 7 && rand() < churn * 0.65;
    let col = intruder ? colourOf(moodAt(weeks, rand() * history)) : core;
    if (!intruder && rand() < 0.3) col = mix(col, rand() < 0.5 ? [255, 255, 255] : [0, 0, 0], rand() * 0.18);
    brush(pts, (2 + rand() * 3) * k + R * 0.035, col, 1, 1);
  }

  // Knife rays: long thin scratches from the centre through the field.
  if (history >= 7) {
    const rays = Math.round(5 + churn * 10 + history / 20);
    ctx.lineWidth = 0.7;
    for (let s = 0; s < rays; s++) {
      const th = rand() * Math.PI * 2;
      const [x0, y0] = project(th, R * (1 + rand() * 0.4));
      const [x1, y1] = project(th, rMax * (0.75 + rand() * 0.3));
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = rand() < 0.6 ? (night ? '#f4f2ff' : '#ffffff') : night ? '#04061a' : '#1f2a52';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
