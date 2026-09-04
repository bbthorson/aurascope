
import { ALL_PLANETS_REGEX, KEYWORD_TO_PLANET } from './constants';
import type { VibeVector, PlanetKey } from './types';

/**
 * Deliberately not using @atproto/api here. This module runs in the worker and
 * needs exactly one unauthenticated GET; importing the full SDK for it added
 * ~2MB to the worker bundle. Plain fetch against the public appview instead.
 */
const PUBLIC_APPVIEW = 'https://public.api.bsky.app';

type FeedResponse = {
  cursor?: string;
  feed: { post: { uri: string; record?: { text?: string } } }[];
};

async function getFeed(params: {
  feed: string;
  limit: number;
  cursor?: string;
}): Promise<FeedResponse> {
  const url = new URL('/xrpc/app.bsky.feed.getFeed', PUBLIC_APPVIEW);
  url.searchParams.set('feed', params.feed);
  url.searchParams.set('limit', String(params.limit));
  if (params.cursor) url.searchParams.set('cursor', params.cursor);

  const res = await fetch(url);
  if (!res.ok) throw new Error(`getFeed ${res.status}`);
  return (await res.json()) as FeedResponse;
}

// Popular public feeds to source content from
const SOURCE_FEEDS = [
  'at://did:plc:z72i7hdynqa6cdbj6stjo5r5/app.bsky.feed.generator/whats-hot',
  'at://did:plc:z72i7hdynqa6cdbj6stjo5r5/app.bsky.feed.generator/with-friends',
];

type ClassifiedPost = {
  uri: string;
  planet: PlanetKey;
  score: number;
};

/**
 * Classify a post's text into a planet using keyword heuristics.
 * Returns the dominant planet and a confidence score, or null if unclassifiable.
 *
 * Exported because the reading path (`src/shared/aura/observe.ts`) must use this
 * exact classifier rather than growing a second one. One regex pass, no model:
 * the reading runs on unauthenticated traffic (docs/onboarding.md open #1).
 */
export function classifyText(text: string | undefined): { planet: PlanetKey; score: number } | null {
  if (!text || text.length < 15) return null;

  const scores: Record<string, number> = {};
  const matches = text.match(ALL_PLANETS_REGEX);
  if (!matches || matches.length === 0) return null;

  for (const match of matches) {
    const planet = KEYWORD_TO_PLANET.get(match.toLowerCase());
    if (planet) {
      scores[planet] = (scores[planet] || 0) + 1;
    }
  }

  let topPlanet: PlanetKey | null = null;
  let topScore = 0;
  for (const [planet, score] of Object.entries(scores)) {
    if (score > topScore) {
      topScore = score;
      topPlanet = planet as PlanetKey;
    }
  }

  if (!topPlanet) return null;
  // Normalize score: 1 match = 0.3, 2 = 0.5, 3+ = 0.7+
  const normalizedScore = Math.min(0.3 + (topScore - 1) * 0.2, 1.0);
  return { planet: topPlanet, score: normalizedScore };
}

/**
 * Fetch posts from public feeds, classify them, and return a skeleton weighted
 * per planet.
 *
 * The weights are supply-side: how much of each planet to send. They arrive
 * either from a legacy `vibeVector` record or — for the personalised feed — from
 * the documented join in `src/shared/aura/supply-demand.ts`, which is the only
 * place a demand axis is allowed to become a planet weight.
 */
export async function buildFeedSkeleton(
  weights: VibeVector,
  limit: number,
  cursor?: string
): Promise<{ feed: { post: string }[]; cursor?: string }> {
  // Parse cursor for pagination (format: "feedIndex:feedCursor")
  let feedIndex = 0;
  let feedCursor: string | undefined;
  if (cursor) {
    const parts = cursor.split(':');
    feedIndex = parseInt(parts[0]) || 0;
    feedCursor = parts.slice(1).join(':') || undefined;
  }

  // Fetch more posts than needed since many won't classify
  const fetchLimit = Math.min(limit * 3, 100);
  const classified: ClassifiedPost[] = [];

  for (let i = feedIndex; i < SOURCE_FEEDS.length && classified.length < limit; i++) {
    try {
      const params: { feed: string; limit: number; cursor?: string } = {
        feed: SOURCE_FEEDS[i],
        limit: fetchLimit,
      };
      if (i === feedIndex && feedCursor) {
        params.cursor = feedCursor;
      }

      const res = await getFeed(params);
      feedCursor = res.cursor;

      for (const item of res.feed) {
        const text = item.post.record?.text;
        const result = classifyText(text);
        if (result) {
          classified.push({
            uri: item.post.uri,
            planet: result.planet,
            score: result.score,
          });
        }
      }
    } catch {
      // Skip failed feeds
    }
  }

  // Score each post against the VibeVector
  const scored = classified.map(post => ({
    uri: post.uri,
    weightedScore: post.score * (weights[post.planet] || 0.1),
  }));

  // Sort by weighted score descending
  scored.sort((a, b) => b.weightedScore - a.weightedScore);

  // Build skeleton
  const seen = new Set<string>();
  const feed: { post: string }[] = [];
  for (const item of scored) {
    if (seen.has(item.uri)) continue;
    seen.add(item.uri);
    feed.push({ post: item.uri });
    if (feed.length >= limit) break;
  }

  // Build next cursor
  let nextCursor: string | undefined;
  if (feedCursor && feed.length >= limit) {
    nextCursor = `${feedIndex}:${feedCursor}`;
  }

  return { feed, cursor: nextCursor };
}
