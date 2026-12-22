/**
 * Check-ins as they are saved: one tap on how someone is, once a day.
 *
 * What they mean and how they are painted is `@aurascope/model`'s business
 * (docs/model.md), reached through `client/lib/taps.ts`. Days are local calendar
 * dates as `YYYY-MM-DD`; storage is the client's (`client/lib/checkins.ts`).
 */

export type Checkin = {
  /** Local calendar day, `YYYY-MM-DD`. */
  day: string;
  /** The mood's angle on the wheel, degrees. */
  angle: number;
};

export const MAX_CHECKINS = 400;
const dayNumber = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);

const norm = (a: number) => ((a % 360) + 360) % 360;
/** Add today's answer. A second answer on the same day replaces the first. */
export function record(list: readonly Checkin[], day: string, angle: number): Checkin[] {
  const next = [...list.filter((c) => c.day !== day), { day, angle: norm(angle) }];
  next.sort((a, b) => dayNumber(a.day) - dayNumber(b.day));
  return next.slice(-MAX_CHECKINS);
}
