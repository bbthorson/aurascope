/**
 * Halftone.
 *
 * Photographs have to be *printed*, not filtered. A full-colour image on cotton
 * rag reads as a sticker on a letter and is the fastest way to break the whole
 * material fiction — so images get screened, which is how photographs actually
 * reach paper.
 *
 * Real halftone: dot area tracks luminance. Not a fixed-size dot mask, which
 * looks like a texture overlay rather than a print.
 */

import { token } from './tokens';

export type HalftoneOptions = {
  /** Screen cell size in px. Larger reads chunkier and costs less. */
  cell?: number;
  /** Screen angle in degrees. 15° is the classic single-screen angle. */
  angle?: number;
  /** Ink colour. Defaults to the page's own --ink, so it follows the stock. */
  ink?: string;
  /**
   * Clear the canvas first. False lays this screen over what is already there,
   * which is how more than one plate reaches one sheet.
   */
  clear?: boolean;
  /**
   * How this plate meets the ones under it. `multiply` is ink on light stock —
   * overlapping dots go darker. On black cotton the ink is opaque and lighter
   * than the sheet, so `lighter` is the honest one there.
   */
  composite?: GlobalCompositeOperation;
};

/** Paint `source` onto `canvas` as a halftone screen. */
export function halftone(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource | ((ctx: CanvasRenderingContext2D, w: number, h: number) => void),
  options: HalftoneOptions = {},
): void {
  const { cell = 7, angle = 15, ink, clear = true, composite } = options;
  const w = canvas.width;
  const h = canvas.height;
  if (w === 0 || h === 0) return;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) return;

  if (typeof source === 'function') source(octx, w, h);
  else octx.drawImage(source, 0, 0, w, h);

  let px: Uint8ClampedArray;
  try {
    px = octx.getImageData(0, 0, w, h).data;
  } catch {
    // Tainted canvas — a cross-origin image without CORS. Leave the canvas
    // blank rather than throwing; the caller decides what to show instead.
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  if (clear) ctx.clearRect(0, 0, w, h);
  ctx.save();
  if (composite) ctx.globalCompositeOperation = composite;
  ctx.fillStyle = ink ?? token('--ink');

  const rad = (angle * Math.PI) / 180;
  const ca = Math.cos(rad);
  const sa = Math.sin(rad);
  const reach = Math.ceil(Math.hypot(w, h) / 2) + cell;

  for (let v = -reach; v <= reach; v += cell) {
    for (let u = -reach; u <= reach; u += cell) {
      const x = Math.round(u * ca - v * sa + w / 2);
      const y = Math.round(u * sa + v * ca + h / 2);
      if (x < 0 || y < 0 || x >= w || y >= h) continue;

      const o = (y * w + x) * 4;
      // Rec. 601 luma, then dot area tracks darkness.
      const lum = (0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]) / 255;
      const r = (1 - lum) * cell * 0.78;
      if (r < 0.28) continue;

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export type HalftoneImageOptions = HalftoneOptions & {
  /**
   * Same-origin fallback for when the source will not load cross-origin.
   *
   * Screening needs pixel access, and pixel access needs CORS. If the host does
   * not send permissive headers the anonymous load fails outright, and we retry
   * through this. Returning undefined means "give up quietly".
   */
  proxy?: (src: string) => string | undefined;
};

function load(src: string, anonymous: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (anonymous) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

/**
 * Screen a remote image onto a canvas.
 *
 * Resolves true if something was printed, false if the image could not be read
 * at all — the caller decides what to show instead, rather than being handed a
 * blank canvas with no explanation.
 */
export async function halftoneImage(
  canvas: HTMLCanvasElement,
  src: string,
  options: HalftoneImageOptions = {},
): Promise<boolean> {
  const { proxy, ...rest } = options;

  let img: HTMLImageElement | null = null;
  try {
    img = await load(src, true);
  } catch {
    const viaProxy = proxy?.(src);
    if (!viaProxy) return false;
    try {
      img = await load(viaProxy, true);
    } catch {
      return false;
    }
  }

  // Match the canvas to the image's shape so the screen is not stretched — a
  // distorted dot grid stops reading as print and starts reading as a bug.
  const ratio = img.naturalWidth / Math.max(img.naturalHeight, 1);
  canvas.height = Math.round(canvas.width / (ratio || 1.5));

  halftone(canvas, img, rest);
  return true;
}
