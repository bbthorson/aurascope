# The aura schema

Defines `cards.scope.aura.need` (public) and the private state model behind it.
Companion to `social.md`. This supersedes `cards.scope.aura.vibeVector`.

## The inversion

This is the load-bearing idea and everything else follows from it.

> Every other feed is a function of **what you consumed**.
> This one is a function of **what you asked for**.

A conventional feed watches your behaviour, infers a preference, and serves more
of it. You are being read. The inference is the platform's property, it is never
shown to you, and you cannot argue with it.

We publish a **request** instead. Not "this person is anxious" but "this person
is asking for calm." The distinction is not cosmetic:

- **A request is a speech act; a state is a diagnosis.** One is a thing a person
  says. The other is a claim made about them, and inferred affect is
  health-adjacent data in a way a stated preference simply is not.
- **A request can contradict the state.** Sometimes the thing you need is to be
  activated, not soothed. The gap between what we observe and what you ask for
  is exactly where the person's agency lives, so the schema makes `declared`
  first-class and forbids silently correcting it back toward what we observed.
- **A request makes the network addressable.** If demand is public, then "what
  is the atmosphere asking for today" becomes a computable, public quantity. No
  platform has that object, because on every other network demand is a trade
  secret.

That last point is the one with the most left in it. Today a creator guesses,
posts, and reads a scoreboard after the fact. If needs are public records, they
get a **demand signal in advance** — an unmet appetite for low-arousal, high-depth
work is legible before anyone writes it. That turns the feed from a scoreboard
into something closer to a commissioning board.

### Why the current arrangement produces exhaustion

Worth stating because it is the mechanism we are designing against, and it is
structural rather than incidental.

[Berger & Milkman (2012)](https://journals.sagepub.com/doi/10.1509/jmr.10.0353)
found virality is driven substantially by **physiological arousal**: high-arousal
content (awe, anger, anxiety) is transmitted more than low-arousal content
(sadness, contentment), largely independent of whether it is positive or
negative.

So: engagement ranking selects for transmission, transmission selects for
arousal, and arousal has no upper bound the system cares about. Feeds are
arousal ratchets by construction — not because anyone chose it, but because it
is what the objective function rewards.

Publishing a signed arousal *request* makes us the thermostat instead. It is the
one axis where being able to ask for **less** is the entire product.

## What is published, and what is not

The split matters more than the contents.

| | Where | Contains |
|---|---|---|
| **State** | Client-local only (IndexedDB) | Estimated affect over three timescales |
| **Need** | `cards.scope.aura.need` in the repo | A signed request per axis |

State is **never** a repo record. Repo records are world-readable (see
`atproto.md`), and a published affect estimate is a public mental-health
inference we have no business creating. Only the derived request goes on the
wire, and it carries nothing about how it was derived.

Two properties of the record enforce this:

- **`key: literal:self`** — replaced on each settling, never appended. There is
  no public history, because a longitudinal record of a person's emotional needs
  is a mood diary and a mood diary is the thing worth stealing. The record is a
  dead drop, not a journal.
- **`expiresAt` is required** — a stale need is misinformation, and perishability
  caps how long anything about a person stays useful to anyone who scrapes it.

```ts
// Local only. Deliberately has no lexicon: a schema is a wire format,
// and defining one for this would be an invitation to transmit it.
type AuraState = {
  long:   AxisEstimate;  // trait     — months to years
  medium: AxisEstimate;  // season    — weeks
  short:  AxisEstimate;  // state     — hours to days
  observedAt: string;
};
type AxisEstimate = Record<Axis, { value: number; confidence: number }>;
type Axis = 'arousal' | 'valence' | 'novelty' | 'demand' | 'company';
```

## Three timescales

Framing borrowed from [digital phenotyping](https://en.wikipedia.org/wiki/Digital_phenotyping)
(Onnela): "moment-by-moment quantification of the individual-level human
phenotype in situ," combining **passive** data (behaviour) with **active** data
(what the person tells you). Our passive channel is public repo activity; our
active channel is calibration and readings.

The three-tier split is the old state/trait distinction with a middle term:

| Tier | Horizon | Psych | Astrological costume |
|---|---|---|---|
| **Long** | months–years | Trait, disposition | The natal chart — fixed, never recomputed |
| **Medium** | weeks | Season, circumstance | Slow transits, progressions |
| **Short** | hours–days | State, mood | Daily transits, moon phase |

The costume is not decoration and not a stretch. **Astrology is already a
three-timescale system** with exactly this shape: a fixed natal chart, slow outer
transits, and a Moon that changes sign every two and a half days and governs
mood in the tradition. The structures are isomorphic, so the vocabulary carries
the model rather than obscuring it — which is the whole reason this framing is
worth keeping.

## The five axes

Each is a signed request: negative asks for less, positive for more.

| Axis | Asks for | Grounding |
|---|---|---|
| **arousal** | calming ⟷ charging | Circumplex activation (Russell 1980) |
| **valence** | lighter ⟷ heavier | Circumplex valence (Russell 1980) |
| **novelty** | familiar ⟷ strange | Collative variables (Berlyne 1960) |
| **demand** | restful ⟷ effortful | Attention Restoration Theory (Kaplan 1989) |
| **company** | solitary ⟷ communal | Belongingness (Baumeister & Leary 1995) |

`demand` and `arousal` look redundant and are not: a dense essay is high demand,
low arousal; a dunk is low demand, high arousal. Keeping them apart is what lets
someone ask for *hard but calm*, which is a real and currently unserveable
request.

These five are the **demand** vocabulary. The planets and rising signs from
`social.md` are the **supply** vocabulary — what a card offers. Matching is a
join between them, and keeping the two vocabularies distinct is deliberate: it
lets the classifier improve without redefining what people asked for.

## Deriving need from state

Need is not any tier. It is a function of the **gap** between them.

```
need[axis] = clamp( -(short[axis] - long[axis]) × gain(medium), -100, 100 )
```

Sustained deviation from your own baseline produces a request to come back
toward it. Overshoot your usual arousal for a week and the aura starts asking
the network for quiet.

**The baseline is the person, not the population.** No norms, no percentiles, no
comparison to other users. This is better inference — affect baselines vary
enormously between people — and it removes an entire category of harm at the
schema level, because a system with no population norm cannot tell anyone they
are abnormal.

**Declared always wins.**
[Mood *adjustment*](https://journals.sagepub.com/doi/abs/10.1177/0093650214539173)
(Knobloch-Westerwick) extends mood management with the finding that people
select counter-hedonic content deliberately — accepting an unpleasant state now
in anticipation of what is coming. Someone bracing for a hard conversation may
want to be sharpened, not soothed. A homeostatic model alone would fight them.
So `source: declared` is not an override bolted on top; it is the schema
admitting that the person knows something the model cannot see.

## Rails

Non-negotiable, because this is the part that could go badly wrong.

1. **No clinical constructs, anywhere.** The schema knows arousal and valence. It
   does not know depression, anxiety, mania or risk, and must never acquire
   vocabulary it would be irresponsible to be wrong about.
2. **No crisis detection, no intervention.** Detecting distress and acting on it
   is a regulated clinical activity and we are an astrology app. If someone is in
   trouble, the correct behaviour is the platform's standard resources, not a
   card.
3. **No emotional experiments.** [Kramer et al. 2014](https://www.pnas.org/doi/10.1073/pnas.1320040111)
   manipulated emotional content in 689,003 people's feeds without meaningful
   consent, and it was a scandal for entirely good reasons. We are building the
   apparatus that study needed. We do not run that study. Ranking against a
   request someone made is categorically different from manipulating affect to
   see what happens, and the difference is the request.
4. **State never leaves the device** unless the person explicitly syncs it.
5. **Inference is not consent.** Computing an aura from public posts (`atproto.md`)
   is fine for showing someone their own; it is not licence to publish a `need`
   record on behalf of anyone who has not opted in.

Rails 6–9 (no device sensors, absence never triggers outreach, probes visible and
capped, explicability as a hard constraint) are in `phenotyping.md`.

## One disagreement

You said research-based "even if we don't tell people." I'd split that.

Hiding the **mechanism from the interface** is right — nobody should have to read
Russell 1980 to use this, and the astrological vocabulary is a better interface
than a psychometric one. Keep the costume.

Hiding the **method entirely** is a liability. We already argued in `atproto.md`
that public, checkable arithmetic is this product's strongest legitimacy claim.
"Astrology app secretly runs affective inference on your posts" is a story that
ends the project; "the mystique is a costume, the method is documented, here are
the papers" is a story that sells it. The costume is fine precisely as long as
it is not a lie.

So: astrological in the UI, documented in the repo, with a methodology page when
we launch. This file is the start of that page. Say the word and I'll do it your
way instead.

## Open

1. **Gain function is unspecified.** How hard a sustained medium-term deviation
   should push is an empirical question we cannot answer without users. Ship it
   as a constant and expose it in the ledger before pretending it is tuned.
2. **Passive inference of five axes from post text is the hard part**, and it is
   unvalidated. Arousal is the most tractable and the most important; consider
   shipping arousal-only at real resolution rather than five axes at fake ones.
3. **Novelty and company may not be inferable at all** from public behaviour, and
   might be declared-only fields. That would be an honest outcome, not a failure.
4. **`vibeVector` migration.** The old five-planet record is supply-side
   vocabulary in a demand-side slot. It should be read once to seed `long`, then
   deprecated rather than dual-written.
