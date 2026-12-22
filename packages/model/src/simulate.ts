import type { Checkin } from './checkins';
import { addDays, type Day } from './day';
import { MOODS, type MoodName, moodPoint, type Point } from './mood';
import type { History } from './painting';
import { buildReference, type SignalDay } from './strain';

/**
 * Made-up lives, for testing the method before real people use it. They are
 * the seven in docs/model.md, "Validation plan". Seeded, so a life is always
 * the same life.
 */
export const LIVES = [
  'newcomer',
  'steady',
  'oneBadDay',
  'unsettledMonth',
  'lowSixMonths',
  'twoWeekGap',
  'strainedButCalm',
] as const;
export type Life = (typeof LIVES)[number];

export type Options = {
  seed?: number;
  /** Tap once every this many days. Default 1. */
  tapEvery?: number;
};

/** A small seeded generator (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Days ago the bad day fell: the middle of a week, so its jumps land in one week. */
export const BAD_DAY = 17;
/** The unsettled month, in days ago. */
export const UNSETTLED = { from: 28, to: 55 };
/** The gap with no taps, in days ago. */
export const GAP = { from: 21, to: 34 };
const LENGTH = 270;
const LOW_DAYS = 182;

export function simulate(life: Life, today: Day, { seed = 1, tapEvery = 1 }: Options = {}): History {
  const r = rng(seed);
  // Separate streams, so adding signals to a life never changes its taps.
  const rs = rng(seed + 1000);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rs())) * Math.cos(2 * Math.PI * rs());
  /** Mostly one mood, sometimes the one beside it: nobody taps the same thing forever. */
  const around = (name: MoodName): Point => {
    const i = MOODS.findIndex((m) => m.name === name);
    const x = r();
    const step = x < 0.07 ? -1 : x > 0.93 ? 1 : 0;
    return moodPoint(MOODS[(i + step + MOODS.length) % MOODS.length].name);
  };

  if (life === 'newcomer') return { checkins: [{ day: today, mood: moodPoint('Joyful') }] };

  const usual: MoodName = life === 'strainedButCalm' ? 'Calm' : 'Content';
  const checkins: Checkin[] = [];
  const signals: SignalDay[] = [];
  for (let ago = LENGTH - 1; ago >= 0; ago--) {
    const day = addDays(today, -ago);
    let mood = around(usual);
    if (life === 'oneBadDay' && ago === BAD_DAY) mood = moodPoint('Upset');
    if (life === 'unsettledMonth' && ago >= UNSETTLED.from && ago <= UNSETTLED.to) {
      mood = moodPoint(MOODS[Math.floor(r() * MOODS.length)].name);
    }
    if (life === 'lowSixMonths' && ago < LOW_DAYS) mood = around('Low');
    const inGap = life === 'twoWeekGap' && ago >= GAP.from && ago <= GAP.to;
    if (!inGap && ago % tapEvery === 0) checkins.push({ day, mood });

    // Nights swing between bad and good in the last month of a strained life.
    const swing = life === 'strainedButCalm' && ago < 28 ? (ago % 2 ? 1 : -1) : 0;
    signals.push({
      day,
      hrv: 55 + gauss() * 5 - swing * 9,
      restingHr: 58 + gauss() * 1.5 + swing * 3,
      sleepHours: 7.3 + gauss() * 0.45 - swing * 1.6,
      calendarHours: 3 + gauss() + swing * 2,
    });
  }
  return { checkins, home: moodPoint(usual, 0.6), signals, reference: buildReference(signals) };
}
