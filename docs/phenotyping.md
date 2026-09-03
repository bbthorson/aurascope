# How deep to go

On using digital phenotyping to understand users better. Extends
`aura-schema.md`.

Position: **yes to depth, from time and from the reading itself — no to device
sensors.** The best instrument available to us is one we already built by
accident, and it is better than anything an accelerometer would give us.

## We already built the instrument the field is trying to engineer

Digital phenotyping has two halves: **passive** data (sensors, usage) and
**active** data (self-report in the moment — ecological momentary assessment).
EMA is the higher-quality half, because it captures experience rather than
correlates of it.

The limiting factor on EMA is **burden**. That is the field's central, unsolved
problem: [there is no established design for sustaining compliance](https://www.jmir.org/2024/1/e50275),
burden accumulates over months, and researchers have resorted to *microinteraction
EMA* — single-tap questions on a smartwatch — purely to make people keep
answering.

Now look at what the reading is:

- Five items a day, fixed cadence
- Each a forced choice — keep it, or set it down
- Against a card whose supply-side axes we already know
- Timestamped, in situ
- **Voluntary.** People open it because they want to.

That is a five-item daily EMA instrument with approximately zero burden,
disguised as a ritual. The field is inventing smartwatch taps to get what the
card ritual gets for free — and ours is better instrumented, because we know the
properties of the stimulus, which a mood-prompt never does.

**Use the reading as the primary instrument.** Every keep is a labeled datapoint:
*this person, at this hour, on this day, wanted this much arousal.* Nothing
attached to a phone's sensors comes close for our purpose.

## "Deeper" should mean time, not sensors

The second-richest source is temporal, and it is already in front of us.

[Golder & Macy (2011)](https://www.science.org/doi/10.1126/science.1202775),
across 509 million posts from 2.4 million people in 84 countries, found robust
individual diurnal and seasonal affect rhythms: mood peaks after waking and
decays across the day, the weekend peak shifts about two hours later, and
seasonal baseline tracks daylength.

So **when someone reads is diagnostic**, and we get it for free:

- Hour of reading, and its drift over weeks
- Regularity vs raggedness of the cadence
- Whether the reading was finished or abandoned partway
- Order — which card got flipped first
- Latency before a keep (hesitation is information)

All of it arises from ordinary use, all of it stays client-local per
`aura-schema.md`, and together it carries most of what a sensor suite would tell
us about state. Someone reading at 01:40 for the fourth ragged night running is
a stronger signal than any step count.

One restraint: use latency for **confidence weighting**, not for the content of
the inference. How fast someone decided says how sure they were; it should not
be evidence about what they wanted.

## New mechanic: the probe card

If the reading is an assay, we can choose cards partly to *reduce uncertainty*
rather than only to satisfy the request. Standard active learning.

**Four cards serve you. One card asks you something.** The fifth is selected
where our estimate is weakest — the axis with the widest error bar — rather than
where our confidence is highest.

This is how resolution (the ink-density mechanic in `social.md`) climbs quickly
without ever putting a questionnaire in front of anyone. It also gives
calibration something to do after onboarding: the aura keeps sharpening through
use, not through homework.

Two constraints:

- **One of five, hard cap.** A probe is still a good card, chosen to be
  informative among good candidates — never a worse card served to learn from.
- **Mark it.** It should be visible which card is the question. An untrimmed
  edge, a printer's mark in the margin — the paper has room for this. A hidden
  experiment on a person is the thing we said we would not do; a visible one is
  just an honest question.

## Absence is signal. Decay is the only correct response.

Not showing up for four days means something. Acting on it is where apps become
coercive, and "we missed you" is the exact register we exist to avoid.

We already have the right mechanism: **resolution decays.** Stop reading and the
print fades on its own. Absence lowers our confidence, which is true and useful,
and it does so without a single notification. Come back and it re-inks.

Rule: absence may lower resolution. It may **never** trigger outreach.

## Where I would stop: no device sensors

Clinical digital phenotyping means GPS, accelerometer, screen-state, call and
SMS logs, keystroke dynamics, ambient audio. I would not collect any of it, and
the first argument is technical rather than ethical.

**It barely helps.** Our inference target is *what content does this person want
next.* Step count and location have weak marginal predictive value for that,
conditional on what we already hold — the reading, the hour, the cadence,
the public repo. The temporal signal dominates the sensor signal for this
specific question. We would be taking on the single most invasive data category
available in exchange for a rounding error.

**And the provenance carries obligations.** Digital phenotyping's literature is
psychiatric: relapse prediction in schizophrenia, episode detection in bipolar,
suicide risk. Adopt those methods and you inherit their expectations — ethics
review, informed consent, and an assumed duty to act on what you find. An
astrology app that can predict a depressive episode has a duty it cannot
discharge. The right move is not to build the capability.

Note also that **the inference is the liability, not the storage.** Health-adjacent
data under GDPR Article 9 includes *inferences*; keeping the model client-local
is good practice but is not a way to be outside the regime. Not computing it is.

## The tension worth naming

"Track a deeper understanding of the user" is, structurally, the sentence every
engagement-optimised feed was built on. That does not make it wrong here — the
aura genuinely gets better with depth — but the line has to be explicit, because
it is easy to cross while believing you are still on the right side of it:

> **Understand the request deeply. Do not understand the person deeply.**
> Those are different projects, and only one of them is ours.

The operational test, and I would make it a hard rule:

**If we cannot say in one sentence on a card why the aura moved, we should not
have computed it.**

That constrains model complexity to what is explicable, which sounds like a
limitation and is actually the product. It is the same commitment as public
arithmetic in `atproto.md`, applied to the private half. A model whose reasoning
can be printed on a card is a model that cannot quietly become surveillance.

## Rails, added to `aura-schema.md`

6. **No device sensors.** No location, motion, screen state, contacts, audio, or
   keystroke dynamics. Weak marginal value for our target, and the most invasive
   category available.
7. **Absence never triggers outreach.** It lowers resolution and nothing else.
8. **Probes are visible and capped at one in five**, and are always good cards.
9. **Explicability is a hard constraint**, not an aspiration. One sentence on a
   card, or it does not ship.

## Open

1. **Diurnal baselines need weeks of data** before they mean anything, and the
   first fortnight will be noise. The honest handling is low resolution, which
   the ink-density mechanic already renders truthfully.
2. **Timezone is required for any diurnal inference** and is a location signal,
   however coarse. Take the browser's IANA zone only, never finer.
3. **Probe selection could be gamed by us** into serving cheap-to-classify cards
   rather than informative ones. Whatever we pick, the selection rule should be
   published with the rest of the arithmetic.
