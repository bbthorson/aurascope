import { cardById, type CardId, type CardOptions } from '@aurascope/brand';

/** A tall phone screen at native resolution (iPhone 15/16 Pro). */
const PHONE = { width: 1179, height: 2556 };

/**
 * Paint the aura, in the chosen card, at phone resolution and hand it to the
 * person as a PNG.
 *
 * The canvas is attached inside `surface` while it paints, because the painter
 * reads its colours from the tokens in scope there, and a detached element has
 * none. The orb sits a little low, under where a lock screen puts the clock.
 */
export function saveWallpaper(surface: HTMLElement, opts: CardOptions, card: CardId): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;visibility:hidden';
  surface.appendChild(canvas);
  try {
    cardById(card).paint(canvas, { ...opts, size: PHONE, centerY: 0.6, weave: true });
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
