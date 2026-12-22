import type { Checkin } from './checkins';
import { MAX_PAIR_GAP_DAYS, MIN_PAIRS, STRAIN_JUMP_FLOOR, STRAIN_JUMP_SPAN } from './constants';
import { type Day, daysBetween } from './day';
import { clamp } from './math';
import { distance } from './mood';
import type { Strain } from './strain';

/**
 * How unsettled a week was, from the size of the jumps between one entry and
 * the next (docs/model.md, 5). A jump belongs to the week it landed in.
 *
 * Null means unknown: too few pairs. It is never reported as settled.
 */

/** √ mean(jump² / days between), over the pairs that landed in the week. Entries must be oldest first. */
function jumpiness<T extends { day: Day }>(
  entries: readonly T[],
  jump: (a: T, b: T) => number,
  today: Day,
  week: number,
): number | null {
  let sum = 0;
  let pairs = 0;
  for (let i = 1; i < entries.length; i++) {
    const ago = daysBetween(entries[i].day, today);
    if (ago < week * 7 || ago >= (week + 1) * 7) continue;
    const gap = daysBetween(entries[i - 1].day, entries[i].day);
    if (gap > MAX_PAIR_GAP_DAYS) continue;
    sum += jump(entries[i - 1], entries[i]) ** 2 / gap;
    pairs++;
  }
  return pairs < MIN_PAIRS ? null : Math.sqrt(sum / pairs);
}

/** From taps, 0 (the same every day) to 1. `week` 0 is the last seven days. */
export function tapRoughness(checkins: readonly Checkin[], today: Day, week: number): number | null {
  const u = jumpiness(checkins, (a, b) => distance(a.mood, b.mood), today, week);
  return u === null ? null : clamp(u / 2, 0, 1);
}

/** From strain, 0 (an ordinary amount of movement) to 1. */
export function strainRoughness(strain: readonly Strain[], today: Day, week: number): number | null {
  const u = jumpiness(strain, (a, b) => a.value - b.value, today, week);
  return u === null ? null : clamp((u - STRAIN_JUMP_FLOOR) / STRAIN_JUMP_SPAN, 0, 1);
}
