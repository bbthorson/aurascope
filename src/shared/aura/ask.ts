/**
 * The vocabulary of an ask.
 *
 * One table, three consumers: the sentence `observeNeed` prints under a
 * reading, the poles on the tuning dials, and the ask card someone shares.
 * They have to agree — if the dial says "restful" and the card says "gentler",
 * the person has been shown two different requests and has no way to know which
 * one was published.
 *
 * Everything here describes **the request**, never the person
 * (docs/onboarding.md principle 5). There is no word in this file for what
 * anyone is, feels, or is like, and adding one would be the whole product
 * quietly becoming a personality test.
 */

import { AXES, type Axes, type Axis } from './need';

/** What an ask on each axis is called, in words that fit in a sentence. */
export const ASK_WORDS: Record<Axis, [less: string, more: string]> = {
  arousal: ['calmer', 'louder'],
  valence: ['lighter', 'heavier'],
  novelty: ['more familiar', 'stranger'],
  demand: ['more restful', 'more demanding'],
  company: ['more solitary', 'more communal'],
};

/** Below this a request is not worth naming in a sentence. */
export const MENTIONABLE = 5;

/**
 * The two axes onboarding tunes on the first pass.
 *
 * Two, not five: docs/onboarding.md says these are "the pair people can feel
 * the difference of immediately", and keeping them apart is what lets someone
 * ask for hard-but-calm — which nothing else currently serves. The other three
 * axes stay observed until there is a reason to ask about them.
 */
export const TUNED_AXES = ['arousal', 'demand'] as const satisfies readonly Axis[];

export type Pole = {
  axis: Axis;
  /** The name of the dial, not of the person. */
  title: string;
  less: string;
  more: string;
  /** One line saying what the two ends actually get you. */
  hint: string;
};

export const POLES: Record<Axis, Pole> = {
  arousal: {
    axis: 'arousal',
    title: 'Calming ⟷ charging',
    less: 'Calming',
    more: 'Charging',
    hint: 'How loud the table runs. Left is quiet; right is a room with the volume up.',
  },
  demand: {
    axis: 'demand',
    title: 'Restful ⟷ effortful',
    less: 'Restful',
    more: 'Effortful',
    hint: 'How much a card asks back. Left costs nothing to read; right is work.',
  },
  valence: {
    axis: 'valence',
    title: 'Lighter ⟷ heavier',
    less: 'Lighter',
    more: 'Heavier',
    hint: 'How much weight a card is willing to carry.',
  },
  novelty: {
    axis: 'novelty',
    title: 'Familiar ⟷ strange',
    less: 'Familiar',
    more: 'Strange',
    hint: 'How far from the known thing.',
  },
  company: {
    axis: 'company',
    title: 'Solitary ⟷ communal',
    less: 'Solitary',
    more: 'Communal',
    hint: 'Whether the cards are about being among people.',
  },
};

/** The axes worth naming, largest ask first. */
export function asks(axes: Axes, limit = 2): string[] {
  return AXES.filter((a) => Math.abs(axes[a]) >= MENTIONABLE)
    .sort((a, b) => Math.abs(axes[b]) - Math.abs(axes[a]))
    .slice(0, limit)
    .map((a) => ASK_WORDS[a][axes[a] > 0 ? 1 : 0]);
}

/**
 * The ask card, in one sentence: *"I'm asking for quieter, harder, stranger
 * things this week."*
 *
 * This is the shareable artifact, and it is deliberately the *ask* rather than
 * a verdict about the sharer — docs/onboarding.md principle 5 gives up the most
 * viral mechanic in the category on purpose, and this sentence is what replaces
 * it. It is answerable: someone reading it can send something that fits.
 *
 * A request of nothing in particular says so. We do not invent a preference for
 * someone who has not expressed one — the same property `needToPlanetWeights`
 * protects at the other end of the join.
 */
export function askSentence(axes: Axes, limit = 3): string {
  const wanted = asks(axes, limit);
  if (wanted.length === 0) return 'I’m not asking for anything in particular this week.';
  return `I’m asking for ${wanted.join(', ')} things this week.`;
}

/**
 * The same request in the second person, for the reading itself. Shown to the
 * person about their own reading, where "I'm asking" would put words in their
 * mouth before they have touched anything.
 */
export function askSummary(axes: Axes, limit = 3): string {
  const wanted = asks(axes, limit);
  if (wanted.length === 0) return 'Nothing in particular.';
  return `${wanted.join(', ')} things.`;
}
