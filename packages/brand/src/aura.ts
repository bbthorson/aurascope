/**
 * The aura mark.
 *
 * An aura on a screen wants to be a glow, and a glow is the one thing this
 * identity does not do — glass and light, when everything else here is paper
 * and ink. So the aura is *printed*: one halftone screen per plate, each on its
 * own angle, laid over the last and slightly out of register, the way a riso
 * with five drums would actually put it down.
 *
 * That keeps it honest as well as on-brand. The mark is not a mood or an
 * atmosphere; it is a rendering of the weights the feed will actually rank
 * with, one ring per plate, and a plate that is asked for more is laid down
 * heavier. Someone can read the picture and then go check the arithmetic, which
 * is the property `docs/atproto.md` asks of every number we show.
 *
 * Generated, never downloaded — `docs/texture.md`. There is no asset here, and
 * the ink colours are resolved from the page so the mark follows the stock.
 */

import { halftone } from './halftone';
import { currentStock, type Stock } from './tokens';

export type AuraBand = {
  /** Resolved ink colour for this plate. */
  ink: string;
  /** How much of this plate to lay down, 0–1. */
  weight: number;
};

export type AuraOptions = {
  /** Screen cell size in px. Larger reads chunkier and costs less. */
  cell?: number;
  /**
   * Overall ink density, 0–1 — the resolution of the reading this came from.
   * A barely-founded aura prints faint, for the same reason `auraInk()` exists.
   */
  density?: number;
  /** Fixes the misregistration, so one aura always prints the same way. */
  seed?: number;
  /** Overrides the stock. Only for tests; the default follows the page. */
  stock?: Stock;
};

/** Real separation angles, one per plate, so the screens never moiré. */
const ANGLES = [15, 75, 45, 105, 135];

/** How far off register each plate sits, in px, at a 220px mark. */
const SLIP = 2.4;

/**
 * Paint the bands onto the canvas as overprinted halftone rings.
 *
 * Bands print in the order given, innermost first. Weight drives how dark and
 * how fat a ring is rather than where it sits: keeping the radii fixed is what
 * lets two auras be compared at a glance — the rings are always the same five
 * plates in the same places, and only the ink laid down changes.
 */
export function auraHalo(
  canvas: HTMLCanvasElement,
  bands: AuraBand[],
  options: AuraOptions = {},
): void {
  const { cell = 5, density = 1, seed = 1, stock = currentStock() } = options;

  const w = canvas.width;
  const h = canvas.height;
  if (w === 0 || h === 0 || bands.length === 0) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);

  // Ink on light stock goes darker where plates overlap. On black cotton it is
  // opaque and lighter than the sheet, so overlap adds instead.
  const composite: GlobalCompositeOperation = stock === 'night' ? 'lighter' : 'multiply';

  const cx = w / 2;
  const cy = h / 2;
  const outer = Math.min(w, h) / 2;
  const slip = (SLIP * Math.min(w, h)) / 220;

  bands.forEach((band, i) => {
    const strength = clamp01(band.weight) * clamp01(density);
    if (strength <= 0.02) return;

    // Rings from the middle out, with room at the edge for the deckle of the
    // sheet underneath to still read.
    const spread = bands.length > 1 ? i / (bands.length - 1) : 0;
    const radius = outer * (0.26 + 0.62 * spread);
    // A heavier ask is a fatter ring as well as a darker one.
    const band0 = radius * (0.2 + 0.34 * strength);

    // Off register, deterministically — the whole point of the detail is that
    // it is fixed for a given mark rather than jittering on every repaint.
    const drift = (seed * 2.399963 + i * 1.61803) % (Math.PI * 2);
    const ox = cx + Math.cos(drift) * slip;
    const oy = cy + Math.sin(drift) * slip;

    halftone(
      canvas,
      (octx, ow, oh) => {
        // White ground: halftone reads luminance, and an unpainted canvas is
        // black to getImageData, which would print a solid rectangle.
        octx.fillStyle = '#ffffff';
        octx.fillRect(0, 0, ow, oh);

        const g = octx.createRadialGradient(ox, oy, 0, ox, oy, radius + band0);
        const inner = Math.max(0, (radius - band0) / (radius + band0));
        const peak = radius / (radius + band0);
        g.addColorStop(0, `rgba(0, 0, 0, ${0.16 * strength})`);
        g.addColorStop(Math.max(inner, 0.001), 'rgba(0, 0, 0, 0)');
        g.addColorStop(peak, `rgba(0, 0, 0, ${strength})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');

        octx.fillStyle = g;
        octx.fillRect(0, 0, ow, oh);
      },
      {
        cell,
        angle: ANGLES[i % ANGLES.length],
        ink: band.ink,
        clear: false,
        composite,
      },
    );
  });
}

function clamp01(n: number): number {
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
}
