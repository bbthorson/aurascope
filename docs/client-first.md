# Ship the client first

On making Aurascope a Bluesky client for now, and on the two-axis layout.
Study: `docs/archive/interface-study-02.html`.

> **Amended by [`onboarding.md`](onboarding.md).** The sequencing argued for below
> is inverted there: companion-first ships the aura and the protocol-native
> artifacts before the full client. The two-axis layout and everything about the
> table stands — it is a reading room rather than a feed.

## The sequencing is right, and it de-risks everything

Everything designed so far — the demand schema, the settling rule, the labeler,
the Jetstream aggregation — depends on other people using it. A client does not.

- **Real content on day one.** No cold start, no aggregation pipeline, no
  minimum viable network.
- **The brand is the product.** "A calmer way to read Bluesky, printed on paper"
  is a complete proposition with an audience that already exists.
- **It de-risks the thesis.** If the aura model turns out to be wrong, a good
  client is still a good client. The reverse is not true.

Sequence: **client → reading → aura → network.** Each layer is shippable and each
one is useful without the next.

### One contradiction to resolve before launch

As a client we render Bluesky's native like and repost counts — which are live,
unbounded, and volume-based. That is a direct violation of *paper doesn't update
live* on day one, in the most visible place possible.

Options, in order of preference:

1. **Don't show them.** The card carries the post, not its scoreboard.
2. **Settle them.** Show yesterday's figure, fixed, with the settling time — same
   rule as our own counts, applied to borrowed ones.
3. **Round them hard.** Orders of magnitude only. Kills the ratchet, keeps a sense
   of scale.

I would ship (1) and treat any complaint as a signal about who the client is for.

## The two-axis layout

**Top-level scrolls horizontally; replies stack vertically underneath.** This is
a strong idea and worth building around, for a reason beyond novelty.

On every other client, **reading more and reading deeper are the same flick.**
One gesture, one axis, and the interface cannot tell the difference between
someone going deep and someone going numb. Splitting the axes means depth costs
a *different motion* than breadth. That is the product thesis expressed as a
motor action rather than a slogan, and it is the first mechanism we have that
enforces it rather than merely encouraging it.

Two more things fall out of it for free:

- **A horizontal row visibly ends.** Vertical infinite scroll never feels
  terminal; a fanned row of cards obviously does. This is the same work the
  five-card reading does, done by layout instead of by rule.
- **It is how you actually handle cards.** You fan them sideways and lift one to
  see what is under it. The layout and the metaphor are the same motion.

### The best detail: thickness instead of a badge

Replies render as the **stacked paper edges** beneath each card — one visible
edge per reply, each slightly narrower than the one above. Four sheets means
four replies, read at a glance, no number.

This is better than a count in a way that matters to us: a hundred-reply pileup
looks like exactly what it is, *a mess on the table*, while a thread with three
considered replies looks tidy and inviting. The visual weight tracks the thing
we actually care about instead of tracking volume approvingly.

### What I would watch

- **Horizontal scroll is weak on desktop.** No horizontal wheel on most mice, and
  shift+wheel is obscure. The study adds arrow-key navigation and explicit
  ‹ › controls; both are load-bearing, not decoration. On touch it needs no help.
- **Screen-reader order** must stay card-then-its-replies. The study nests each
  thread in one column so DOM order matches reading order — do not "optimise"
  that into a separate replies panel later.
- **Deep threads.** Vertical stacking works to maybe 20 replies. Beyond that the
  column becomes its own infinite scroll, which is the thing we are avoiding.
  Likely answer: cap the visible stack and make the rest a deliberate second act.
- **Column height varies** with content, so the rail is as tall as its tallest
  card. Images are capped at 190px in the study for this reason.

## Open

1. **Where does the reading fit?** If the client is the surface, is the five-card
   reading a separate mode, or is it the default row you land on with the rest of
   the table reachable sideways? I lean to the latter — one table, and the
   reading is simply where you start.
2. **Composing.** A client needs a compose surface, and inscription is supposed to
   be the only way a card travels. Those should probably be the same screen.
3. **Reply cap** per the note above, unresolved.
