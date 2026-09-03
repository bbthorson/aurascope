import type { AppBskyFeedDefs } from '@atproto/api';
import { mapFeed, mapThread } from '../../shared/bluesky/map';
import type { Card, Thread } from '../../shared/bluesky/types';

/**
 * The read path.
 *
 * Unauthenticated against the public appview, deliberately. Everything the
 * table needs to render is public data, and docs/atproto.md argued that the
 * client should work before anyone signs up — a wall in front of real content
 * is the opposite of the product. OAuth becomes an upgrade (your timeline,
 * keeping, inscribing), never a gate on looking.
 *
 * Plain fetch rather than @atproto/api at runtime, for the same reason the
 * worker does it: the SDK is ~2MB and these are two GETs. The SDK's *types*
 * are still the source of truth for the shapes, which is what matters.
 */

export const PUBLIC_APPVIEW = 'https://public.api.bsky.app';

export class BlueskyError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'BlueskyError';
  }
}

async function xrpc<T>(
  method: string,
  params: Record<string, string | number>,
  signal?: AbortSignal,
): Promise<T> {
  const url = new URL(`/xrpc/${method}`, PUBLIC_APPVIEW);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

  let res: Response;
  try {
    res = await fetch(url, { signal, headers: { accept: 'application/json' } });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new BlueskyError('Could not reach the network.', undefined, err);
  }

  if (!res.ok) {
    // The appview returns a typed error body; surface its message when present
    // so a wrong feed URI says so rather than reading as a generic outage.
    let detail = '';
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      detail = body.message || body.error || '';
    } catch {
      /* non-JSON error body */
    }
    throw new BlueskyError(detail || `Request failed (${res.status}).`, res.status);
  }

  return (await res.json()) as T;
}

export type FeedPage = {
  cards: Card[];
  cursor?: string;
};

export async function getFeed(
  feedUri: string,
  options: { limit?: number; cursor?: string; signal?: AbortSignal } = {},
): Promise<FeedPage> {
  const { limit = 20, cursor, signal } = options;

  const data = await xrpc<{ feed: AppBskyFeedDefs.FeedViewPost[]; cursor?: string }>(
    'app.bsky.feed.getFeed',
    { feed: feedUri, limit, ...(cursor ? { cursor } : {}) },
    signal,
  );

  return { cards: mapFeed(data.feed ?? []), cursor: data.cursor };
}

export async function getThread(
  uri: string,
  options: { signal?: AbortSignal } = {},
): Promise<Thread | null> {
  const data = await xrpc<{ thread: unknown }>(
    'app.bsky.feed.getPostThread',
    // depth is the appview's own clamp; the mapper clamps again for layout.
    { uri, depth: 3, parentHeight: 0 },
    options.signal,
  );

  return mapThread(data.thread);
}
