/**
 * The Classical card: the aura as an oil painting.
 *
 * A burst of paint from a centre, on primed canvas. The centre is the person
 * now; the field around it is their history, read outward to the edge of the
 * screen, so distance from the centre is time. It draws from
 * `@aurascope/model` and nothing else (docs/model.md):
 *
 * - each stroke takes the colour of a real day, at or very near its own;
 * - a rough week knocks its strokes askew and shuffles neighbouring days;
 * - an unsure day gets fewer, thinner strokes, and an unknown one gets none.
 *
 * Colours come from the mood palette (`--mood-*` in css/tokens.css), read at
 * paint time with `token()`, so the painter follows the stock and never keeps a
 * second copy of the palette. The colour arithmetic, and `strokes`, are pure and
 * exported so they can be tested without a DOM.
 */

import { angleOf, type Painting, type Point, strengthOf } from '@aurascope/model';
import { CENTRE, clamp, layout, type PaintOptions, reader } from './field';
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

/** A model mood as the angle and strength the palette is read by. */
export const toMood = (p: Point): Mood => ({ angle: angleOf(p), strength: strengthOf(p) });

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
export function prepareCanvas(canvas: HTMLCanvasElement, opts: PaintOptions): Prepared | null {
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

export type Stroke = {
  /** Where it starts, flat, in the units of `layout`, and the way it is flicked. */
  x: number;
  y: number;
  heading: number;
  length: number;
  /** The day it lies on, and the day whose colour it carries. */
  day: number;
  from: number;
  /** 0 to 1: how much paint is on the brush. */
  load: number;
};

/** Strokes for each square unit of canvas. */
const STROKES = 1900;

/** Every stroke of the field, oldest first so newer paint lies on top. Pure. */
export function strokes(
  painting: Painting,
  width: number,
  height: number,
  { rand, gauss }: Pick<Prepared, 'rand' | 'gauss'>,
  centerY?: number,
): Stroke[] {
  const { count, strengthAt, roughAt } = reader(painting);
  const place = layout(width, height, painting.tilt, centerY);
  const out: Stroke[] = [];
  if (count < 2) return out;
  const tall = place.top + place.bottom;
  const total = Math.round((place.left + place.right) * tall * STROKES);
  for (let i = 0; i < total; i++) {
    const x = rand() * (place.left + place.right) - place.left;
    const y = rand() * tall - place.top;
    // Drawn for every place, kept or not, so one day's change never moves another's strokes.
    const [askew, shuffle, long, keep] = [gauss(), gauss(), rand(), rand()];
    const day = place.daysAt(x, y);
    // A little bare canvas keeps today apart from the days behind it.
    if (Math.hypot(x, y) < CENTRE * 1.1 || day >= count) continue;
    const at = Math.max(0, day);
    const load = strengthAt(at);
    if (keep > 0.08 + 0.92 * load) continue;
    const rough = roughAt(at);
    const r = Math.hypot(x, y);
    let length = Math.min(0.1 + 0.15 * long, place.reach(x, y) + 0.05 - r);
    // Newer paint lies on top, so a stroke stops short of hiding thinner days behind it.
    while (length > 0.03 && strengthAt(place.daysAt((x * (r + length)) / r, (y * (r + length)) / r)) < load * 0.6) length *= 0.7;
    out.push({
      x,
      y,
      heading: Math.atan2(y, x) + askew * (0.05 + 0.75 * rough),
      length,
      day,
      from: Math.round(clamp(at + shuffle * (0.4 + 2.5 * rough), 0, count - 1)),
      load,
    });
  }
  return out.sort((a, b) => b.day - a.day);
}

/**
 * Paint into a canvas, filling it. The canvas's CSS size is used; the backing
 * store is scaled for the device. Tokens are read against the canvas element,
 * so a scoped surface (`.surface-canvas`) is honoured.
 */
export function paintOrb(canvas: HTMLCanvasElement, painting: Painting, opts: PaintOptions = {}): void {
  const prep = prepareCanvas(canvas, opts);
  if (!prep) return;
  const { ctx, W, H, night, ground, palette, rand, gauss } = prep;
  const place = layout(W, H, painting.tilt, opts.centerY);
  const { count, strengthAt } = reader(painting);
  const unit = Math.min(W, H) / 2;
  const cx = place.left * unit;
  const cy = place.top * unit;
  // Brush widths and offsets were set for a painting 510 across.
  const k = unit / 255;
  // In a thumbnail the weave and the bristle marks are too fine to see, and most of the work.
  const detailed = canvas.width > 500;

  const shade = (c: RGB, amt: number) => css(mix(c, amt > 0 ? [255, 255, 255] : [0, 0, 0], Math.abs(amt)));

  // The ground: primed canvas with a visible weave.
  ctx.fillStyle = css(ground);
  ctx.fillRect(0, 0, W, H);
  if (detailed) {
    ctx.lineWidth = 0.6 * k;
    ctx.strokeStyle = night ? 'rgba(255,255,255,0.035)' : 'rgba(90,75,55,0.06)';
    ctx.beginPath();
    for (let y = 0; y < H; y += 2.6 * k) { ctx.moveTo(0, y + rand() * 0.6 * k); ctx.lineTo(W, y + rand() * 0.6 * k); }
    for (let x = 0; x < W; x += 2.6 * k) { ctx.moveTo(x + rand() * 0.6 * k, 0); ctx.lineTo(x + rand() * 0.6 * k, H); }
    ctx.stroke();
  }
  if (!count) return;

  // One loaded brush, flicked outward: heavy where it lands, tapering as it
  // leaves. Shadow, body, the light on its ridge, and the drag of the bristles.
  const brush = (pts: [number, number][], w: number, col: RGB, impasto: number, alpha: number) => {
    const n = pts.length;
    const width = (t: number) => w * Math.min(1, 0.25 + t * 5) * (1 - 0.82 * t);
    const pass = (dx: number, dy: number, style: string, wMul: number, a: number) => {
      ctx.strokeStyle = style;
      ctx.globalAlpha = a;
      for (let i = 0; i < n - 1; i++) {
        ctx.lineWidth = Math.max(0.35 * k, width(i / (n - 1)) * wMul);
        ctx.beginPath();
        ctx.moveTo(pts[i][0] + dx, pts[i][1] + dy);
        ctx.lineTo(pts[i + 1][0] + dx, pts[i + 1][1] + dy);
        ctx.stroke();
      }
    };
    pass(1.2 * k, 1.4 * k, shade(col, -0.4), 1, 0.4 * impasto * alpha);
    pass(0, 0, css(col), 1, 0.92 * alpha);
    pass(-0.8 * k, -k, shade(col, 0.5), 0.3, 0.55 * impasto * alpha);
    if (!detailed) {
      ctx.globalAlpha = 1;
      return;
    }
    ctx.lineWidth = 0.55 * k;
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

  const colours = painting.days.slice(0, count).map((d) => moodColor(palette, toMood(d.mood!), ground));
  const varied = (c: RGB): RGB => (rand() < 0.35 ? mix(c, rand() < 0.5 ? [255, 255, 255] : [0, 0, 0], rand() * 0.18) : c);

  // The field.
  for (const st of strokes(painting, W, H, prep, opts.centerY)) {
    const age = clamp(st.day / painting.days.length);
    const bend = gauss() * 0.06;
    const pts: [number, number][] = [];
    for (let p = 0; p < 6; p++) {
      const t = p / 5;
      const a = st.heading + bend * t;
      const [x, y] = place.tip(st.x + st.length * t * Math.cos(a), st.y + st.length * t * Math.sin(a));
      pts.push([cx + x * unit, cy + y * unit]);
    }
    const width = (7 + rand() * 9) * (1 - 0.2 * age) * (0.55 + 0.45 * st.load) * k;
    brush(pts, width, varied(colours[st.from]), 1 - 0.4 * age, (1 - 0.15 * age) * (0.15 + 0.85 * st.load));
  }

  // The centre: a burst from the self, in today's colour only.
  const R = CENTRE * unit;
  const load = strengthAt(0);
  ctx.fillStyle = css(colours[0]);
  ctx.globalAlpha = 0.85 * load;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  for (let s = 0; s < 240; s++) {
    const th = rand() * Math.PI * 2;
    const r0 = rand() * R * 0.15;
    const len = R * (0.5 + rand() * 0.4);
    const pts: [number, number][] = [];
    for (let p = 0; p < 10; p++) {
      const rr = r0 + len * (p / 9);
      pts.push([cx + rr * Math.cos(th), cy + rr * Math.sin(th)]);
    }
    brush(pts, (2 + rand() * 3) * k + R * 0.035, varied(colours[0]), 1, 0.1 + 0.9 * load);
  }

  // Knife rays: long thin scratches from the centre through the field.
  if (count >= 7) {
    const rays = Math.round(5 + count / 20);
    ctx.lineWidth = 0.7 * k;
    ctx.globalAlpha = 0.6;
    for (let s = 0; s < rays; s++) {
      const th = rand() * Math.PI * 2;
      const [dx, dy] = [Math.cos(th), Math.sin(th)];
      const r0 = CENTRE * (1 + rand() * 0.4);
      const r1 = r0 + (place.radiusAt(count, dx, dy) - r0) * (0.7 + rand() * 0.3);
      const [x0, y0] = place.tip(r0 * dx, r0 * dy);
      const [x1, y1] = place.tip(r1 * dx, r1 * dy);
      ctx.strokeStyle = rand() < 0.6 ? (night ? '#f4f2ff' : '#ffffff') : night ? '#04061a' : '#1f2a52';
      ctx.beginPath();
      ctx.moveTo(cx + x0 * unit, cy + y0 * unit);
      ctx.lineTo(cx + x1 * unit, cy + y1 * unit);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
