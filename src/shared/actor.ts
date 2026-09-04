/**
 * What someone typed, turned into an actor — or refused.
 *
 * Shared rather than worker-local because the handle field is the *only* input
 * onboarding has (docs/onboarding.md principle 2), and a client that accepts
 * something the worker will reject spends a network round trip to say so. Both
 * sides validate with the same two regexes, and neither guesses.
 */

/** An atproto handle: dotted, at least two labels, no scheme, no path. */
export const HANDLE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i;

/** did:plc and did:web only — the two we can resolve (see `resolvePds`). */
export const DID = /^did:(plc|web):[a-zA-Z0-9._:%-]{1,240}$/;

export type Actor = { did?: string; handle?: string };

/** Normalise what someone typed. Returns null rather than guessing. */
export function parseActor(raw: string): Actor | null {
  const value = raw.trim().replace(/^@/, '').replace(/\.$/, '');
  if (value.length === 0 || value.length > 253) return null;
  if (value.startsWith('did:')) return DID.test(value) ? { did: value } : null;
  return HANDLE.test(value) ? { handle: value.toLowerCase() } : null;
}

/** The actor as it should go on the wire — what the person typed, normalised. */
export function actorParam(actor: Actor): string {
  return actor.did ?? actor.handle ?? '';
}
