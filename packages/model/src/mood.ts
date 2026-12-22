import { TAP_STRENGTH } from './constants';

/**
 * A mood as a point: `v` is unpleasant to pleasant, `a` is quiet to energetic,
 * both −1 to 1. All arithmetic is on points, because averaging angles goes
 * wrong when moods sit on opposite sides of the wheel.
 */
export type Point = { v: number; a: number };

export const NEUTRAL: Point = { v: 0, a: 0 };

/** The eight moods someone can tap, by angle on the wheel. */
export const MOODS = [
  { name: 'Content', angle: 0 },
  { name: 'Joyful', angle: 45 },
  { name: 'Energised', angle: 90 },
  { name: 'Tense', angle: 135 },
  { name: 'Upset', angle: 180 },
  { name: 'Low', angle: 225 },
  { name: 'Tired', angle: 270 },
  { name: 'Calm', angle: 315 },
] as const;

export type MoodName = (typeof MOODS)[number]['name'];

export function pointAt(angle: number, strength = TAP_STRENGTH): Point {
  const r = (angle * Math.PI) / 180;
  return { v: strength * Math.cos(r), a: strength * Math.sin(r) };
}

export function moodPoint(name: MoodName, strength = TAP_STRENGTH): Point {
  return pointAt(MOODS.find((m) => m.name === name)!.angle, strength);
}

/** Degrees, 0 to 360. Meaningless at the neutral point, where it is 0. */
export function angleOf(p: Point): number {
  return ((Math.atan2(p.a, p.v) * 180) / Math.PI + 360) % 360;
}

/** How far a mood is from neutral, 0 to 1. */
export const strengthOf = (p: Point) => Math.min(1, Math.hypot(p.v, p.a));

export const distance = (p: Point, q: Point) => Math.hypot(p.v - q.v, p.a - q.a);

/** The named mood nearest a point's angle, for saying it in words. */
export function nearestMood(p: Point): MoodName {
  return MOODS[Math.round(angleOf(p) / 45) % MOODS.length].name;
}
