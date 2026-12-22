/**
 * This device's check-ins, read by the new mood model (docs/model.md).
 *
 * Only cards that draw from the new model use this. The saved check-ins hold
 * an angle on the mood wheel; the model wants a point on it.
 */

import { addDays, explain, paint, type Checkin as Tap, type Painting, pointAt } from '@aurascope/model';
import type { Checkin } from '../../shared/aura/checkins';

/** A stored day can be damaged; one that is not on the calendar is skipped, never an error. */
const isReal = (day: string) => {
  try {
    addDays(day, 0);
    return true;
  } catch {
    return false;
  }
};

const taps = (list: readonly Checkin[]): Tap[] =>
  list.filter((c) => isReal(c.day)).map((c) => ({ day: c.day, mood: pointAt(c.angle) }));

export const paintTaps = (list: readonly Checkin[], today: string): Painting => paint({ checkins: taps(list) }, today);

export const explainTaps = (list: readonly Checkin[], today: string): string[] =>
  list.length ? explain({ checkins: taps(list) }, today) : [];
