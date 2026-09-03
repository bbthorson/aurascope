import { useEffect, useRef, useState } from 'react';
import { halftoneImage, onStockChange } from '@aurascope/brand';
import type { CardImage } from '../../shared/bluesky/types';

/** Same-origin relay, used only when a direct anonymous load is refused. */
const proxy = (src: string) => `/img?url=${encodeURIComponent(src)}`;

/**
 * A photograph, printed.
 *
 * Screened rather than shown: a full-colour image on cotton rag reads as a
 * sticker on a letter, and is the fastest way to collapse the material fiction.
 * Halftoning is not a filter over the photo — it is how photographs actually
 * reach paper. Redraws when the stock changes so it prints in white ink at night.
 */
export function Plate({ image }: { image: CardImage }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    let cancelled = false;

    const paint = () => {
      halftoneImage(canvas, image.src, { proxy, cell: 6 }).then((ok) => {
        if (!cancelled) setFailed(!ok);
      });
    };

    paint();
    const unsubscribe = onStockChange(() => {
      if (!cancelled) paint();
    });

    return () => {
      // Screening is async and a card can be scrolled away mid-print.
      cancelled = true;
      unsubscribe();
    };
  }, [image.src]);

  if (failed) {
    // An unreadable image is described rather than silently dropped — the alt
    // text is what the author wrote about it, and it is still worth reading.
    return (
      <figure className="plate plate--absent">
        <figcaption>{image.alt ? `Image: ${image.alt}` : 'Image could not be printed'}</figcaption>
      </figure>
    );
  }

  return (
    <figure className="plate">
      <canvas
        ref={ref}
        width={640}
        height={400}
        role="img"
        aria-label={image.alt || 'Halftoned photograph'}
      />
      {image.alt && <figcaption>{image.alt}</figcaption>}
    </figure>
  );
}
