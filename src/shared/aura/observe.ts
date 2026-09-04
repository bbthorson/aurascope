/**
 * Reading a need out of an account's public posts.
 *
 * This is the heuristic behind `GET /api/reading`. It runs on unauthenticated
 * traffic, so per `docs/onboarding.md` open #1 it is **heuristics only** — the
 * regex classifier already in `feed-builder.ts` and the documented table in
 * `supply-demand.ts`, and nothing else. No model call is reachable from here.
 *
 * What it does, in full:
 *
 *   1. Classify each post into a planet with the existing regex classifier.
 *   2. Split the classified posts in half at their median timestamp: the newer
 *      half is what this account has been putting out lately, the older half is
 *      its own baseline. The split is by median rather than by a fixed window so
 *      it adapts to how often someone posts — for a heavy poster "lately" is a
 *      few days, for a light one it is months.
 *   3. Turn each half into a position in axis space through the same table.
 *   4. need = -(recent - baseline) x gain, the formula in `aura-schema.md`:
 *      sustained deviation from your OWN baseline produces a request to come
 *      back toward it. The baseline is the person, never a population norm.
 *
 * Two things it deliberately does not do:
 *
 * **It never builds an `AuraState`.** The affect estimate is client-local and
 * has no lexicon on purpose; nothing on this path may resemble one, in memory or
 * on the wire. What is computed here is a profile of an account's *content* —
 * the only thing a public repo actually contains — not a claim about a person.
 *
 * **It never flatters.** Resolution from public posts alone is capped low
 * (`PUBLIC_ONLY_CEILING`) and scales with how much we actually read. A faint
 * reading is the honest one, and `auraInk()` renders it faint on purpose.
 */

import type { PlanetKey } from '../types';
import { AXES, clamp, zeroAxes, toRecord, type Axes, type NeedRecord } from './need';
import { axisProfile, dominantPlanet, fit, PLANET_LABEL } from './supply-demand';

export type ObservedPost = {
  text: string;
  /** ISO timestamp from the post record. */
  createdAt: string;
};

/**
 * The counts the reading was drawn from. Public arithmetic, per `atproto.md`:
 * anyone can refetch the same posts and check. Counts only — no axis estimates,
 * nothing per-post, nothing that reconstructs an affect estimate.
 */
export type ReadingBasis = {
  posts: number;
  classified: number;
  recent: number;
  baseline: number;
  spanDays: number;
};

export type Reading = {
  /** Exactly the shape of a `cards.scope.aura.need` record. */
  need: NeedRecord;
  /**
   * One sentence saying why the aura sits where it does — `phenotyping.md`
   * rail 9. Not part of the lexicon and never written to anyone's repo; see the
   * note on `figure` below.
   */
  note: string;
  basis: ReadingBasis;
};

/** Public posts alone can never be well-founded. `social.md`: "low resolution." */
export const PUBLIC_ONLY_CEILING = 35;

/** Classified posts per half before we believe the gap between the halves. */
const CONFIDENT_SAMPLE = 8;

/** Days of history before a gap is a season rather than an afternoon. */
const CONFIDENT_SPAN_DAYS = 14;

/** How hard a deviation pushes. A constant, per `aura-schema.md` open #1. */
const BASE_GAIN = 1.6;

/** Below this a request is not worth naming in the sentence. */
const MENTIONABLE = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

/** What an ask on each axis is called, in words that fit in a sentence. */
const ASK_WORDS: Record<keyof Axes, [less: string, more: string]> = {
  arousal: ['calmer', 'louder'],
  valence: ['lighter', 'heavier'],
  novelty: ['more familiar', 'stranger'],
  demand: ['more restful', 'more demanding'],
  company: ['more solitary', 'more communal'],
};

type Classify = (text: string | undefined) => { planet: PlanetKey; score: number } | null;

type Mix = Partial<Record<PlanetKey, number>>;

function tally(planets: PlanetKey[]): Mix {
  const mix: Mix = {};
  for (const planet of planets) mix[planet] = (mix[planet] ?? 0) + 1;
  return mix;
}

/**
 * How much this reading is worth, 0..1. One quantity, used twice: it damps the
 * size of the request AND sets the resolution, which is the same statement made
 * two ways — we know little, so we ask faintly and we print faintly.
 */
function evidenceOf(sample: number, spanDays: number): number {
  return (
    clamp(sample / CONFIDENT_SAMPLE, 0, 1) * clamp(spanDays / CONFIDENT_SPAN_DAYS, 0, 1)
  );
}

/**
 * The figure, in the app's own vocabulary — "Waning Mars".
 *
 * The planet is what this account has actually been putting out; the phase is
 * whether the request asks for less of it or more. Someone posting Mars all
 * week and now asking for quiet is a waning Mars, which is both the costume and
 * a true sentence about the arithmetic.
 *
 * Kept short deliberately: the lexicon caps `figure` at 64 characters and says
 * it "carries no semantics and must not be parsed". The explanation lives in
 * `note`, which is ours and is not published.
 */
function figureFor(recentTop: PlanetKey | null, axes: Axes): string {
  if (!recentTop || AXES.every((a) => axes[a] === 0)) return 'Unprinted';
  const alignment = fit(recentTop, axes);
  const phase = alignment < -0.02 ? 'Waning' : alignment > 0.02 ? 'Waxing' : 'Still';
  return `${phase} ${PLANET_LABEL[recentTop]}`;
}

/** The one or two axes worth naming, largest ask first. */
function asks(axes: Axes): string[] {
  return AXES.filter((a) => Math.abs(axes[a]) >= MENTIONABLE)
    .sort((a, b) => Math.abs(axes[b]) - Math.abs(axes[a]))
    .slice(0, 2)
    .map((a) => ASK_WORDS[a][axes[a] > 0 ? 1 : 0]);
}

function noteFor(
  axes: Axes,
  recentTop: PlanetKey | null,
  baselineTop: PlanetKey | null,
  basis: ReadingBasis,
): string {
  if (basis.classified === 0) {
    return basis.posts === 0
      ? 'No public posts to read yet, so there is nothing to print.'
      : 'Nothing in these posts matched a planet, so there is nothing to print yet.';
  }
  if (basis.baseline === 0) {
    return `All ${basis.classified} readable posts are recent, so there is no baseline to compare them against yet.`;
  }

  const wanted = asks(axes);
  if (wanted.length === 0) {
    return 'Recent posts look like your usual, so this asks for nothing in particular.';
  }

  const ask = wanted.join(' and ');
  if (recentTop && baselineTop && recentTop !== baselineTop) {
    return `Recent posts run ${PLANET_LABEL[recentTop]} against a ${PLANET_LABEL[baselineTop]} baseline, so this asks for ${ask}.`;
  }
  if (recentTop) {
    return `Recent posts lean further into ${PLANET_LABEL[recentTop]} than the ${basis.spanDays} days behind them, so this asks for ${ask}.`;
  }
  return `Recent posts differ from the ${basis.spanDays} days behind them, so this asks for ${ask}.`;
}

/**
 * A reading from public posts alone. Pure: the fetching lives in the worker.
 *
 * `classify` is injected so this module never reaches for the classifier's
 * source feeds, and so a test can hold the classifier still. In production it
 * is always `classifyText` from `feed-builder.ts` — the same regex pass the
 * feed uses, which is the point: one classifier, no model.
 */
export function observeNeed(
  posts: ObservedPost[],
  classify: Classify,
  now = new Date(),
): Reading {
  const dated = posts
    .map((p) => ({ planet: classify(p.text)?.planet ?? null, at: Date.parse(p.createdAt) }))
    .filter((p): p is { planet: PlanetKey; at: number } => p.planet !== null && !Number.isNaN(p.at))
    .sort((a, b) => a.at - b.at);

  const spanDays =
    dated.length < 2 ? 0 : Math.round((dated[dated.length - 1].at - dated[0].at) / DAY_MS);

  // Median split: the older half is this account's own baseline.
  const half = Math.floor(dated.length / 2);
  const baselineHalf = dated.slice(0, half);
  const recentHalf = dated.slice(half);

  const basis: ReadingBasis = {
    posts: posts.length,
    classified: dated.length,
    recent: recentHalf.length,
    baseline: baselineHalf.length,
    spanDays,
  };

  const baselineMix = tally(baselineHalf.map((p) => p.planet));
  const recentMix = tally(recentHalf.map((p) => p.planet));

  const evidence = evidenceOf(Math.min(recentHalf.length, baselineHalf.length), spanDays);
  const resolution = Math.round(PUBLIC_ONLY_CEILING * evidence);

  const recentProfile = axisProfile(recentMix);
  const baselineProfile = axisProfile(baselineMix);

  const axes = zeroAxes();
  if (evidence > 0) {
    const gain = BASE_GAIN * evidence;
    for (const axis of AXES) {
      const deviation = recentProfile[axis] - baselineProfile[axis];
      const asked = Math.round(clamp(-deviation * gain, -100, 100));
      // Math.round(-0.2) is -0, which is a lexicon integer that renders as "-0".
      axes[axis] = asked === 0 ? 0 : asked;
    }
  }

  const recentTop = dominantPlanet(recentMix);
  const record: NeedRecord = {
    ...toRecord(axes, resolution, 'observed', now),
    figure: figureFor(recentTop, axes),
  };

  return {
    need: record,
    note: noteFor(axes, recentTop, dominantPlanet(baselineMix), basis),
    basis,
  };
}
