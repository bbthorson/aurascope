# Taking the protocol seriously

Companion to `docs/archive/rebuild.md`. The question: given the metrics model in that
doc, what does AT Protocol let us do that a centralized app could not?

## Correction to `rebuild.md`

The interface study described Dwell as *"private — never leaves your PDS."*
That is wrong, and the error matters because it is load-bearing for the whole
"nobody can farm this" claim.

**Repo records are world-readable.** `com.atproto.repo.listRecords` works
unauthenticated against anyone's PDS. Writing dwell times to the repo would
publish exactly the signal we promised to keep unpublished — and hand
engagement farmers a public attention leaderboard.

Dwell stays **client-local** (IndexedDB), with our own KV keyed by DID only if
we later want cross-device sync, and only opt-in.

[Atproto Spaces](https://atproto.com/blog/atproto-spaces-alpha) is the eventual
right home — private lexicon records with server-enforced access control. Two
reasons not to build on it yet: it is alpha, and it gives access control rather
than confidentiality (data is unencrypted and readable by any service granted
access). Revisit, don't depend.

## Five places the protocol is real leverage

### 1. The aura is computable before anyone signs up

Anyone's repo is public and complete. We can walk a handle's post history and
compute a vibe vector without them ever touching Aurascope.

This kills open question #4 (cold start) from `rebuild.md` and replaces the
onboarding wall with a hook: **type any handle, see its aura.** The calibration
ritual becomes a refinement people opt into after seeing something true, rather
than a quiz standing between them and the product.

It also means the network is never empty. Every Bluesky account is already a
latent Aurascope profile.

### 2. Jetstream, filtered to our own namespace

[Jetstream](https://docs.bsky.app/blog/jetstream) accepts NSID *prefixes* in
`wantedCollections`. So:

```
wss://jetstream2.us-east.bsky.network/subscribe
  ?wantedCollections=cards.scope.aura.*
```

One filtered JSON websocket delivers every Keep and every Inscribe on the
network, from anyone, on any PDS. No CAR decoding, no MST verification, no
AppView.

This is the entire aggregation backend for the metric model, and it is close to
free: a Worker consumes the stream into Queues, Queues batch into D1, a Cron
Trigger settles the counts at 06:00. The settling rule stops being a product
constraint we impose and becomes the natural shape of the pipeline.

### 3. Aurascope as a labeler — distribution without installs

Labels are [explicitly not moderation-exclusive](https://atproto.com/specs/label);
the spec names informational, topical and curational labels as legitimate uses.
A planetary classification is a topical label.

Publish an `app.bsky.labeler.service` record, define Mars/Venus/Mercury/Moon/
Saturn as `inform` severity with no blur, and anyone can subscribe to the
Aurascope labeler **from the official Bluesky app**. They see our reading of the
atmosphere without installing anything.

That is a materially different growth path from "please switch apps," and the
labeler doubles as the top of the funnel for the full card experience.

Cost control: label only what clears the existing heuristic pre-filter in
`feed-manager.ts`. Never run the LLM at firehose scale.

### 4. Public metrics are auditable metrics

Keep, Inscribe and Return are all records in the actor's own repo. Consequence:
**anyone can recompute our numbers from the same public data.**

No centralized network can offer this. "Trust our ranking" is the weakest claim
in social software, and we get to replace it with "here is the input, here is
the arithmetic, check it." If someone thinks our Keep weighting is wrong, they
can fork the aggregation and prove it.

This is the strongest possible answer to the obvious objection that our metrics
are just different arbitrary numbers.

### 5. We already own the lexicon authority

Lexicon resolution reverses the NSID minus its final segment and looks up
`_lexicon.<authority>` as a DNS TXT record pointing at a DID, whose repo holds
the schema at `com.atproto.lexicon.schema/<nsid>`.

For `cards.scope.aura.keep`, the authority is **`aura.scope.cards`** — the
domain already registered. The naming that was chosen for the brand happens to
be exactly the naming the protocol needs. Add the TXT record, publish the schema
records, and the lexicons become third-party-implementable.

## What this settles about the social design

**The deck is the social object, not the follow graph.** A deck is a public
collection of records at a stable address. It can be read, linked, and
subscribed to by anything — no friending, no mutual-follow handshake. Following
a *deck* is following a person's judgment, which is the thing worth following.

**Inscriptions should be real posts.** Open question #3 in `rebuild.md`: own
lexicon or `app.bsky.feed.post`? Answer: **both.** Write
`cards.scope.aura.inscription` for our own semantics *and* a real post quoting
the original, in one `applyWrites` transaction. Inscriptions are the only thing
that propagates, so they are the entire reach mechanism — burying them in a
namespace only Aurascope reads would waste the one act we ask real effort for.
Non-users see a thoughtful quote-post; we see a structured inscription.

## What not to do

- **No AppView.** Jetstream on our own prefix covers the metrics. Full-network
  indexing is a cost center we have no use for.
- **No dwell in the repo.** See the correction above.
- **No LLM at firehose scale.** Heuristic pre-filter first, always.
- **No dependency on Spaces** while it is alpha.
- **No custom lexicon for anything Bluesky already models.** A Keep is ours; a
  post is not.

## Open

1. **Keep scarcity is unenforceable.** Five marks a day is a client rule, and
   anyone can write six Keep records straight to their PDS. We can only enforce
   it at *count* time — the aggregator ignores marks past the fifth per UTC day.
   Worth stating publicly, since the arithmetic is the product.
2. **Return needs a durable definition.** Reopening a kept card is a read, and
   reads leave no record. It has to become a written act — a re-Keep with a
   later timestamp? — or it cannot be counted at all.
3. **Labeler moderation duty.** Running a labeler may carry an expectation of
   handling reports. Needs checking before we publish the service record.
