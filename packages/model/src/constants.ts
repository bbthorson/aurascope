/**
 * Every number the method chooses, in one place. Changing any of them, or a
 * formula, needs a new METHOD_VERSION and an entry in docs/model.md.
 */

export const METHOD_VERSION = '0.3';

/** A tap says which mood, not how strong, so every tap gets this strength. Our choice. */
export const TAP_STRENGTH = 0.85;

/** Days for confidence to halve after a tap. Untested. */
export const CONFIDENCE_HALF_LIFE_DAYS = 7;

/** Weeks the painting covers, and so the days it covers. */
export const WEEKS = 13;
export const DAYS = WEEKS * 7;

/** Taps further apart than this are not a jump, just two taps. Our choice. */
export const MAX_PAIR_GAP_DAYS = 3;
/** Pairs a week needs before its roughness is known. Our choice. */
export const MIN_PAIRS = 3;

/** What it takes to suggest a home base: enough taps, over enough time. Our choice. */
export const HOME_MIN_TAPS = 14;
export const HOME_MIN_SPAN_DAYS = 21;
/** How recent, and how far away, taps must be to ask whether home has moved. Our choice. */
export const HOME_REVIEW_DAYS = 28;
export const HOME_REVIEW_DISTANCE = 0.5;
/** Closer to neutral than this, a middle is not a mood, just answers cancelling out. Our choice. */
export const HOME_MIN_STRENGTH = 0.35;

/** Days with data in a signal's reference period. Our choice. */
export const REFERENCE_DAYS = 28;
/** One odd day may not count for more than this many robust deviations. */
export const Z_LIMIT = 4;
/** Strain past this, either way, is well away from usual. Our choice. */
export const STRAIN_AWAY = 2;
/**
 * Day-to-day movement in strain that is ordinary, and the range above it that
 * reads as rough. Untested on people: set from the simulator, where 99 in 100
 * steady weeks stay under 1.5.
 */
export const STRAIN_JUMP_FLOOR = 1.5;
export const STRAIN_JUMP_SPAN = 1.5;
