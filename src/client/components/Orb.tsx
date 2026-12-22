import { useEffect, useRef } from 'react';
import type { Painting } from '@aurascope/model';
import { cardById, onStockChange, type CardId } from '@aurascope/brand';
import { screenSize } from '../lib/wallpaper';

/**
 * The painted aura, in whichever card (background style) is chosen.
 *
 * It is always the shape of the wallpaper it will be saved as, so what is shown
 * is what is kept. The component only owns the canvas; the painting is the
 * brand's card. It repaints when its box changes size or the stock flips between
 * day and night, and coalesces bursts of changes into one paint per frame.
 */
export function Orb({
  painting,
  card = 'classical',
  className,
}: {
  painting: Painting;
  /** Which card paints it. */
  card?: CardId;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const latest = useRef({ painting, card });
  latest.current = { painting, card };

  const schedule = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (ref.current) cardById(latest.current.card).paint(ref.current, latest.current.painting);
    });
  };

  useEffect(schedule, [painting, card]);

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

  const { width, height } = screenSize();
  return <canvas ref={ref} className={className} style={{ aspectRatio: `${width} / ${height}` }} aria-hidden="true" />;
}
