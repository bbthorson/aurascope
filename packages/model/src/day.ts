/**
 * Days are the person's own calendar dates, `YYYY-MM-DD`. The package never
 * reads a clock or a time zone: the app says what day it is.
 */
export type Day = string;

function dayNumber(day: Day): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  const ms = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
  // Date.UTC rolls 2026-02-31 over into March, so check it survived the trip.
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== day) {
    throw new RangeError(`Not a calendar day: ${day}`);
  }
  return ms / 86_400_000;
}

export const daysBetween = (from: Day, to: Day) => dayNumber(to) - dayNumber(from);

export const addDays = (day: Day, n: number): Day =>
  new Date((dayNumber(day) + n) * 86_400_000).toISOString().slice(0, 10);
