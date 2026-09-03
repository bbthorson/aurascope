/**
 * Saturation — the plate running dry.
 *
 * Replaces the hard five-card cap. A cap is a wall: it stops you, annoys you,
 * and tells you nothing. Saturation is the same information rendered as
 * consequence, which is the posture we settled on elsewhere for unfollow
 * suggestions (docs/social.md): show the arithmetic, never issue the verdict.
 *
 * The reading never blocks. It just stops printing well.
 *
 * Two things are true when someone reads a long shallow run, and both are real
 * rather than moralising:
 *
 *   1. Short-term arousal climbs above their baseline, so tomorrow's need tilts
 *      toward calm whether or not they wanted that.
 *   2. Per-card dwell falls, so the signal we are collecting degrades. Shallow
 *      reads are noisy data, and the aura genuinely gets worse.
 *
 * (2) is why the visual language is ink: the press is running out of it. Later
 * impressions in the run come out fainter because there is less to give.
 *
 * Note what this does NOT punish: volume by itself. Read twelve cards slowly and
 * attentively and the plate stays wet. Excess is only costly in proportion to how
 * shallowly it is consumed — which is the entire thesis, expressed as arithmetic.
 */

import { clamp } from './need';

export type SessionRead = {
  /** epoch ms when the card was set down */
  at: number;
  /** how long it was face up */
  dwellMs: number;
};

/** Cards you can read before the plate starts to dry, at an attentive pace. */
export const COMFORTABLE_RUN = 5;

/** The dwell at which a read counts as genuinely attentive ("Dwelling"). */
export const DEEP_DWELL_MS = 20_000;

/** Below this, a read is a glance and barely informs anything. */
const GLANCE_MS = 3_000;

/**
 * 0 = fresh plate, 1 = dry.
 *
 * Smooth and exponential, so there is no cliff to discover and no number to
 * game — you feel it arriving rather than hitting it.
 */
export function saturation(reads: SessionRead[]): number {
  if (reads.length <= COMFORTABLE_RUN) return 0;

  const excess = reads.length - COMFORTABLE_RUN;
  const meanDwell = reads.reduce((sum, r) => sum + r.dwellMs, 0) / reads.length;

  // Shallow reading multiplies the cost of excess; deep reading forgives it.
  const shallowness = clamp(DEEP_DWELL_MS / Math.max(meanDwell, GLANCE_MS), 0.4, 3);

  return clamp(1 - Math.exp(-(excess * shallowness) / 8), 0, 1);
}

/**
 * How much this session has pushed short-term arousal above baseline. Feeds the
 * `short` tier of AuraState; stays on the device like everything else there.
 */
export function arousalDrift(reads: SessionRead[]): number {
  if (reads.length === 0) return 0;
  const sat = saturation(reads);
  // A saturated session is an activating session, whatever the cards said.
  return Math.round(sat * 40);
}

/**
 * Ink for the cards, 0.5–1, driven by saturation ALONE.
 *
 * Resolution deliberately does not feed this. Resolution is how well we know
 * *you*; the cards are someone else's writing, and printing a stranger's post
 * faintly because we have not got your measure yet punishes a new reader for
 * being new and reads as a rendering bug. Only your own conduct in this session
 * drains this plate.
 *
 * The 0.5 floor is a hard usability line, not a taste call. Below it the mono
 * metadata — handles, tallies, the settling time — stops being readable, and a
 * signal that destroys legibility has become an obstacle instead.
 */
export function plateInk(sat: number): number {
  return clamp(1 - 0.5 * sat, 0.5, 1);
}

/**
 * Ink for the aura's own figure, 0.25–1. This one IS resolution: a poorly
 * founded aura should print as a faint, ghosted impression, because that is an
 * honest picture of how much we actually know. It carries a number beside it,
 * so it can go fainter than the cards without stranding anyone.
 */
export function auraInk(resolution: number): number {
  return clamp(resolution / 100, 0.25, 1);
}

export type PlateState = 'fresh' | 'inked' | 'drying' | 'dry';

export function plateState(sat: number): PlateState {
  if (sat < 0.12) return 'fresh';
  if (sat < 0.4) return 'inked';
  if (sat < 0.72) return 'drying';
  return 'dry';
}

/**
 * One sentence, printable on a card.
 *
 * This is the explicability constraint from docs/phenotyping.md made concrete:
 * if we cannot say why the aura moved in a sentence, we should not have computed
 * it. Every one of these is diagnosis, never instruction — no line here tells
 * anyone to stop.
 */
export function plateNote(sat: number, reads: SessionRead[]): string {
  const state = plateState(sat);
  if (state === 'fresh') return 'The plate is freshly inked.';

  const meanMs = reads.reduce((s, r) => s + r.dwellMs, 0) / Math.max(reads.length, 1);
  const meanSec = meanMs < 1000 ? '<1' : String(Math.round(meanMs / 1000));

  if (state === 'inked') {
    return `${reads.length} cards read, ${meanSec}s each. The impression is still clean.`;
  }
  if (state === 'drying') {
    return `${meanSec}s a card now. The ink is thinning, and so is what we learn from you.`;
  }
  return `The plate is dry. Today's readings are no longer telling us much.`;
}
