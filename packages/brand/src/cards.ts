/**
 * The cards: aura.scope.cards.
 *
 * A reading is data: `Painting`, from `@aurascope/model`. A card is how that
 * reading is drawn: the background style someone chooses, the way they would
 * choose a watch face. Every card is given the same painting and the same
 * layout (`field.ts`) and says the same things in its own medium, so changing
 * card never changes what the painting says.
 */

import type { Painting } from '@aurascope/model';
import type { PaintOptions } from './field';
import { paintOrb } from './orb';
import { paintWatercolour } from './watercolour';
import { paintWaves } from './waves';

export type Card = {
  id: string;
  name: string;
  /** One line on what it looks like. */
  note: string;
  paint: (canvas: HTMLCanvasElement, painting: Painting, opts?: PaintOptions) => void;
};

export const CARDS = [
  { id: 'classical', name: 'Classical', note: 'Oil, laid on with a knife', paint: paintOrb },
  { id: 'wave', name: 'Ambient wave', note: 'Soft bands of light', paint: paintWaves },
  { id: 'watercolour', name: 'Watercolour', note: 'Thin washes on rough paper', paint: paintWatercolour },
] as const satisfies readonly Card[];

export type CardId = (typeof CARDS)[number]['id'];

export function cardById(id: CardId | string): Card {
  return CARDS.find((c) => c.id === id) ?? CARDS[0];
}
