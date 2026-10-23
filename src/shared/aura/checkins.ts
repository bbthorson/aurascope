/**
 * Check-ins: the wallpaper built from what a person has told us, visit by
 * visit, before any sensor exists.
 *
 * A check-in is one tap on how they are, once a day. From a list of them this
 * module paints the same picture the full model will: the centre is the latest
 * answer, the field is the weeks behind it, tilt is how far today sits from
 * their usual, and churn is how much their answers jump between visits. Every
 * number can be said in one sentence, which is the rule (docs/phenotyping.md).
 *
 * Pure, so it tests without a browser. Days are local calendar dates as
 * `YYYY-MM-DD`; storage is the client's business (`client/lib/checkins.ts`).
 */

import { clamp } from './need';
import { tiltFor, type Mood } from './sign-palette';

export type Checkin = {
  /** Local calendar day, `YYYY-MM-DD`. */
  day: string;
  /** The mood's angle on the wheel, degrees. */
  angle: number;
};

export type CheckinPainting = { history: number; tilt: number; churn: number; weeks: Mood[]; now: Mood };

export const MAX_CHECKINS = 400;
/** Fewer earlier check-ins than this and "your usual" means nothing yet. */
export const MIN_USUAL = 2;

const dayNumber = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);

const norm = (a: number) => ((a % 360) + 360) % 360;
/** Shortest distance between two angles on the wheel, 0–180. */
export const gap = (a: number, b: number) => {
  const d = Math.abs(norm(a) - norm(b));
  return Math.min(d, 360 - d);
};

/** The average of angles on a circle, so 350° and 10° average to 0°, not 180°. */
export function circularMean(angles: readonly number[]): number {
  if (!angles.length) return 0;
  const rad = (a: number) => (a * Math.PI) / 180;
  const x = angles.reduce((s, a) => s + Math.cos(rad(a)), 0);
  const y = angles.reduce((s, a) => s + Math.sin(rad(a)), 0);
  return norm((Math.atan2(y, x) * 180) / Math.PI);
}

/** Add today's answer. A second answer on the same day replaces the first. */
export function record(list: readonly Checkin[], day: string, angle: number): Checkin[] {
  const next = [...list.filter((c) => c.day !== day), { day, angle: norm(angle) }];
  next.sort((a, b) => dayNumber(a.day) - dayNumber(b.day));
  return next.slice(-MAX_CHECKINS);
}

const within = (list: readonly Checkin[], today: string, from: number, to: number) =>
  list.filter((c) => {
    const ago = daysBetween(c.day, today);
    return ago >= from && ago < to;
  });

/** How much answers jump between visits, 0 (steady) to 1 (all over the wheel). */
export function churnOf(list: readonly Checkin[], today: string): number {
  const recent = within(list, today, 0, 28);
  if (recent.length < 3) return 0;
  let sum = 0;
  for (let i = 1; i < recent.length; i++) sum += gap(recent[i].angle, recent[i - 1].angle) ** 2;
  const rms = Math.sqrt(sum / (recent.length - 1)) / 180;
  // Neighbouring moods (a step or so) are ordinary; half the wheel is chaos.
  return clamp((rms - 0.12) / 0.4, 0, 1);
}

/** How far today sits from the person's usual, as the painter's tilt. */
export function tiltOf(list: readonly Checkin[], today: string): number {
  const latest = list[list.length - 1];
  if (!latest) return 0;
  const before = within(list.slice(0, -1), today, 0, 28);
  if (before.length < MIN_USUAL) return 0;
  return tiltFor(gap(latest.angle, circularMean(before.map((c) => c.angle))) / 180);
}

/** One colour per week, newest first; a week with no check-ins keeps the colour before it. */
export function weeklyMoods(list: readonly Checkin[], today: string, weeks = 9): Mood[] {
  const out: Mood[] = [];
  for (let w = 0; w < weeks; w++) {
    const inWeek = within(list, today, 7 * w, 7 * (w + 1));
    if (inWeek.length) out.push({ angle: circularMean(inWeek.map((c) => c.angle)), strength: 0.7 });
    else if (out.length) out.push(out[out.length - 1]);
  }
  // Weeks before the first check-in are not painted at all.
  return out;
}

/** The check-ins as the painter's inputs. Day one is a big, soft centre and no field. */
export function paintingFromCheckins(list: readonly Checkin[], today: string): CheckinPainting {
  const latest = list[list.length - 1];
  if (!latest) return { history: 0, tilt: 0, churn: 0, weeks: [], now: { angle: 0, strength: 0 } };
  return {
    history: clamp(daysBetween(list[0].day, today), 0, 90),
    tilt: tiltOf(list, today),
    churn: churnOf(list, today),
    weeks: weeklyMoods(list, today),
    now: { angle: latest.angle, strength: 0.85 },
  };
}
