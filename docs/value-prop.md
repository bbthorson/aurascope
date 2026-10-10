# The value proposition

**Status: draft for decision.** This sets out what Aurascope is for, what that
asks of the record and the reading, and the decisions that have to be made
before the home page, the calibration step and the lexicon change. The home
page rebuild waits on the decisions at the end.

## The thesis

Feed algorithms optimise **revealed preference**: what you click, linger on and
scroll past. Aurascope captures **stated preference**: what you say you actually
want sent to you.

> Tell Bluesky what you actually want, not what keeps you scrolling.

The stated preference is written down once, as a record in the person's own
repository (`cards.scope.aura.need`, "the ask"). Everything else reads it.

## Two consumers of one record

### 1. The reader's own feed

A custom feed reads the ask and uses it to **filter** posts, not just re-rank
them.

What exists: the `my-aura` feed reads the requester's ask and ranks posts by it
through the table in `src/shared/aura/supply-demand.ts`
(`src/worker/routes/xrpc.ts`).

The gap is the **candidate pool**. Today the feed re-sorts Bluesky's *What's Hot*
(`src/shared/feed-builder.ts`), so asking for calm, thoughtful writing returns
the calmest of what is loud. Filtering needs a pool worth filtering:

- the reader's follows, and
- an index of posts we have already classified, fed by the Jetstream consumer
  already on the roadmap (`docs/rebuild.md`).

### 2. A signal for creators

An app helping a creator decide what to post can show them what their followers
are **asking for**, instead of what an algorithm predicts will keep those
followers on the app.

This is the half nothing else offers, and it is the AT Protocol doing real work:
the ask lives in each person's repository, so any app can read it, not only
ours (`docs/atproto.md`). We publish the lexicon; others can build on it.

Nothing on this side exists yet.

### What this removes

**Posting about your ask.** The record is the signal. A person should not have to
broadcast what they need for it to count, and asking them to was the part of the
flow that never made sense. The "share your ask" step (`AskCard`, the compose
deep link) comes out of the flow. The deep link to pin the feed stays.

## The baseline

The reading currently compares the newer half of someone's own posts with the
older half (`src/shared/aura/observe.ts`). That is a weak signal:

- people who mostly read barely post, so there is little to read;
- what someone posts is not what they want to read.

A better baseline separates **what you have been getting** from **what you
want**, and the ask is the gap between them. That is also a clearer story to tell
someone than "you have drifted from your average".

### What you have been getting: activity

Ordered from cheapest to richest:

| Source | Access | Notes |
|---|---|---|
| Likes | Public: `app.bsky.feed.like` records via `com.atproto.repo.listRecords` | The best cheap proxy for what someone consumes. Needs the liked posts fetched and classified. |
| Reposts | Public: `app.bsky.feed.repost` | What someone endorses enough to pass on. |
| Replies | Public: their posts with a `reply` | What pulls them into conversation. |
| Follows | Public: `app.bsky.graph.follow` | Slow-moving; better for the candidate pool than for the reading. |
| Their own posts | Public | What the reading uses today. Keep as one input among several. |

All of these work without signing in, so the first reading stays free of any
gate.

### What you want: calibration

- **A calibration hand at onboarding.** About ten real posts drawn from across
  the five planets, each answered "more like this" or "less like this". This was
  already planned as open #3 in `docs/onboarding.md`. Together with the two dials,
  it is the first stated preference.
- **Ongoing, inside Bluesky.** A feed generator can opt into Bluesky's "Show more
  like this / Show less like this" menu. Bluesky then sends those taps to the
  feed's server (`app.bsky.feed.sendInteractions`). Every tap is a stated
  preference captured where the person already reads, with no extra app and no
  prompt.
- **The ask expiring.** An expiry is a natural moment to recalibrate without
  notifying anyone, in keeping with the "no pings" rule.

## Decisions

These block the home page copy, the lexicon change and the calibration work.

### 1. Are individual asks public?

Records in a repository are readable by anyone, so anyone can look up one
person's ask today. A creator tool should only show aggregates above a minimum
group size ("40% of your followers who have set an ask want something calmer"),
but the raw records stay public either way.

- **A. Public, and said plainly.** Keep the current model. The ask is a public
  statement, like a bio. Simplest, and the most open to other apps. Aggregates
  are a presentation rule, not a protection.
- **B. Private, with an aggregation service.** Asks are held privately and only
  aggregates are exposed. Real protection, but it needs a user store, which
  breaks "no user store" (`docs/rebuild.md`) and closes the record to other apps.

### 2. Is tone enough?

The ask is five tone axes today (`src/shared/aura/need.ts`). A reader can use
that; a creator mostly cannot, because what they decide is *what to write about*.
**Proposed:** add a topics field beside the axes ("more cooking, less
politics"). This is a lexicon change, so it is cheapest before anyone else reads
the record.

### 3. How long does an ask live?

It expires after 36 hours today, which is right for a feed (stale is
misinformation) and too short to aggregate. Options: a longer expiry, or a short
expiry with aggregation counting the latest ask per person within a window.

### 4. Where does calibration data live?

The ask can be public. Raw calibration data ("said less-like-this to this post")
should not be. Either it stays on the device and only its effect reaches the
ask, or it needs a private store (see decision 1).

### 5. Do we build the creator app?

- **Publish the lexicon and an aggregate endpoint**, and let creator tools come
  to it, or
- **build a minimal creator view** ourselves to prove the signal is useful.

## Sequencing

1. **Home page**: lead with the reader feed, which works today. Mention the
   creator side as what the record makes possible, not as a product.
2. **Calibration hand** at onboarding, and **likes** in the reading.
3. **Feed pool**: follows plus the Jetstream index, so the feed filters rather
   than re-sorts.
4. **Show more / less** interactions on the feed generators.
5. **Lexicon**: topics and expiry, per decisions 2 and 3.
6. **Creator signal**: per decisions 1 and 5.

## What the home page may claim today

- Reads your public posts and stores nothing: **yes**.
- Two dials, and what you set beats what we guessed: **yes**.
- A Bluesky feed you can pin, ranked by your ask, that ends: **yes**, though
  re-ranked from What's Hot until step 3 lands.
- No new account; sign in with Bluesky only to publish: **yes**.
- Your ask lives on your Bluesky account: **yes**, and it is public (decision 1).
- Creators see what their followers want: **not yet**.
- "Mood": **no**. The ask is a request, never a statement about how someone
  feels (`docs/aura-schema.md`).
