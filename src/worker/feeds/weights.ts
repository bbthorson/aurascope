/**
 * The supply/demand join.
 *
 * Two vocabularies meet here and they are deliberately kept apart:
 *
 *   SUPPLY — the five planets (docs/archive/social.md). What a card *offers*. Produced
 *            by the regex classifier in `build.ts` from the keyword lists
 *            in `keywords.ts`.
 *   DEMAND — the five axes of `cards.scope.aura.need` (docs/archive/aura-schema.md).
 *            What a person is *asking for*.
 *
 * `aura-schema.md` keeps them separate on purpose: "it lets the classifier
 * improve without redefining what people asked for." So this file is the one
 * place the two meet, and it meets them as an explicit table rather than by
 * quietly renaming one into the other. Nothing else in the codebase may map a
 * planet to an axis.
 *
 * Per `atproto.md` §"Public metrics are auditable metrics", this arithmetic is
 * meant to be publishable: "here is the input, here is the arithmetic, check
 * it." It is written to be read by someone who wants to argue with it. Every
 * number below is a judgement call, and each row says what the judgement was.
 */

import type { PlanetKey, PlanetWeights } from './planets';
import { AXES, clamp, type Axes } from './need';

/**
 * What each planet OFFERS, in demand vocabulary. Signed, -100..100, on exactly
 * the axes of `cards.scope.aura.need`.
 *
 * Read a row as: "a post the classifier calls Mars tends to be *this*."
 * Read a column as: "these are the planets that answer an ask on this axis."
 *
 * The values are derived from the keyword lists in `keywords.ts`,
 * which is what the classifier actually matches on — not from the astrological
 * tradition. If the keywords change, these rows should be revisited.
 */
const PLANET_OFFER: Record<PlanetKey, Axes> = {
  // challenge, fitness, hustle, protest, anger, fight, fire, conflict, courage.
  // Loud and activating; willing to be heavy; cheap to read (a dunk is not
  // work); happens in public, at other people.
  mars: { arousal: 80, valence: 30, novelty: 0, demand: -10, company: 30 },

  // art, music, beauty, love, poetry, design, romance, aesthetic, harmony.
  // Soft rather than loud, a little strange by intent, asks some attention
  // back, and is mostly about other people.
  venus: { arousal: -10, valence: 10, novelty: 30, demand: 20, company: 20 },

  // meme, shitpost, weird, chaos, news, gossip, humour, tech.
  // The strangeness axis lives here. Quick, light, cheap, and conversational.
  mercury: { arousal: 40, valence: -40, novelty: 70, demand: -40, company: 30 },

  // feeling, family, cozy, memory, dream, sad, nostalgia, sleep, home.
  // The quiet end of arousal, and the one row willing to be heavy while also
  // being restful. Familiar by definition — nostalgia is the known thing.
  moon: { arousal: -60, valence: 30, novelty: -40, demand: -20, company: -10 },

  // work, career, discipline, finance, law, structure, responsibility.
  // The effort axis lives here. Quiet, heavy, familiar, and done alone.
  // This row is why "hard but calm" is a serveable request at all.
  saturn: { arousal: -10, valence: 30, novelty: -30, demand: 70, company: -30 },
};

export const PLANETS = Object.keys(PLANET_OFFER) as PlanetKey[];

/** The largest |dot product| the table can produce: every axis maxed, aligned. */
const MAX_DOT = 100 * 100 * AXES.length;

/**
 * How well one planet answers one request, -1 (the opposite of what was asked)
 * to 1 (exactly it).
 *
 * A normalised dot product, which is the whole of the arithmetic: multiply the
 * offer by the ask on each axis and add up. Asking for less arousal (negative)
 * of something that offers more (positive) subtracts, which is the behaviour
 * the sign convention exists for.
 */
export function fit(planet: PlanetKey, need: Axes): number {
  const offer = PLANET_OFFER[planet];
  let dot = 0;
  for (const axis of AXES) dot += offer[axis] * (need[axis] ?? 0);
  return clamp(dot / MAX_DOT, -1, 1);
}

/** Weights below this still appear occasionally; nothing is ever excluded outright. */
const FLOOR = 0.05;

/**
 * The join: a request becomes per-planet weights the feed builder can rank with.
 *
 * `fit` is signed and the builder multiplies, so it is mapped onto (0, 1] with
 * **0.5 at neutral**. That midpoint is the load-bearing property: a need of all
 * zeros — someone who has asked for nothing in particular — produces equal
 * weights and therefore the unfiltered ordering. We do not invent a preference
 * for a person who has not expressed one.
 */
export function needToPlanetWeights(need: Axes): PlanetWeights {
  const weights = {} as PlanetWeights;
  for (const planet of PLANETS) {
    weights[planet] = clamp(0.5 + 0.5 * fit(planet, need), FLOOR, 1);
  }
  return weights;
}
