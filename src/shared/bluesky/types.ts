/**
 * Our domain model for what lands on the table.
 *
 * Deliberately not the lexicon types. Mapping at the boundary insulates the UI
 * from lexicon churn, and — more importantly — it is where the house rules get
 * enforced. What the mapper refuses to carry, the UI cannot accidentally render.
 */

export type Author = {
  did: string;
  handle: string;
  displayName?: string;
  /** Monogram letter. Paper has no avatars. */
  initial: string;
};

export type CardImage = {
  /** Full-size source, screened to halftone before it reaches the stock. */
  src: string;
  alt: string;
  aspectRatio?: number;
};

export type Card = {
  uri: string;
  cid: string;
  author: Author;
  text: string;
  createdAt: string;
  image?: CardImage;

  /**
   * How much paper is underneath. Structural information about the shape of a
   * conversation, not a popularity score — which is why this one survives the
   * mapping and likeCount/repostCount do not. See NOTE ON COUNTS in map.ts.
   */
  replyCount: number;
};

export type ThreadReply = Card & {
  /** Nesting depth below the root, clamped by the mapper. */
  depth: number;
};

export type Thread = {
  root: Card;
  replies: ThreadReply[];
  /** False until the thread has actually been fetched. */
  loaded: boolean;
};

/**
 * A lane on the table.
 *
 * The columns are moving toward being feeds — a sign, a mood — rather than
 * single conversations. Making the source first-class now means that change is
 * configuration rather than a rewrite. See docs/feeds.md for the layout
 * question that is still open.
 */
export type FeedSource = {
  id: string;
  label: string;
  kind: 'network' | 'sign' | 'mood';
  /** at:// URI of the feed generator. */
  uri: string;
  note?: string;
  /**
   * Our own generators need their app.bsky.feed.generator record published
   * before the appview can hydrate them. Until then they are not selectable.
   */
  pending?: boolean;
};
