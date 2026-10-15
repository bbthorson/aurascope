import type { AppBskyActorDefs, AppBskyEmbedImages, AppBskyFeedDefs } from '@atproto/api';
import type { Author, Card, Thread, ThreadReply } from './types';

/**
 * NOTE ON COUNTS
 *
 * `likeCount`, `repostCount` and `quoteCount` are deliberately not mapped.
 *
 * They are live, unbounded and volume-based, which is a direct violation of
 * "paper doesn't update live" (docs/archive/rebuild.md) — and as a client we would be
 * shipping that violation on day one, in the most visible place on the card.
 * docs/client-first.md settled this: the card carries the post, not its
 * scoreboard.
 *
 * `replyCount` does survive, because it is not a score. It is how much paper is
 * under the card, and a hundred-reply pileup should look like the mess it is.
 *
 * Dropping these at the mapper rather than in the component is the point: what
 * never enters the domain model cannot be rendered by accident later.
 */

/** Deepest reply nesting we render. Below this the column becomes its own feed. */
export const MAX_REPLY_DEPTH = 3;

function initialOf(handle: string, displayName?: string): string {
  const source = displayName?.trim() || handle.replace(/^@/, '');
  // Intl-safe first character — a handle can start with an astral-plane glyph.
  const [first] = Array.from(source);
  return (first ?? '?').toUpperCase();
}

export function mapAuthor(a: AppBskyActorDefs.ProfileViewBasic): Author {
  return {
    did: a.did,
    handle: `@${a.handle}`,
    displayName: a.displayName || undefined,
    initial: initialOf(a.handle, a.displayName),
  };
}

function textOf(record: Record<string, unknown>): string {
  return typeof record.text === 'string' ? record.text : '';
}

function createdAtOf(record: Record<string, unknown>, fallback: string): string {
  return typeof record.createdAt === 'string' ? record.createdAt : fallback;
}

/**
 * First image on the post, if any. Video, quotes and link cards are skipped for
 * now — each needs its own treatment on paper, and a half-answered one would
 * look worse than none.
 */
function imageOf(post: AppBskyFeedDefs.PostView): Card['image'] {
  const embed = post.embed;
  if (!embed || embed.$type !== 'app.bsky.embed.images#view') return undefined;

  const images = (embed as unknown as AppBskyEmbedImages.View).images;
  const first = images?.[0];
  if (!first?.fullsize) return undefined;

  const ratio = first.aspectRatio;
  return {
    src: first.fullsize,
    alt: first.alt || '',
    aspectRatio: ratio && ratio.height > 0 ? ratio.width / ratio.height : undefined,
  };
}

export function mapPost(post: AppBskyFeedDefs.PostView): Card {
  const record = post.record ?? {};
  return {
    uri: post.uri,
    cid: post.cid,
    author: mapAuthor(post.author),
    text: textOf(record),
    createdAt: createdAtOf(record, post.indexedAt),
    image: imageOf(post),
    replyCount: post.replyCount ?? 0,
  };
}

/**
 * A feed page becomes cards.
 *
 * Reposts are flattened to the post itself: on paper there is no "X reposted"
 * chrome, the card is just on the table. Deduplicated because aggregated feeds
 * repeat, and the same sheet appearing twice breaks the physical fiction.
 */
export function mapFeed(feed: AppBskyFeedDefs.FeedViewPost[]): Card[] {
  const seen = new Set<string>();
  const cards: Card[] = [];

  for (const item of feed) {
    if (seen.has(item.post.uri)) continue;
    seen.add(item.post.uri);
    const card = mapPost(item.post);
    // A card with neither words nor a picture has nothing to print.
    if (!card.text && !card.image) continue;
    cards.push(card);
  }

  return cards;
}

function isThreadViewPost(node: unknown): node is AppBskyFeedDefs.ThreadViewPost {
  return (
    typeof node === 'object' &&
    node !== null &&
    (node as { $type?: string }).$type === 'app.bsky.feed.defs#threadViewPost'
  );
}

/**
 * Flatten a thread into the stack of papers under the card.
 *
 * Depth-first so the order matches how a person reads down a conversation, and
 * clamped at MAX_REPLY_DEPTH — past that the column stops being a thread and
 * becomes the infinite scroll we are avoiding.
 */
export function mapThread(thread: unknown): Thread | null {
  if (!isThreadViewPost(thread)) return null;

  const replies: ThreadReply[] = [];

  const walk = (nodes: unknown[] | undefined, depth: number) => {
    if (!nodes || depth > MAX_REPLY_DEPTH) return;
    for (const node of nodes) {
      if (!isThreadViewPost(node)) continue; // blocked, deleted, or not found
      const card = mapPost(node.post);
      if (card.text || card.image) replies.push({ ...card, depth });
      walk(node.replies, depth + 1);
    }
  };

  walk(thread.replies, 1);

  return { root: mapPost(thread.post), replies, loaded: true };
}
