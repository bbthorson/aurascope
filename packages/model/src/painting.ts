import { type Checkin, sorted } from './checkins';
import {
  CONFIDENCE_HALF_LIFE_DAYS,
  DAYS,
  HOME_HALF_LIFE_DAYS,
  METHOD_VERSION,
  STRAIN_AWAY,
  WEEKS,
} from './constants';
import { addDays, type Day, daysBetween } from './day';
import { clamp, halving } from './math';
import { distance, type Point } from './mood';
import { type Reference, type SignalDay, type Strain, strainOf } from './strain';
import { strainRoughness, tapRoughness } from './unsettled';

/** Everything the method knows about a person. The app stores it; nothing here does. */
export type History = {
  checkins: readonly Checkin[];
  /** Set by the person. Without one, moods hold between taps instead of easing. */
  home?: Point;
  signals?: readonly SignalDay[];
  /** From `buildReference`, kept by the app. Without one, signals say nothing. */
  reference?: Reference;
};

export type PaintedDay = {
  day: Day;
  /** Null before the first tap: we do not know, so it is bare canvas. */
  mood: Point | null;
  /** 0 to 1, how sure we are. Drawn as how thick the paint is. */
  confidence: number;
};

export type PaintedWeek = {
  /** 0 to 1, or null when unknown. */
  roughness: number | null;
  /** Which kind of entry the roughness came from. */
  from: 'taps' | 'signals' | null;
};

/** What to draw. Painters read this and nothing else, so every style says the same thing. */
export type Painting = {
  method: string;
  /** Today first, then back in time to the edge. */
  days: PaintedDay[];
  /** The last seven days first. */
  weeks: PaintedWeek[];
  /** 0 to 1: how far now is from home. */
  tilt: number;
  /** True when signals and the last tap point different ways, so a tap would help. Never a notification. */
  ask: boolean;
};

/** The mood after `days` without a tap: easing home, or holding where there is no home. */
export function ease(tap: Point, home: Point | undefined, days: number): Point {
  if (!home) return tap;
  const left = halving(days, HOME_HALF_LIFE_DAYS);
  return { v: home.v + (tap.v - home.v) * left, a: home.a + (tap.a - home.a) * left };
}

/** Strain for every day that can be compared, oldest first. */
export function strains(history: History, today: Day): Strain[] {
  const { signals = [], reference } = history;
  if (!reference) return [];
  return signals
    .filter((d) => daysBetween(d.day, today) >= 0)
    .sort((a, b) => daysBetween(b.day, a.day))
    .map((d) => strainOf(d, reference))
    .filter((s) => s !== null);
}

/**
 * The painting for `today`. A day only ever looks back at the tap before it, so
 * a new tap changes today and leaves the days already painted alone.
 */
export function paint(history: History, today: Day): Painting {
  const { home } = history;
  const taps = sorted(history.checkins).filter((c) => daysBetween(c.day, today) >= 0);
  const strain = strains(history, today);
  const strainByDay = new Map(strain.map((s) => [s.day, s.value]));

  const days: PaintedDay[] = [];
  let i = taps.length - 1;
  for (let ago = 0; ago < DAYS; ago++) {
    const day = addDays(today, -ago);
    while (i >= 0 && daysBetween(taps[i].day, day) < 0) i--;
    if (i < 0) {
      days.push({ day, mood: null, confidence: 0 });
      continue;
    }
    const since = daysBetween(taps[i].day, day);
    let confidence = halving(since, CONFIDENCE_HALF_LIFE_DAYS);
    // Signals well away from usual since the tap: something may have changed.
    if (since > 0 && Math.abs(strainByDay.get(day) ?? 0) > STRAIN_AWAY) confidence /= 2;
    days.push({ day, mood: ease(taps[i].mood, home, since), confidence });
  }

  const weeks: PaintedWeek[] = [];
  for (let week = 0; week < WEEKS; week++) {
    const t = tapRoughness(taps, today, week);
    const s = strainRoughness(strain, today, week);
    if (t === null && s === null) weeks.push({ roughness: null, from: null });
    else if (s === null || (t !== null && t >= s)) weeks.push({ roughness: t, from: 'taps' });
    else weeks.push({ roughness: s, from: 'signals' });
  }

  const now = days[0].mood;
  const last = taps[taps.length - 1];
  const todayStrain = strainByDay.get(today) ?? 0;
  return {
    method: METHOD_VERSION,
    days,
    weeks,
    tilt: now && home ? clamp(distance(now, home) / 2, 0, 1) : 0,
    ask:
      !!last &&
      last.day !== today &&
      ((todayStrain > STRAIN_AWAY && last.mood.v > 0) || (todayStrain < -STRAIN_AWAY && last.mood.v < 0)),
  };
}
