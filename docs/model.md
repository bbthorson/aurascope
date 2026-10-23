# The model

**Status: draft.** The maths behind the wallpaper: what is measured, how it
becomes a position in a 3D space, and how that position is drawn. Builds on
[`app.md`](app.md) (what the wallpaper shows) and extends
[`phenotyping.md`](phenotyping.md) (how deep to go).

**Citations are from memory and unverified.** Each is marked `[verify]` and
must be checked before this doc is relied on or any claim ships.

## The idea

Aurascope keeps a position in a 3D space of colour. The position is how a
person is probably being affected right now, and it drifts as their days do,
like the orientation of a gyroscope. The wallpaper is a 2D view of that space.

- A steady, settled stretch gives one uniform colour.
- A chaotic stretch gives several colours at different depths and strengths.
  The wallpaper is the reminder to decompress. No notification does that job.

The wallpaper is the only guidance. It does not score, scold or diagnose.

## What the three axes are

The axes are **timescales**: short, medium and long. Each one is a single signed
number, how strained or how rested the person is compared with **their own**
long-run baseline.

| Axis | Window | Moves with | Signal families |
|---|---|---|---|
| **Short** | hours to a day | autonomic state | HRV (RMSSD) and resting heart rate against your own morning norm; last night's sleep; today's calendar; recent consumption |
| **Medium** | about a week | rhythm and load | sleep debt and regularity; activity trend; calendar density; the week's consumption and posting hours |
| **Long** | about three months | your baseline | slow drift in resting heart rate, HRV and sleep; seasonal pattern |

Timescale is the structure the field already uses:

- HRV as a marker of regulation and stress: Thayer & Lane on neurovisceral
  integration `[verify]`; Kim et al. 2018 on HRV and stress `[verify]`.
- Sleep regularity as a predictor in its own right: Phillips et al. 2017
  `[verify]`; Monk's Social Rhythm Metric `[verify]`.
- Diurnal and seasonal affect rhythms: Golder & Macy 2011 (already cited in
  `phenotyping.md`).
- Instability as its own quantity, usually the root mean square of successive
  differences (RMSSD): Jahng et al. 2008 `[verify]`.

### What the signals can and cannot say

Sleep, HRV, heart rate and activity track **arousal and recovery** reasonably
well. They predict **valence** (pleasant versus unpleasant) poorly, and the
passive-sensing literature is cautious about effect sizes and about how far
results generalise between people `[verify]`. So:

- The model claims **strain and rest**, never "joyful" or "upset".
- Valence enters only from what the person tells us (see Calibration).
- The eight-mood wheel in `app.md` is therefore a **display palette**, not a
  detected state, until calibration says otherwise. This needs a decision
  (Open question 1).

## The maths

### 1. Each signal against its own baseline

For each signal `x` (log-transformed where skewed, such as HRV), a robust
z-score against the person's own trailing 90 days:

```
z = (x − median₉₀) / (1.4826 · MAD₉₀)
```

Median and MAD, so one bad night does not move the baseline. The sign is
oriented so that **positive means more strained** (higher resting heart rate,
lower HRV, less sleep, a fuller calendar).

### 2. One number per timescale

For timescale `k` (short, medium, long), the axis value is a weighted mean of
the oriented z-scores of the signals in its window:

```
a_k = Σ wᵢ · zᵢ over window k      (fixed, published weights)
```

The weights are fixed and public, not learned per person, so the reasoning can
be printed on a card. The point is **a = (a_short, a_medium, a_long)**.

### 3. Level and disagreement

Split `a` along the diagonal `(1,1,1)/√3`:

- **Level** `L = a · (1,1,1)/√3`: how strained or rested overall. It sets the
  hue and strength.
- **Disagreement** `D = |a − L·(1,1,1)/√3|`: how far the timescales differ
  from each other. A tired day inside a steady month has high `D`. It sets the
  tilt.

This is the gyroscope: the vector's direction relative to the diagonal. A
person whose three scales agree sits on the diagonal and is drawn flat.

### 4. Instability

For each window, `I_k` is the RMSSD of the axis value sampled across that
window: how much it jumps around, not where it sits. It sets how much the paint
churns and how many colours land out of place.

### 5. Uncertainty

`U` falls with the amount and recency of data in each window (a long baseline
needs weeks to mean anything). It sets the size of the centre: a new person
gets a big, soft one, which is honest. Absence raises `U` and does nothing else
(`phenotyping.md`, rail 7).

## What the wallpaper shows

| Quantity | Drawn as |
|---|---|
| Level `L` | hue (cool, rested → warm, strained) and strength |
| Disagreement `D` | tilt of the disc, and colours at different depths |
| Instability `I` | churn: strokes landing out of place |
| Uncertainty `U` | size of the centre |
| Time | distance from the centre, as in `app.md`: short is the centre, medium and long read outward |

**Uniform does not mean good.** A steadily depleted person is uniform too. The
hue carries direction, so a steady, strained person sees a steady warm field.
Uniform and cool is the settled case. The writing around the wallpaper must
never say "uniform is good" on its own.

## Inputs, and where they come from

| Source | Used for | Where it runs |
|---|---|---|
| Apple Health / Health Connect | sleep, HRV, resting heart rate, activity | on the phone |
| Calendar | load | on the phone |
| The signed-in user's own atproto account | consumption (what was in the timeline and what they engaged with); posting hours from timestamps | on the phone |

- **Wearables come through the health store**, not through direct vendor
  integrations. Whoop, Oura and most Garmin and Fitbit devices write there. The
  vendors' own scores (Recovery, Readiness) are not used: they are black
  boxes, and a score we cannot explain on a card does not ship.
- **Only atproto.** Social input is the signed-in user's **own** account, read
  from their repo and timeline. Never other people's accounts. That is the
  consent boundary.
- **Consumption, not authorship.** Timestamps and engagement count. The text of
  what the person writes is not analysed (`phenotyping.md`: understand the
  request deeply, not the person).
- **How consumption is read today** (`src/shared/aura/consumption.ts`, page
  `/week`). The signed-in person's follows are read from the public appview, and
  their recent posts are scored in the browser by the existing keyword
  classifier: a post is tense to the extent its planet offers something loud and
  heavy (`supply-demand.ts`). A day's tension is the mean of its scored posts,
  and a day with fewer than four is dropped, never scored as zero. Until there
  are 90 days to lean on, "usual" is the median of the other days in the window.
  The page needs a sign-in so the account read is provably the person's own.
  It is a rough keyword reading, and the page says so.
- **Likes are not views.** The record shows what was engaged with, not what
  scrolled past. Exposure is an estimate and the card says so.
- **Nothing inferred leaves the phone.** Inference stays on-device; only what
  the person chooses to declare is ever published (`app.md`, "Sharing with the
  network").

## Calibration: the one-tap check

The question "how are you, right now?" does two jobs. It paints the front page,
and in the app it **labels** how this person's signals relate to how they say
they feel. It is the only way to check the model works for them, and the only
honest source of valence.

Ask rarely and at no fixed time, and never make it a streak. Use it to compute
a **within-person** agreement between `L` and the answers. When agreement is
poor, the app says so and softens its claims, instead of painting confidently.

## Limits

- **Baselines take weeks.** The first fortnight is mostly noise, and the
  wallpaper must look uncertain, not wrong.
- **No medical claims.** This is a noisy estimate of strain, not a diagnosis. It
  must never read as one, and it never predicts illness (`phenotyping.md`).
- **Effect sizes are small and vary by person.** The model is a personal
  baseline estimator, not a mood detector.
- **Explicability is a hard constraint.** Each move of the wallpaper must be
  explainable in one sentence on a card: which signal, against what baseline,
  at which timescale.

## Reconciling with `phenotyping.md`

`phenotyping.md` has a rail, "no device sensors", written before the native
app. `app.md` reads HealthKit. The reconciliation proposed here:

- **Allowed:** physiology from the health store (sleep, HRV, heart rate,
  activity) and calendar load.
- **Still out:** location, motion beyond what the health store aggregates,
  screen state, contacts, audio, keystrokes, and the text of what someone
  writes.
- **Kept:** explicability, absence never triggers outreach, and nothing
  inferred leaves the device.

If this is accepted, `phenotyping.md` rail 6 is rewritten to match.

## Validation plan

1. **Simulate first.** A generator of synthetic "calm week", "chaotic week" and
   "depleted but steady month" signals, to tune the mapping to the picture
   before any phone is involved.
2. **Pilot with self-report.** Small group, calibration answers as ground truth,
   within-person agreement as the measure.
3. **Ask the outcome question** from `app.md`: did sleep improve, did the person
   say they felt better. Not opens.

## Open questions

1. **Hue.** Keep the mood wheel as a display palette, or move to a plain
   rested-to-strained scale? The wheel is richer and overclaims; the scale is
   honest and plainer.
2. **Fixed or learned weights.** Fixed weights are explainable. Per-person
   learned weights may fit better. Is explicability worth the fit?
3. **Does consumption get its own axis or fold into the timescales?** This doc
   folds it in.
4. **How many samples make a window trustworthy,** and what `U` looks like at
   each point.
5. **A fourth timescale.** Within-day rhythm (the hour of day) may carry signal
   the three scales miss.
6. **A better consumption score.** The keyword classifier is crude (it matches
   words like "win" and "time"). An on-device model would score tone better,
   at the cost of weight and a harder explanation on a card.
7. **Whether direct Whoop or Oura integration is ever worth it** over the
   health store.
