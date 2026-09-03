import type { FeedSource } from './types';
import { ZODIAC_FEED_IDS } from '../zodiac-vectors';

export const SERVICE_DID = 'did:web:aura.scope.cards';

const generator = (did: string, id: string) => `at://${did}/app.bsky.feed.generator/${id}`;

/** Bluesky's own operator DID, for the network-wide feeds. */
const BSKY = 'did:plc:z72i7hdynqa6cdbj6stjo5r5';

/**
 * The lanes on the table.
 *
 * Network feeds work today. The sign feeds are served by our own worker
 * (src/worker/routes/xrpc.ts) but stay `pending` until their
 * app.bsky.feed.generator records are published — until that record exists the
 * appview has nothing to resolve, and asking for one returns an error rather
 * than an empty feed.
 *
 * Mood feeds are not defined yet on purpose: they should fall out of the demand
 * axes in docs/aura-schema.md (arousal, valence, novelty, demand, company)
 * rather than being invented as a separate vocabulary. That work is open.
 */
export const NETWORK_FEEDS: FeedSource[] = [
  {
    id: 'whats-hot',
    label: 'The atmosphere',
    kind: 'network',
    uri: generator(BSKY, 'whats-hot'),
    note: 'What the network is loud about. The thing we exist to filter.',
  },
];

export const SIGN_FEEDS: FeedSource[] = ZODIAC_FEED_IDS.map((id) => ({
  id,
  label: id.charAt(0).toUpperCase() + id.slice(1),
  kind: 'sign' as const,
  uri: generator(SERVICE_DID, id),
  pending: true,
}));

export const ALL_FEEDS: FeedSource[] = [...NETWORK_FEEDS, ...SIGN_FEEDS];

export const SELECTABLE_FEEDS = ALL_FEEDS.filter((f) => !f.pending);

export const DEFAULT_FEED: FeedSource = NETWORK_FEEDS[0];

export function feedById(id: string): FeedSource | undefined {
  return ALL_FEEDS.find((f) => f.id === id);
}
