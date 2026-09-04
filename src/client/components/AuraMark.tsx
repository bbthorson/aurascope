import { useEffect, useRef } from 'react';
import { auraHalo, onStockChange, token, type BrandToken } from '@aurascope/brand';
import { auraBands } from '../../shared/aura/figure';
import { askSummary } from '../../shared/aura/ask';
import type { Axes } from '../../shared/aura/need';

/**
 * The aura, printed.
 *
 * Five plates, one ring each, overprinted slightly out of register — see
 * `packages/brand/src/aura.ts` for why it is a print rather than a glow, and
 * `src/shared/aura/figure.ts` for why the rings are the ranking weights rather
 * than a picture invented alongside them.
 *
 * **Nothing about how it looks is decided here.** The size comes from the
 * stylesheet — `.aura` plus whatever modifier the caller names — and the inks
 * come from the brand's tokens, resolved at paint time. The component measures
 * the box CSS gave it and prints into that, which is what lets the mark scale
 * with the layout on a phone rather than carrying a pixel count from the call
 * site. It repaints on resize and when the stock changes, so it prints in the
 * night plates without being told.
 *
 * Deliberately not decorative: the canvas carries the ask as its accessible
 * name. A mark nobody can read is an ornament, and this identity does not do
 * ornament.
 */
export function AuraMark({
  axes,
  resolution = 100,
  seed = 1,
  label,
  className = '',
}: {
  axes: Axes;
  /** How well-founded this is. A faint reading prints a faint mark. */
  resolution?: number;
  seed?: number;
  /** Overrides the accessible name. Defaults to the ask itself. */
  label?: string;
  /** A modifier from the stylesheet. Size and spacing live there. */
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bands = auraBands(axes);
  // Only the numbers matter to the paint; the identity of the array does not.
  const key = bands.map((b) => `${b.planet}:${b.coverage.toFixed(3)}`).join('|');

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const paint = () => {
      // The box CSS gave us, printed at the device's own resolution — a dot
      // screen is the one thing that cannot be allowed to go soft, and phones
      // are where this is mostly read.
      const box = canvas.getBoundingClientRect();
      const side = Math.round(Math.min(box.width, box.height));
      if (side <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(side * dpr);
      canvas.height = Math.round(side * dpr);

      // Inks are resolved at paint time rather than held, so the mark follows
      // the stock and a token edit reaches it without a rebuild.
      const inked = auraBands(axes).map((band) => ({
        ink: token(band.tokenName as BrandToken),
        weight: band.coverage,
      }));

      auraHalo(canvas, inked, {
        // Resolution is honesty, not styling: a barely-founded reading prints
        // a barely-there mark, floored so it never disappears entirely.
        density: Math.max(0.35, Math.min(1, resolution / 100)),
        seed,
        // The screen stays the same size to the eye at any density, and goes
        // finer on a small mark so the rings do not close up on each other.
        cell: (side >= 160 ? 5 : 4) * dpr,
      });
    };

    paint();

    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    const unsubscribe = onStockChange(paint);

    return () => {
      observer.disconnect();
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, resolution, seed]);

  return (
    <canvas
      ref={ref}
      className={`aura ${className}`.trim()}
      role="img"
      aria-label={label ?? `The aura for a request of ${askSummary(axes)}`}
    />
  );
}
