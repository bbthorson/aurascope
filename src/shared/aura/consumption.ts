/**
 * Consumption: how tense the feed in front of someone was, day by day.
 *
 * The input is public posts from the accounts the signed-in person follows,
 * the nearest public stand-in for their timeline. It is what they were
 * offered, not what they saw: an API gives posts, never scroll depth. The
 * reading says so, and nothing here claims more.
 *
 * Each post is scored by the existing regex classifier and the documented
 * planet table (`supply-demand.ts`): a post is tense to the extent its planet
 * offers something loud and heavy. A day's tension is the mean of its scored
 * posts, and a day with too few is dropped, never scored as zero.
 *
 * Days are then read the way the model reads them (docs/model.md): against the
 * person's own usual, as a robust z-score. There is no 90-day history to lean
 * on yet, so "usual" is the median of the other days in this window. Short,
 * medium and long are the last two days, the last week, and the whole window.
 *
 * Only the text of other people's posts passes through here, in memory, and
 * only the day counts survive. Nothing is stored and nothing leaves the
 * device. See docs/model.md ("Inputs, and where they come from").
 */

import { classifyText } from '../feed-builder';
import { clamp } from './need';
import { PLANET_OFFER } from './supply-demand';
import { daysBetween } from './checkins';
import { levelAndDisagreement, levelUnit, moodFor, rmssd, robustZ, tiltOf, churnOf, type Timescale } from './model';
import type { Mood } from './sign-palette';

export type FeedPost = { text: string; createdAt: string };
export type DayTension = { day: string; tension: number; posts: number };

/** Scored posts a day needs before it counts. */
export const MIN_POSTS_PER_DAY = 4;
/** Days needed before "your usual" means anything. */
export const MIN_DAYS = 8;
/** Days of history the field is painted from. */
export const WINDOW_DAYS = 28;
/** The model's churn thresholds were tuned on a five-signal composite; a lone
 *  signal is noisier by about this factor, so its jumpiness is scaled to match. */
export const SINGLE_SIGNAL_SCALE = 0.67 / 1.41;

/**
 * How tense a post is, 0–1: the loud and the heavy in what its planet offers
 * (`PLANET_OFFER`). A judgement call, like the table it comes from. `null` when
 * the classifier finds nothing in the post.
 */
export function postTension(text: string | undefined): number | null {
  const c = classifyText(text);
  if (!c) return null;
  const offer = PLANET_OFFER[c.planet];
  return clamp((Math.max(0, offer.arousal) + Math.max(0, offer.valence)) / 200, 0, 1);
}

/** A calendar date in the person's own time zone, `YYYY-MM-DD`. */
export function localDay(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Group posts by day and keep the days with enough scored posts. Oldest first. */
export function dailyTension(posts: readonly FeedPost[], dayOf: (iso: string) => string = localDay): DayTension[] {
  const byDay = new Map<string, number[]>();
  for (const post of posts) {
    const t = postTension(post.text);
    if (t === null || Number.isNaN(Date.parse(post.createdAt))) continue;
    const day = dayOf(post.createdAt);
    byDay.set(day, [...(byDay.get(day) ?? []), t]);
  }
  return [...byDay.entries()]
    .filter(([, ts]) => ts.length >= MIN_POSTS_PER_DAY)
    .map(([day, ts]) => ({ day, tension: ts.reduce((a, b) => a + b, 0) / ts.length, posts: ts.length }))
    .sort((a, b) => (a.day < b.day ? -1 : 1));
}

/** The feed as weekly colours: the shape `paintWeeks` turns into a painting. */
export type FeedPainting = { history: number; tilt: number; churn: number; weeks: Mood[]; now: Mood };

export type FeedReading = {
  /** Null when there are too few days to say anything. */
  painting: FeedPainting | null;
  /** Days that had enough posts to score. */
  days: number;
  /** Posts behind those days. */
  posts: number;
  /** One sentence, in plain words. */
  because: string;
};

const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Read a window of daily tension as the model would, against its own median. */
export function readFeed(daily: readonly DayTension[], today: string): FeedReading {
  const posts = daily.reduce((a, d) => a + d.posts, 0);
  if (daily.length < MIN_DAYS) {
    return {
      painting: null,
      days: daily.length,
      posts,
      because: `Only ${daily.length} day${daily.length === 1 ? '' : 's'} of your feed had enough to read. It takes about ${MIN_DAYS} to compare against your own usual.`,
    };
  }

  const scored = daily.map((d) => ({
    day: d.day,
    z: robustZ(d.tension, daily.filter((o) => o !== d).map((o) => o.tension)) ?? 0,
  }));
  const ago = (day: string) => daysBetween(day, today);
  const within = (n: number) => scored.filter((s) => ago(s.day) >= 0 && ago(s.day) < n).map((s) => s.z);

  // A window with no scored days borrows the next wider one, so absence is
  // never a score of zero.
  const long = mean(scored.map((s) => s.z));
  const medium = within(7).length ? mean(within(7)) : long;
  const short = within(2).length ? mean(within(2)) : medium;
  const axes: Record<Timescale, number> = { short, medium, long };
  const { disagreement } = levelAndDisagreement(axes);

  const jump = rmssd(scored.filter((s) => ago(s.day) < WINDOW_DAYS).map((s) => s.z)) * SINGLE_SIGNAL_SCALE;

  // One colour per week, newest first; a week with no scored days keeps the one before.
  const weeks: Mood[] = [];
  for (let w = 0; w < 9; w++) {
    const inWeek = scored.filter((s) => ago(s.day) >= 7 * w && ago(s.day) < 7 * (w + 1)).map((s) => s.z);
    if (inWeek.length) weeks.push(moodFor(levelUnit(mean(inWeek))));
    else if (weeks.length) weeks.push(weeks[weeks.length - 1]);
  }

  const diff = short - long;
  const because =
    Math.abs(diff) < 0.5
      ? `The last couple of days of your feed were about as tense as usual, from ${posts} posts over ${daily.length} days.`
      : `The last couple of days of your feed were ${diff > 0 ? 'more tense' : 'calmer'} than usual, from ${posts} posts over ${daily.length} days.`;

  return {
    painting: {
      history: clamp(daysBetween(daily[0].day, today), 0, 90),
      tilt: tiltOf(disagreement),
      churn: churnOf({ short: jump, medium: jump, long: jump }),
      weeks,
      now: moodFor(levelUnit(short)),
    },
    days: daily.length,
    posts,
    because,
  };
}
