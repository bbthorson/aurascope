/**
 * Deckle edges.
 *
 * The torn edge is an SVG turbulence filter displacing a card's paper layer.
 * Any surface using `.sheet` needs these filter definitions present in the
 * document once; this injects them so a consumer does not have to paste SVG
 * into their markup.
 *
 * Five seeds, assigned per card by index, so consecutive cards are never torn
 * the same way — sheets cut from a ream never are.
 */

export const DECKLE_COUNT = 5;

const SEEDS = [
  { seed: 7, freq: '0.026 0.088', scale: 6 },
  { seed: 23, freq: '0.031 0.075', scale: 7 },
  { seed: 41, freq: '0.024 0.101', scale: 6 },
  { seed: 58, freq: '0.034 0.082', scale: 7 },
  { seed: 92, freq: '0.028 0.094', scale: 8 },
];

const MOUNT_ID = 'aurascope-deckle-filters';

/** The CSS filter reference for a card at this index. */
export function deckleFilter(index: number): string {
  return `url(#deckle${((index % DECKLE_COUNT) + DECKLE_COUNT) % DECKLE_COUNT})`;
}

/** Inject the filter definitions. Idempotent; safe to call from any component. */
export function mountDeckleFilters(doc: Document = document): void {
  if (doc.getElementById(MOUNT_ID)) return;

  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = MOUNT_ID;
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.style.position = 'absolute';

  svg.innerHTML = SEEDS.map(
    ({ seed, freq, scale }, i) => `
    <filter id="deckle${i}" x="-7%" y="-7%" width="114%" height="114%">
      <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="4" seed="${seed}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`,
  ).join('');

  doc.body.appendChild(svg);
}

/**
 * Per-sheet fibre offsets. Every sheet gets its own position in the noise, so
 * no two cards are the same piece of paper.
 */
export function fibreOffsets(index: number): Record<string, string> {
  return {
    '--fibre-x': `${index * 47}px`,
    '--fibre-y': `${index * 83}px`,
    '--mottle-x': `${index * -113}px`,
    '--mottle-y': `${index * 71}px`,
  };
}
