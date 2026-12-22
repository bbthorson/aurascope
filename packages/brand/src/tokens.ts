/**
 * Token names, typed.
 *
 * CSS is the single source of truth for the values — see css/tokens.css. This
 * module deliberately does not restate them: a duplicated palette is a palette
 * that drifts. JS consumers that genuinely need a resolved colour (canvas work,
 * mostly) read it at runtime with `token()`, which also means they follow the
 * viewer's stock automatically.
 */

export const STOCK_TOKENS = ['--stock', '--stock-lit', '--stock-deep', '--ground'] as const;

export const INK_TOKENS = ['--ink', '--ink-mid', '--ink-soft', '--ink-faint', '--accent'] as const;

/**
 * The mood palette: the circumplex of affect, one pigment every 45°, in
 * angle order from 0° (pleasant). The orb painter reads them in this order.
 */
export const MOOD_TOKENS = [
  '--mood-content',
  '--mood-joyful',
  '--mood-energised',
  '--mood-tense',
  '--mood-upset',
  '--mood-low',
  '--mood-tired',
  '--mood-calm',
] as const;

export const TYPE_TOKENS = ['--type-display', '--type-body'] as const;

export const TYPE_SCALE_TOKENS = [
  '--text-2xs',
  '--text-xs',
  '--text-caption',
  '--text-sm',
  '--text-note',
  '--text-base',
  '--text-md',
  '--text-lead',
  '--text-lg',
  '--text-xl',
  '--text-2xl',
  '--text-figure',
  '--text-3xl',
  '--text-title',
  '--text-headline',
  '--text-display',
  '--text-hero',
] as const;

export const SPACING_TOKENS = [
  '--space-1',
  '--space-2',
  '--space-3',
  '--space-4',
  '--space-5',
  '--space-6',
  '--space-8',
  '--space-10',
  '--space-12',
  '--space-16',
] as const;

export const MATERIAL_TOKENS = [
  '--rule',
  '--rule-strong',
  '--focus-ring',
  '--deboss',
  '--lift',
  '--radius-sm',
  '--radius-full',
] as const;

export type BrandToken =
  | (typeof STOCK_TOKENS)[number]
  | (typeof INK_TOKENS)[number]
  | (typeof MOOD_TOKENS)[number]
  | (typeof TYPE_TOKENS)[number]
  | (typeof TYPE_SCALE_TOKENS)[number]
  | (typeof SPACING_TOKENS)[number]
  | (typeof MATERIAL_TOKENS)[number];

/** Resolve a token against an element (defaults to the document root). */
export function token(name: BrandToken, el: Element = document.documentElement): string {
  return getComputedStyle(el).getPropertyValue(name).trim();
}

/** Which canvas is being painted on. Night is its own ground, not an inversion of day. */
export type Stock = 'day' | 'night';

export function currentStock(): Stock {
  const explicit = document.documentElement.getAttribute('data-theme');
  if (explicit === 'dark') return 'night';
  if (explicit === 'light') return 'day';
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
}

/** Call `onChange` whenever the stock changes. Returns an unsubscribe. */
export function onStockChange(onChange: (stock: Stock) => void): () => void {
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
  const handler = () => onChange(currentStock());
  mq?.addEventListener('change', handler);

  const observer = new MutationObserver(handler);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });

  return () => {
    mq?.removeEventListener('change', handler);
    observer.disconnect();
  };
}
