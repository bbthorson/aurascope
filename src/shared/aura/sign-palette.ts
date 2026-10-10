/** A point on the mood wheel; the same shape the brand's orb painter takes. */
export type Mood = { angle: number; strength: number };

/**
 * Where each sign sits on the mood palette, so a birth chart can paint a
 * first aura before there is any history to paint from.
 *
 * Grouped by element and read onto the circumplex: fire runs warm and
 * energetic, water cool and deep, earth green and grey-violet, air bright.
 * Within an element the signs are spread apart so a chart of three signs in
 * one element still paints three colours. It is a starting palette, not a
 * claim: real days paint over it (docs/app.md, "The orb").
 */
export const SIGN_MOOD: Record<string, Mood> = {
  // fire
  Aries: { angle: 120, strength: 0.8 },
  Leo: { angle: 80, strength: 0.8 },
  Sagittarius: { angle: 58, strength: 0.75 },
  // earth
  Taurus: { angle: 0, strength: 0.7 },
  Virgo: { angle: 348, strength: 0.65 },
  Capricorn: { angle: 255, strength: 0.7 },
  // air
  Gemini: { angle: 45, strength: 0.7 },
  Libra: { angle: 20, strength: 0.65 },
  Aquarius: { angle: 295, strength: 0.75 },
  // water
  Cancer: { angle: 315, strength: 0.75 },
  Scorpio: { angle: 175, strength: 0.85 },
  Pisces: { angle: 228, strength: 0.75 },
};

/**
 * The weeks a chart paints, newest first, for `paintOrb`: rising innermost,
 * then the moon, then the sun at the edge. Without moon and rising, the sun
 * paints the whole field.
 */
export function chartWeeks(sun: string, moon?: string, rising?: string): Mood[] {
  const s = SIGN_MOOD[sun];
  if (!moon || !rising) return Array.from({ length: 9 }, () => s);
  return [SIGN_MOOD[rising], SIGN_MOOD[rising], SIGN_MOOD[rising], SIGN_MOOD[moon], SIGN_MOOD[moon], SIGN_MOOD[moon], s, s, s];
}
