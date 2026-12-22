/**
 * This device's check-ins, read by the mood model (docs/model.md).
 *
 * The saved check-ins hold an angle on the mood wheel; the model wants a point
 * on it. Nothing here decides anything: it only translates.
 */

import { addDays, DAYS, explain, METHOD_VERSION, paint, type Checkin as Tap, type Painting, pointAt, WEEKS } from '@aurascope/model';
import { moodAt, type Mood } from '@aurascope/brand';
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

/** Said once, under every explanation: this is a mirror of what you told it. */
export const HOW_WE_KNOW_NOTE =
  'This only repeats what you told it. It is not a measurement of you and it is never a diagnosis.';

/**
 * A painting from one colour a week, newest first, for the two things that are
 * not check-ins: a birth chart and a Bluesky feed. Neither is a mood, so neither
 * goes through the model; this only gives them its shape, so every card can draw
 * them.
 */
export function paintWeeks(
  weeks: readonly Mood[],
  today: string,
  { history, now, tilt = 0, roughness = 0, confidence = 1 }: {
    history: number;
    now: Mood;
    tilt?: number;
    roughness?: number;
    /** How sure the days behind today are; today itself is always certain. */
    confidence?: number;
  },
): Painting {
  // Never past the last week given: a week is not repeated to fill the space.
  const known = weeks.length ? Math.min(history, weeks.length * 7 - 1, DAYS - 1) : 0;
  return {
    method: METHOD_VERSION,
    days: Array.from({ length: DAYS }, (_, d) => {
      const m = d === 0 ? now : moodAt(weeks, Math.min(d, (weeks.length - 1) * 7));
      return {
        day: addDays(today, -d),
        mood: d <= known ? pointAt(m.angle, m.strength) : null,
        confidence: d > known ? 0 : d === 0 ? 1 : confidence,
      };
    }),
    weeks: Array.from({ length: WEEKS }, (_, w) =>
      w * 7 <= known ? { roughness, from: 'signals' as const } : { roughness: null, from: null },
    ),
    tilt,
    ask: false,
  };
}
