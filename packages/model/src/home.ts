import type { Checkin } from './checkins';
import { HOME_MIN_SPAN_DAYS, HOME_MIN_STRENGTH, HOME_MIN_TAPS, HOME_REVIEW_DAYS, HOME_REVIEW_DISTANCE } from './constants';
import { type Day, daysBetween } from './day';
import { median } from './math';
import { distance, type Point, strengthOf } from './mood';

/**
 * The home base: where someone's mood tends to return to (docs/model.md, 2).
 *
 * These functions only *suggest*. The app asks, stores the answer and passes
 * it back in, so the home base cannot move without the person agreeing.
 */

/** The middle of the taps, or null when they are too spread out for the middle to be a mood. */
const middle = (list: readonly Checkin[]): Point | null => {
  const p = { v: median(list.map((c) => c.mood.v)), a: median(list.map((c) => c.mood.a)) };
  return strengthOf(p) < HOME_MIN_STRENGTH ? null : p;
};

const upTo = (list: readonly Checkin[], today: Day) => list.filter((c) => daysBetween(c.day, today) >= 0);

/** A first home base, the middle of the taps so far, or null while it is too soon, or too mixed, to say. */
export function suggestHome(checkins: readonly Checkin[], today: Day): Point | null {
  const list = upTo(checkins, today);
  if (list.length < HOME_MIN_TAPS) return null;
  const span = Math.max(...list.map((c) => daysBetween(c.day, today)));
  return span < HOME_MIN_SPAN_DAYS ? null : middle(list);
}

/** Where the last four weeks sit, if that is far enough from home to be worth asking about. */
export function suggestNewHome(checkins: readonly Checkin[], home: Point, today: Day): Point | null {
  const recent = upTo(checkins, today).filter((c) => daysBetween(c.day, today) < HOME_REVIEW_DAYS);
  if (recent.length < HOME_MIN_TAPS) return null;
  const now = middle(recent);
  return now && distance(now, home) >= HOME_REVIEW_DISTANCE ? now : null;
}
