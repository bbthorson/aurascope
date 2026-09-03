# Columns as feeds

The proposal: the columns become feeds for signs and moods, rather than one
column per conversation. This records the tension in that, a resolution, and
what actually got built.

## The tension

The two-axis layout earns its keep because of one property: **on every other
client, reading more and reading deeper are the same flick.** Splitting them
means depth costs a different motion than breadth, which is the only mechanism
we have that *enforces* the thesis rather than encouraging it.

If a column becomes a feed and you scroll down through it, "down" stops meaning
depth into one conversation and starts meaning *more cards*. That is vertical
infinite scroll — the exact thing we removed — reintroduced through the back
door, and it would quietly cost us the mechanism.

Worth being precise: the idea is good, the naive implementation is what breaks it.

## Resolution: three levels, not two

Make the feed the **source** of a column, not an endless well inside it.

| Motion | Means | Bounded? |
|---|---|---|
| **Across** | which lane — a sign, a mood | by the number of lanes |
| **Down a column** | the reading drawn from that lane | **yes — it ends** |
| **Lift a card** | that card's thread | yes, clamped at depth 3 |

A column is a feed *and* it terminates. The lane says where cards come from; the
column shows a bounded reading from it. Depth still means depth, breadth is now
meaningfully labelled, and "the reading ends" survives.

The saturation model already handles the case where someone wants more than the
reading offers: they can have it, the ink just thins. So the column ending is
not a wall — it is where the plate starts drying.

## What is built

`FeedSource` is first-class in `src/shared/bluesky/types.ts`, so moving from
"column = conversation" to "column = lane" is configuration rather than a
rewrite. `src/shared/bluesky/feeds.ts` holds the registry.

- **Network feeds** work today. `The atmosphere` (Bluesky's What's Hot) — what
  the network is loud about, which is the thing we exist to filter.
- **Sign feeds** are defined for all twelve, pointing at our own generator at
  `did:web:aura.scope.cards`, which the worker already serves. They are marked
  `pending` because the appview cannot hydrate a feed whose
  `app.bsky.feed.generator` record has not been published — asking for one
  returns an error, not an empty feed. Publishing those records is the next
  step to make them live.
- **Mood feeds** are deliberately undefined. They should fall out of the demand
  axes in `aura-schema.md` — arousal, valence, novelty, demand, company —
  rather than being invented as a separate vocabulary that then has to be
  reconciled. "Quiet" is not a new concept; it is `arousal: -60`.

## Open

1. **How many lanes before the horizontal axis is its own problem?** Twelve
   signs plus moods plus network is a lot of sideways. Likely answer: lanes are
   chosen, not exhaustive — you keep three or four on your table.
2. **Does the reading per lane refill?** If a lane ends and you can switch to
   another lane, the bound is per-lane rather than per-session, and the session
   bound is doing no work. Saturation is the backstop, but the interaction
   between "each lane ends" and "there are many lanes" is unresolved.
3. **Sign feeds need the generator records published**, and that is also what
   makes them appear inside the official Bluesky app — the distribution argument
   in `atproto.md`.
