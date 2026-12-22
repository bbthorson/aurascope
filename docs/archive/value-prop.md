# The value proposition

**Status: draft.** This sets out what Aurascope is for, what that asks of the
record and the reading, and the decisions still open. Decided so far: asks are
**public**.

## The thesis

Engagement platforms read millions of signals about each person and use them to
show whatever keeps people on the platform. Creators then chase those
signals, which is how a network ends up rewarding rage bait: it is what the
platform's numbers say people want, whether or not it leaves them better off.

Aurascope gives the signals back to the people they describe. Each person says
what would actually do them good to see (calmer, warmer, stranger, harder), and
those asks **blend into one public signal for the network**, broadcast for
everyone to read.

> The network is asking for calm today.

Anyone can act on that: a person deciding what to post, a creator deciding what
to make, a feed deciding what to rank. Instead of an algorithm inferring that
outrage performs, the network says out loud that it would rather have puppy
videos, and people can choose to answer.

The signal is optimised for **outcomes for the people asking**, not for time on
the platform. That is the whole difference, and the reason the product exists.

The name says this: a scope for reading the aura of the network. The tagline,
"a quieter way to read the atmosphere", was always about the network, not the
individual.

## The ask

One record per person, in their own repository: `cards.scope.aura.need`. It says
what they want the network to send them, never how they feel
(`docs/aura-schema.md`). It is public, like a bio: a statement made on purpose,
for others to act on.

It is read in three ways.

### 1. Blended into the network's ask (the broadcast)

The core of the product. Every current ask is aggregated into a public signal:
what the network as a whole is asking for right now, and how that is changing.

- **The settling.** The 06:00 settling cron already planned in
  `docs/archive/rebuild.md` is the natural cadence: one network reading a day, like a
  forecast.
- **Where it is broadcast.** On the Aurascope home page, as a record in
  Aurascope's own repository that any app can read, and as a daily post from an
  Aurascope Bluesky account so the signal reaches people where they already are.
- **Slices.** The same blend can be cut by audience: everyone who follows a
  given account ("your followers are asking for…"), or members of a community.
  The network-wide view comes first; slices are how it becomes useful to a
  particular creator.

### 2. The reader's own feed

A custom feed reads the person's own ask and filters posts by it, so asking for
calm also *gets* you calm.

What exists: the `my-aura` feed reads the requester's ask and ranks by it
(`src/worker/routes/xrpc.ts`). The gap is the candidate pool. It re-sorts
Bluesky's *What's Hot* today (`src/shared/feed-builder.ts`), so it can only
return the calmest of what is loud. Filtering properly needs the reader's
follows and an index of posts we have already classified, fed by the planned
Jetstream consumer.

The feed is also why asking is worth doing before the broadcast has any reach:
you get something back immediately.

### 3. Other apps

Because asks and the network blend are public records, any app can read them:
creator tools, other feed generators, clients. We publish the lexicon and the
blend; we do not have to build every consumer (`docs/atproto.md`).

### What this removes

**Each person posting their own ask.** The broadcast does that job, aggregated
and at the right scale. The "share your ask" step (`AskCard`, the compose deep
link) comes out of the flow; pinning the feed stays.

## The signal has to be trustworthy

A public signal that tells people what to post will be gamed, the same way
engagement metrics are. It is only worth reading if it is hard to fake.

- **One account, one ask.** The record is replaced, never appended
  (`lexicons/cards/scope/aura/need.json`), so each account counts once.
- **Weight real accounts.** Accounts created to stuff the blend can be
  discounted by age, activity and the baseline's own resolution. A fresh account
  with no history should barely move the network.
- **Show the arithmetic.** Publish how many asks went into a reading, and the
  method. A signal people can audit is harder to argue with and harder to fake
  quietly.
- **Asks expire.** A stale ask is misinformation (`src/shared/aura/need.ts`), so
  the blend only counts current ones. That also means the network reading moves
  with how people actually feel this week, not last year.

## The baseline

Each person's ask is a better vote if it starts from a decent reading. The
reading currently compares the newer half of someone's own posts with the older
half (`src/shared/aura/observe.ts`), which is weak: people who mostly read barely
post, and what someone posts is not what they want to read.

A better reading separates **what you have been getting** from **what you want**,
and the ask is the gap between them.

### What you have been getting: activity

| Source | Access | Notes |
|---|---|---|
| Likes | Public: `app.bsky.feed.like` via `com.atproto.repo.listRecords` | The best cheap proxy for what someone consumes. Needs the liked posts fetched and classified. |
| Reposts | Public: `app.bsky.feed.repost` | What someone endorses enough to pass on. |
| Replies | Public: their posts with a `reply` | What pulls them into conversation. |
| Follows | Public: `app.bsky.graph.follow` | Slow-moving; more use for the feed's candidate pool. |
| Their own posts | Public | What the reading uses today. Keep as one input among several. |

All of these work without signing in, so the first reading stays ungated.

### What you want: calibration

- **A calibration hand at onboarding.** About ten real posts across the five
  planets, each answered "more like this" or "less like this" (open #3 in
  `docs/onboarding.md`). With the two dials, the first stated preference.
- **Ongoing, inside Bluesky.** A feed generator can opt into Bluesky's "Show more
  like this / Show less like this" menu, and Bluesky sends those taps to the
  feed's server (`app.bsky.feed.sendInteractions`). Every tap updates the ask
  where the person already reads, with no prompt.
- **The ask expiring.** A natural moment to recalibrate without notifying anyone.

## Decisions

### Decided

- **Asks are public.** A deliberate statement, like a bio, so the network signal
  can be built and checked by anyone.

### Open

1. **Is tone enough?** The ask is five tone axes (`src/shared/aura/need.ts`).
   For the broadcast, tone is the point: "more calm", "less heat" is exactly the
   signal. Topics ("more cooking") would make slices more useful to creators.
   Proposed: ship the broadcast on tone alone; add topics later if creators ask.
2. **How long does an ask live?** 36 hours today. Right for the feed; the daily
   blend can count everyone's latest current ask. Longer only if the blend is
   too thin.
3. **Where does raw calibration data live?** The ask is public; which posts
   someone said "less like this" to should not be. Proposed: on the device, with
   only its effect reaching the ask.
4. **What does the broadcast look like?** A daily record, a daily post from an
   Aurascope account, a section on the home page, or all three. Proposed: all
   three, the home page first.
5. **How is the blend weighted?** Equal votes among accounts that pass a floor
   (age, activity), or weighted by resolution. Needs a written method before the
   first public reading.

## Sequencing

1. **Home page**, leading with the idea: your ask, blended with everyone's, tells
   the network what would do it good. Show what is real (the reading, the
   dials, the feed) and present the network reading as what it is building.
2. **The blend**: index current asks (Jetstream), settle a daily network reading,
   publish it as a record and on the home page.
3. **Calibration hand** at onboarding, and **likes** in the reading.
4. **Feed pool**: follows plus the classified index, so the feed filters.
5. **Show more / less** interactions on the feed generators.
6. **Slices** by follower graph, and the daily Bluesky post.

## What the home page may claim today

- Reads your public posts and stores nothing: **yes**.
- Two dials, and what you set beats what we guessed: **yes**.
- Your ask is published, publicly, to your own Bluesky account: **yes**.
- A Bluesky feed you can pin, ranked by your ask, that ends: **yes**, re-ranked
  from What's Hot until the feed pool lands.
- No new account; sign in with Bluesky only to publish: **yes**.
- "The network is asking for…" as a live reading: **not yet**. Can be shown as
  what your ask contributes to, not as a number we already have.
- "Mood": **no**. The ask is a request, never a statement about how someone feels.
