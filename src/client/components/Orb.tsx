import { useEffect, useRef } from 'react';
import { onStockChange, paintOrb, type Mood } from '@aurascope/brand';

/**
 * The painted orb, sized by CSS.
 *
 * The component only owns the canvas; the painting is the brand's
 * (`paintOrb`), so the landing page, a postcard render and the app paint the
 * same picture from the same reading. It repaints when its box changes size or
 * the stock flips between day and night, and coalesces bursts of prop changes
 * (a slider being dragged) into one paint per frame.
 */
export function Orb({
  history,
  tilt = 0,
  weeks,
  now,
  weave = false,
  className,
}: {
  history: number;
  tilt?: number;
  weeks: readonly Mood[];
  now?: Mood;
  /** The canvas weave under the paint; off where the page ground already shows. */
  weave?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const latest = useRef({ history, tilt, weeks, now, weave });
  latest.current = { history, tilt, weeks, now, weave };

  const schedule = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (ref.current) paintOrb(ref.current, latest.current);
    });
  };

  useEffect(schedule, [history, tilt, weeks, now, weave]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const resize = new ResizeObserver(schedule);
    resize.observe(canvas);
    const unsubscribe = onStockChange(schedule);
    return () => {
      resize.disconnect();
      unsubscribe();
      cancelAnimationFrame(frame.current);
    };
    // schedule reads from refs, so it never needs re-binding.
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
