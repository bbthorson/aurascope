/**
 * "How we know": the wallpaper, in plain sentences.
 *
 * Every part of the painting comes from a number, and every number has to be
 * sayable on a card (docs/phenotyping.md, rail 9: if it cannot be said in one
 * sentence, it should not have been computed). This turns a person's check-ins
 * into those sentences, using the same functions that paint them, so what is
 * said can never drift from what is drawn.
 */

import { nearestMood } from '@aurascope/brand';
import { churnOf, circularMean, daysBetween, tiltOf, MIN_USUAL, type Checkin } from '../../shared/aura/checkins';

/** A mood's name for an angle on the wheel, lower-case, for the middle of a sentence. */
const name = (angle: number) => nearestMood(angle).name.toLowerCase();

/** At least this much tilt, or this much churn, is worth a sentence of its own. */
const NOTICEABLE = 0.15;

export function explainCheckins(list: readonly Checkin[], today: string): string[] {
  const latest = list[list.length - 1];
  if (!latest) return [];

  const lines: string[] = [];
  const span = daysBetween(list[0].day, today);

  lines.push(`The middle is today’s answer: ${name(latest.angle)}.`);

  lines.push(
    span < 7
      ? 'There is not yet a week of answers behind it, so the middle is large and soft and there is no outer paint.'
      : `The outer paint is your ${list.length} check-in${list.length === 1 ? '' : 's'} over ${span} days, a week at a time, with the oldest furthest out.`,
  );

  const before = list.slice(0, -1).filter((c) => daysBetween(c.day, today) < 28);
  if (before.length < MIN_USUAL) {
    lines.push('It needs a couple more check-ins to know what is usual for you, so it sits flat for now.');
  } else if (tiltOf(list, today) > NOTICEABLE) {
    lines.push(`It tips because today sits away from your usual of the past weeks, which has been ${name(circularMean(before.map((c) => c.angle)))}.`);
  } else {
    lines.push('It sits flat because today is close to your usual.');
  }

  const recent = list.filter((c) => daysBetween(c.day, today) < 28);
  if (recent.length < 3) {
    lines.push('Colours only scatter once there are three check-ins to compare.');
  } else if (churnOf(list, today) > NOTICEABLE) {
    lines.push('The colours scatter because your answers have jumped about between visits.');
  } else {
    lines.push('The colours are even because your answers have stayed close to each other.');
  }

  return lines;
}

/** Said once, under every explanation: this is a mirror of what you told it. */
export const HOW_WE_KNOW_NOTE =
  'This only repeats what you told it. It is not a measurement of you and it is never a diagnosis.';
