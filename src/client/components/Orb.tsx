import { useEffect, useRef } from 'react';
import type { Painting } from '@aurascope/model';
import { cardById, onStockChange, type CardId, type Mood } from '@aurascope/brand';

/**
 * The painted aura, sized by CSS, in whichever card (background style) is
 * chosen.
 *
 * The component only owns the canvas; the painting is the brand's card, so
 * the front page, a postcard render and the app paint the same picture from
 * the same reading. It repaints when its box changes size or
 * the stock flips between day and night, and coalesces bursts of prop changes
 * (a slider being dragged) into one paint per frame.
 */
export function Orb({
  history,
  tilt = 0,
  churn,
  weeks,
  now,
  painting,
  card = 'classical',
  weave = false,
  className,
}: {
  history: number;
  tilt?: number;
  /** How unsettled the stretch was; defaults to the tilt. */
  churn?: number;
  weeks: readonly Mood[];
  now?: Mood;
  /** The new model's reading, for the cards that draw from it. */
  painting?: Painting;
  /** Which card paints it. */
  card?: CardId;
  /** The canvas weave under the paint; off where the page ground already shows. */
  weave?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const latest = useRef({ history, tilt, churn, weeks, now, painting, weave, card });
  latest.current = { history, tilt, churn, weeks, now, painting, weave, card };

  const schedule = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (ref.current) cardById(latest.current.card).paint(ref.current, latest.current);
    });
  };

  useEffect(schedule, [history, tilt, churn, weeks, now, painting, weave, card]);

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
