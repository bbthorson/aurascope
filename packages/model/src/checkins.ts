import { type Day, daysBetween } from './day';
import type { Point } from './mood';

/** One tap: how someone said they were on a day. */
export type Checkin = { day: Day; mood: Point };

/** Add a tap. A second tap on the same day replaces the first. Oldest first. */
export function record(list: readonly Checkin[], checkin: Checkin): Checkin[] {
  return sorted([...list.filter((c) => c.day !== checkin.day), checkin]);
}

/** Oldest first. */
export const sorted = (list: readonly Checkin[]) => [...list].sort((a, b) => daysBetween(b.day, a.day));
