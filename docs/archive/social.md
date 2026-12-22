# The social layer

Three proposals, assessed. Companion to `rebuild.md` and `atproto.md`.

Short version: **#2 is the strongest idea in the project so far and should
become core.** #1 is half excellent and half dangerous — take the follow graph,
refuse the block list. #3 has a category error in it, and fixing the error makes
it a better product than the original.

---

## 2. Auras strengthen through use

Adopt this. It fixes a problem the last doc created.

`atproto.md` proposed computing auras from public repos so the network is never
empty. That is a good hook and a bad promise: a confident reading derived from
someone's last 200 posts will often be **confidently wrong**, and a wrong
reading delivered with certainty is the fastest way to lose a person who came in
curious.

The fix is to give the aura a second dimension. Not just *direction* (where the
weight sits) but **resolution** (how much we actually know).

- Computed from public posts alone → low resolution. Legible, but provisional.
- Follow graph folded in → higher.
- Calibration answered → higher.
- Readings taken over weeks, cards kept and inscribed → highest.

### The paper gives us this for free

Resolution is **ink density.** A low-confidence aura prints as a faint,
under-inked impression — you can read it, but it's ghosted. A well-fed one is a
crisp letterpress strike with real bite in the stock.

Nobody needs a percentage or a progress bar explained to them. You look at your
card and you can see whether we actually know you. That is the honesty mechanism
and the motivation mechanism in a single visual property, and it is native to
the material rather than bolted onto it.

### Two constraints so this doesn't rot

**It must cap.** There is a fully-inked state you reach and stop. An endless
ladder is the volume-rewarding treadmill we deleted `useVibeInteraction` to get
away from.

**It must decay.** People drift. Old signal goes stale and the print fades
slowly, which makes returning meaningful rather than obligatory — and makes
*Return* (the metric we couldn't figure out how to count) legible: coming back
re-inks the plate.

---

## 1. The follow graph as input — yes. Recommendations — carefully.

### Take the graph

Strong, and free: `app.bsky.graph.follow` records are public. Compute an aura in
part from the aggregate aura of the accounts someone follows.

This is a *better* signal than their own posts, and it fits the cost-priced
thesis exactly. A follow is durable and deliberate — you live with the
consequences in your timeline every day. Posting is performance; following is
curation. We already argued that signals are worth what they cost the giver, and
by that standard the follow graph outranks almost everything else available.

### Suggest follows: yes

Positive-sum, and it has an obvious paper form — **a follow suggestion is a
card**, dealt into the reading, kept or set down like any other.

### Suggest unfollows: reframe from verdict to diagnosis

The instinct is right; the framing is the problem. "Unfollow her" is a verdict
the app has no standing to issue, and it will frequently be wrong about the
people who matter most — your closest friend posts a lot of Mars, and an app
telling you to drop her is both creepy and incorrect.

Show the arithmetic instead of the conclusion:

> *These five accounts are 40% of your Mars.*

Same information, no verdict. The user draws their own conclusion and keeps the
agency, which is the entire brand. Diagnosis also survives being wrong;
prescription does not.

### Suggest blocks: no

I'd drop this one entirely.

`app.bsky.graph.block` records are **public**. An app that generates block
recommendations from an aesthetic classifier is building a social-exclusion
machine with a publicly auditable output, and the resulting lists are a
ready-made targeting apparatus for exactly the people we'd least want holding
one. "Your chart says block these accounts" is indefensible if it ever gets
weaponized, and it will.

Blocking is a safety tool. It should stay in the hands of the person who needs
it, in the app that handles reports. Nothing about astrological resonance
qualifies us to nominate people for it.

---

## 3. A rising-sign labeler

The instinct is good. The mechanic as stated has a category error, and correcting
it produces something better.

### The error

**A rising sign is a property of a birth chart, not of a post.** It requires
birth time and place. A post cannot *have* a rising sign, and an author's rising
sign is unknowable from their text.

### The fix, which is an upgrade

Rising is the placement that governs **how you show up in public** — the face you
present before people know you. A social post *is* how someone shows up in
public. So the coherent claim is about register, not authorship:

> not "this author is Virgo Rising"
> but **"this post is Virgo Rising energy"**

That is a claim about the content, which we can actually support, and it is more
useful: if you know your chart, you know which labels are yours. Subscribe to the
labeler and the atmosphere sorts itself by the placements you recognize.

It also expands the vocabulary from **5 planets to 12 signs**. Richer, far more
identity-forward, and much more shareable — "Scorpio Rising" is a thing people
already say about a post. We would be labelling something the audience has
existing language for.

Twelve label definitions is comfortably manageable; there's no spec cap, and the
practical limit is UI legibility.

### The line that keeps this defensible

Labels can target accounts as well as records. That capability is a trap here:

> **Classify content freely. Classify people only with consent.**

Labeling a *post* is a claim about a piece of text. Labeling a *person* with a
personality classification they never opted into is an identity claim they
cannot refuse, attached to their account, visible in their moderation UI. We
should never do the second one to a non-user.

Consent has a clean technical definition already available: an account carries a
`cards.scope.aura.vibeVector` record, i.e. they are a user who calibrated. For
those accounts, account-level labels are fair game and — usefully — far cheaper,
since one classification per account amortizes where per-post never does.
Self-labels are the fully consent-native version.

Note the tension worth being deliberate about: the cheap thing (per-account) and
the safe thing (per-post) point opposite ways. Resolution: per-account for
consented users, per-post behind the heuristic pre-filter for everyone else.

### Where this connects to #1

Account labels on consented users **are** the follow-recommendation substrate.
The labeler and the discovery engine are the same index, which is a good sign
we're building one thing rather than three.

---

## Open

1. **Does resolution decay per-placement or globally?** A stale Mars and a fresh
   Venus is more honest but harder to draw.
2. **Rising-sign labels need a rubric.** Twelve fuzzy aesthetic categories will
   drift badly without written definitions, and the labeler's credibility is the
   product. Definitions should be public, like the arithmetic.
3. **Labeler moderation duty** — still unchecked, carried over from `atproto.md`.
