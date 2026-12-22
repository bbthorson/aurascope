/**
 * This device's check-ins, read by the mood model (docs/model.md).
 *
 * The saved check-ins hold an angle on the mood wheel; the model wants a point
 * on it. Nothing here decides anything: it only translates.
 */

import {
  addDays,
  type Checkin as Tap,
  DAYS,
  explain,
  METHOD_VERSION,
  type MoodName,
  nearestMood,
  paint,
  type Painting,
  type Point,
  pointAt,
  suggestHome,
  suggestNewHome,
  WEEKS,
} from '@aurascope/model';
import { moodAt, type Mood } from '@aurascope/brand';
import { type Checkin, daysBetween, type Saved } from './checkins';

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

export const paintTaps = (list: readonly Checkin[], today: string, home?: Point): Painting =>
  paint({ checkins: taps(list), home }, today);

export const explainTaps = (list: readonly Checkin[], today: string, home?: Point): string[] =>
  list.length ? explain({ checkins: taps(list), home }, today) : [];

/** Days before their usual is asked about again, whatever they answered. */
const ASK_AGAIN_DAYS = 28;

/** A usual worth asking about, and the mood that names it. */
export type Suggestion = { home: Point; mood: MoodName };

/**
 * The usual their own check-ins suggest: a first one, or a new one if the last
 * four weeks have moved. Null when there is nothing to ask, or we asked lately.
 */
export function suggestUsual({ checkins, home, homeAsked }: Saved, today: string): Suggestion | null {
  if (homeAsked && daysBetween(homeAsked, today) < ASK_AGAIN_DAYS) return null;
  const list = taps(checkins);
  const found = home ? suggestNewHome(list, home, today) : suggestHome(list, today);
  if (!found) return null;
  const mood = nearestMood(found);
  // Moved, but not to another mood: there would be nothing to ask.
  return home && mood === nearestMood(home) ? null : { home: found, mood };
}

/** Said once, under every explanation: this is a mirror of what you told it. */
export const HOW_WE_KNOW_NOTE =
  'This only repeats what you told it. It is not a measurement of you and it is never a diagnosis.';

/**
 * A painting from one colour a week, newest first, for a birth chart. A chart is
 * not a mood, so it never goes through the model; this only gives it the model's
 * shape, so every card can draw it.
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
