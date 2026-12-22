/**
 * @aurascope/brand — the visual identity.
 *
 * Stock, inks, type and the paper primitives, importable by any surface. The
 * app consumes it; a marketing site or docs page can consume the same thing and
 * be unmistakably the same object.
 *
 * Styles are not imported here — a consumer picks what it needs:
 *
 *   import '@aurascope/brand/css';              // everything
 *   import '@aurascope/brand/css/tokens.css';   // just the custom properties
 *
 * The house rule, from docs/texture.md: texture is generated, never downloaded.
 * Grain, mottle, deckle and halftone are all produced at runtime from SVG
 * turbulence or canvas. There are no texture assets in this package, which is
 * why it stays sharp at any density and cannot rot when a host goes away.
 */

export {
  token,
  currentStock,
  onStockChange,
  STOCK_TOKENS,
  INK_TOKENS,
  AURA_TOKENS,
  MOOD_TOKENS,
  TYPE_TOKENS,
  TYPE_SCALE_TOKENS,
  SPACING_TOKENS,
  MATERIAL_TOKENS,
  type BrandToken,
  type Stock,
} from './tokens';

export { mountDeckleFilters, deckleFilter, fibreOffsets, DECKLE_COUNT } from './deckle';

export {
  halftone,
  halftoneImage,
  type HalftoneOptions,
  type HalftoneImageOptions,
} from './halftone';

export { auraHalo, type AuraBand, type AuraOptions } from './aura';

export {
  paintOrb,
  moodColor,
  moodAt,
  nearestMood,
  pigmentName,
  reactivity,
  scatter,
  MOODS,
  SAMPLE_WEEKS,
  type Mood,
  type OrbOptions,
} from './orb';

export { paintWaves, waveRadius } from './waves';
export { CARDS, cardById, type Card, type CardId, type CardOptions } from './cards';
export { paintWatercolour, type WatercolourOptions } from './watercolour';
