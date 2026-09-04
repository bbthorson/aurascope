import { parseActor, actorParam, type Actor } from '../../shared/actor';
import type { NeedRecord } from '../../shared/aura/need';
import type { ReadingBasis } from '../../shared/aura/observe';

/**
 * The first step of onboarding, over the wire.
 *
 * `GET /api/reading` is same-origin and rate limited, and it stores nothing —
 * see the header comment on src/worker/routes/api.ts for why it is not an XRPC
 * method. This module's whole job is to turn its responses into something the
 * interface can print a sentence about: every failure below has a printable
 * line, because "Request failed (429)" is not a thing to say to someone who has
 * just typed their handle.
 */

export type ReadingResponse = {
  actor: { did: string; handle?: string };
  need: NeedRecord & { $type: string };
  note: string;
  /** Absent when the reading is a `need` the person published themselves. */
  basis?: ReadingBasis;
};

export type ReadingFailure =
  | 'invalid' // not a handle or a DID
  | 'notfound' // resolved nothing
  | 'ratelimited'
  | 'upstream' // the appview would not answer
  | 'network'
  | 'unknown';

export class ReadingError extends Error {
  constructor(
    message: string,
    readonly kind: ReadingFailure,
    readonly retryAfter?: number,
  ) {
    super(message);
    this.name = 'ReadingError';
  }
}

const LINES: Record<ReadingFailure, string> = {
  invalid: 'That is not a handle or a DID. It looks like you.bsky.social.',
  notfound: 'Nothing resolved under that handle.',
  ratelimited: 'The press is busy. Try again in a moment.',
  upstream: 'The public appview would not answer, so there is nothing to read yet.',
  network: 'Could not reach the press.',
  unknown: 'The reading did not come out.',
};

/** Validated before it is sent, with the same regexes the worker validates with. */
export function normaliseActor(raw: string): Actor | null {
  return parseActor(raw);
}

export async function fetchReading(
  raw: string,
  options: { signal?: AbortSignal; fetchImpl?: typeof fetch } = {},
): Promise<ReadingResponse> {
  const actor = parseActor(raw);
  if (!actor) throw new ReadingError(LINES.invalid, 'invalid');

  const doFetch = options.fetchImpl ?? fetch;
  const url = `/api/reading?actor=${encodeURIComponent(actorParam(actor))}`;

  let res: Response;
  try {
    res = await doFetch(url, { headers: { accept: 'application/json' }, signal: options.signal });
  } catch (err) {
    if (options.signal?.aborted) throw err;
    throw new ReadingError(LINES.network, 'network');
  }

  if (!res.ok) {
    const kind = failureFor(res.status);
    const retryAfter = Number(res.headers?.get?.('retry-after')) || undefined;
    // The worker's own message is better than ours when it has one — it knows
    // which of the two halves of the resolution failed.
    let detail = '';
    try {
      const body = (await res.json()) as { message?: string; error?: string };
      detail = body.message || body.error || '';
    } catch {
      /* non-JSON error body */
    }
    throw new ReadingError(detail || LINES[kind], kind, retryAfter);
  }

  return (await res.json()) as ReadingResponse;
}

function failureFor(status: number): ReadingFailure {
  if (status === 400) return 'invalid';
  if (status === 404) return 'notfound';
  if (status === 429) return 'ratelimited';
  if (status === 502 || status === 503) return 'upstream';
  return 'unknown';
}
