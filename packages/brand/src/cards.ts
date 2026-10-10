/**
 * The cards: aura.scope.cards.
 *
 * A reading is data — a history of moods, how you are now, how far you have
 * drifted. A card is how that reading is drawn: the background style someone
 * chooses, the way they would choose a watch face. Every card encodes the same
 * things (docs/app.md, "The orb") in its own medium, so changing card never
 * changes what the painting says.
 */

import { paintOrb, type OrbOptions } from './orb';
import { paintWaves } from './waves';

export type Card = {
  id: string;
  name: string;
  /** One line on what it looks like. */
  note: string;
  paint: (canvas: HTMLCanvasElement, opts: OrbOptions) => void;
};

export const CARDS = [
  { id: 'classical', name: 'Classical', note: 'Oil, laid on with a knife', paint: paintOrb },
  { id: 'wave', name: 'Ambient wave', note: 'Soft light, moving slowly', paint: paintWaves },
] as const satisfies readonly Card[];

export type CardId = (typeof CARDS)[number]['id'];

export function cardById(id: CardId | string): Card {
  return CARDS.find((c) => c.id === id) ?? CARDS[0];
}
