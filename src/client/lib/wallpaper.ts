import type { Painting } from '@aurascope/model';
import { cardById, type CardId } from '@aurascope/brand';

/** A tall phone screen at native resolution (iPhone 15/16 Pro), for when we are not on a phone. */
const PHONE = { width: 1179, height: 2556 };

/** The screen a wallpaper is for, upright: this one if it is a phone, otherwise a typical one. */
export function screenSize(): { width: number; height: number } {
  const short = Math.min(screen.width, screen.height);
  const long = Math.max(screen.width, screen.height);
  if (!short || short > 500) return PHONE;
  const dpr = window.devicePixelRatio || 1;
  return { width: Math.round(short * dpr), height: Math.round(long * dpr) };
}

/**
 * Paint the aura, in the chosen card, to fill this phone's screen and hand it to
 * the person as a PNG.
 *
 * The canvas is attached inside `surface` while it paints, because the painter
 * reads its colours from the tokens in scope there, and a detached element has
 * none.
 */
export function saveWallpaper(surface: HTMLElement, painting: Painting, card: CardId): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;visibility:hidden';
  surface.appendChild(canvas);
  try {
    cardById(card).paint(canvas, painting, { size: screenSize() });
  } catch (err) {
    canvas.remove();
    return Promise.reject(err);
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      canvas.remove();
      if (!blob) return reject(new Error('Could not paint the wallpaper'));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aurascope-wallpaper.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    }, 'image/png');
  });
}
