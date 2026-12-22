/**
 * @aurascope/brand — the look, and the cards that paint an aura.
 *
 * Styles are not imported here; a consumer picks what it needs:
 *
 *   import '@aurascope/brand/css';              // everything
 *   import '@aurascope/brand/css/tokens.css';   // just the custom properties
 *
 * Texture is generated, never downloaded: weave, paper grain and brushwork are
 * all painted at runtime, so it stays sharp at any size.
 */

export {
  token,
  currentStock,
  onStockChange,
  STOCK_TOKENS,
  INK_TOKENS,
  MOOD_TOKENS,
  TYPE_TOKENS,
  TYPE_SCALE_TOKENS,
  SPACING_TOKENS,
  MATERIAL_TOKENS,
  type BrandToken,
  type Stock,
} from './tokens';

export {
  paintOrb,
  moodColor,
  moodAt,
  nearestMood,
  pigmentName,
  MOODS,
  type Mood,
} from './orb';

export { paintWaves, waveRadius } from './waves';
export { CARDS, cardById, type Card, type CardId } from './cards';
export { paintWatercolour } from './watercolour';
export { CENTRE_Y, type PaintOptions } from './field';
