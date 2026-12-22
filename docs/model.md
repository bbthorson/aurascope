# How Aurascope tracks mood

**Method version 0.2, draft.** This is written to be published: anyone should be
able to read it, check it, and disagree with it.

It is **built on published findings, but it is not a validated instrument.** The
parts have research behind them. This combination has not been tested. It is not
medical, it does not diagnose, and it never predicts illness.

The method is implemented in [`packages/model`](../packages/model). **Only the
Watercolour card uses it so far**: see [What the app does today](#what-the-app-does-today).

Each rule carries one of three labels:

- **Research**: a published finding supports it. See [Evidence](#evidence).
- **Our choice**: a design decision. Someone else could reasonably choose differently.
- **Untested**: a number or claim we have not checked, and need to.

## In short

1. You say how you are, with one tap. **What you say is the truth for that day.**
2. Between taps, the colour holds and the paint fades, because we become less sure.
3. Signals such as sleep and heart rate never decide your mood. They only affect
   how rough and how faint the paint is.
4. The painting shows it: distance from the centre is time, colour is how you
   were, roughness is how much you moved around.

## The model

### 1. A mood is a point on a wheel

A mood has two parts: how **pleasant** it is (`v`, −1 to 1) and how **energetic**
it is (`a`, −1 to 1). *(Research: the circumplex model.)*

A tap picks one of eight moods around the wheel, from Content at 0° through
Energised at 90°, Upset at 180° and Tired at 270°. It is stored as a point:

```
c = strength · (cos angle, sin angle)
```

A tap has no strength of its own yet, so all taps use 0.85. *(Our choice.)*

All the arithmetic below is done on points, not angles. Averaging angles goes
wrong when moods sit on opposite sides of the wheel.

### 2. You have a home base

People differ in the state they tend to return to. *(Research: Kuppens 2010.)*
We call that point your **home base**, `h`.

- **You set it.** After 14 taps over at least three weeks we suggest one, the middle
  of your own check-ins, and you accept or change it. *(Our choice.)*
- **It never moves on its own.** If your last four weeks sit somewhere clearly
  different, the app may ask whether your usual has changed. *(Our choice.)*

The second rule matters. If "usual" silently follows you, months of strain
slowly become the new normal and disappear from the picture.

The home base is used for one thing, the painting's tilt. It never changes a colour.

### 3. Between taps, the colour holds

On a day without a tap, the mood `m` is still the last thing you told us. The colour
stays and the paint fades (section 4). *(Our choice.)*

The research suggests a different rule: moods are pulled back towards home, so the
colour should drift there. We tried that first, in version 0.1. It is only right
while the home base is right. In simulation, someone low for six months who tapped
once a week was painted closer to their old usual on more than half of days. The
painting said they were recovering when they had said no such thing.

Holding has a cost too: one bad day followed by silence stays on the painting until
the next tap, getting fainter.

### 4. We say how sure we are

Confidence `q` is 1 on the day of a tap and halves every `C` days after it.

```
q = 0.5^(Δ / C)
```

*(Our choice; `C` starts at 7 days, untested.)*

Low confidence is drawn as thin paint with bare canvas showing. A gap means "we
don't know", never "you were fine" and never "something is wrong". Absence never
triggers a message.

### 5. Unsettledness is measured by jumps

For each week, take pairs of taps in a row that are at most three days apart, and
measure how far the mood jumped:

```
u = √ mean( |cᵢ − cᵢ₋₁|² / Δᵢ ) / 2
```

Using the jump between one check-in and the next is **research** (Jahng 2008),
because it captures both how far moods move and in what order. That paper also
gives versions that correct for uneven gaps. Ours is a simple stand-in until we
have implemented theirs. *(Untested.)*

- **Each week gets its own value,** so one bad day roughens one part of the
  painting, not all of it.
- A week needs at least three pairs. With fewer, its roughness is unknown, and it
  is drawn faint rather than smooth.

**What this does not mean.** Across 15 studies, measures like this added little to
predicting wellbeing beyond people's average mood and its variance (Dejonckheere
2019). So the painting may *show* an unsettled stretch. It must not say that being
unsettled is bad for you.

### 6. Signals add texture, never colour

Each signal is compared with your own reference period, using the median and the
median absolute deviation so one odd night doesn't distort it:

```
z = (x − median) / (1.4826 · MAD)      limited to ±4, positive = more strained
```

The day's **strain** is the weighted mean of its signals. *(Method and weights: our
choice.)*

| Signal | Counts as strain when | Weight |
|---|---|---|
| Heart-rate variability (log) | lower than your usual | 1 |
| Resting heart rate | higher | 1 |
| Sleep | shorter | 1 |
| Calendar | fuller | 0.5 |
| Bluesky feed | tenser | 0 until the scorer is replaced |

The reference period is your first 28 days with data. Like the home base, it is
replaced only when you agree to it, for example after a change in fitness.
*(Our choice.)*

Strain does exactly three things:

1. **Roughness.** Jumps in strain are measured the same way as jumps in mood. Up to
   1.5 counts as ordinary and 3 as fully rough. A week takes whichever is rougher,
   taps or strain. *(Untested: 1.5 is where 99 in 100 steady simulated weeks fall.)*
2. **Faintness.** On a day with no tap and strain more than 2 away from usual,
   confidence is halved. Something may have changed, and we don't know what.
3. **A question.** When strain and your last tap point different ways, the widget
   may show "still feeling calm?". It is never a notification.

**Why not let signals set the mood?** Phone and wearable data *can* carry
information about mood: a study of 943 clinic outpatients found it reasonably
predictive, more so when personalised (Sükei 2021). But that study used location
and app use, which we don't collect, and a trained model whose reasoning could not
be given in one sentence. And you know how you feel better than we do.

## What the painting shows

| Part of the painting | Meaning |
|---|---|
| Distance from the centre | Time: now at the centre, about three months ago at the edge |
| Colour | The mood `m` for that day: what you said, or the last thing you said |
| Strength of colour | How far the mood is from neutral |
| Roughness | How unsettled that week was |
| Thin paint, bare canvas | How unsure we are |
| Tilt | How far now is from your home base, settling as confidence fades |

- **Colour is your actual mood, not a comparison with your usual.** A long low
  stretch stays blue for as long as it lasts.
- **History we don't have is left bare.** Nothing is repeated to fill the edge.
- **Even does not mean good.** A steady low stretch is even too.
- **The centre stays large enough to read,** however long the history.
- **It is private at a glance.** Someone else sees a painting, not a reading.

## Rules that don't bend

1. **What you say wins.** Nothing we infer ever overrides it.
2. **You are only compared with yourself.** There are no norms or percentiles.
3. **One sentence or it doesn't ship.** Every change in the painting can be
   explained plainly: what changed, and compared with what.
4. **Nothing inferred leaves the device.** Neither do check-ins, unless you choose
   to share one.
5. **No streaks, scores, alarms or notifications.**

## Inputs, and where they come from

| Input | Web app | Native app |
|---|---|---|
| Your taps | Yes | Yes |
| Moods you already log in Apple Health (State of Mind) | No | iPhone |
| Sleep, heart rate, heart-rate variability | Not on the device | Apple Health, Health Connect |
| Calendar | Not on the device | Yes, with permission |
| Your Bluesky account | Yes | Yes |
| Updating the wallpaper | Saving an image by hand | Android directly; iPhone through a Shortcuts automation |

**Automatic health data needs a native app.** Health Connect is an on-device store
available only on Android ([FAQ][hc-faq]). Apple Health is read through HealthKit,
which an app has to be [set up for in Xcode][hk], and we found no web route to it.

There is a web route through the cloud: Google's [comparison guide][hc-compare]
points web apps to the Google Health API. We don't plan to use it, because health
data would then pass through servers, which breaks rule 4.

So the web app runs the whole model on taps alone. The native app adds signals.
Both must run the same code, so the same history always gives the same painting.

- **Apple's State of Mind** records how pleasant a feeling was, from −1 to 1, with
  labels ([WWDC24][som]). It has no energy value, so importing it needs a rule for
  placing it on the wheel. *(Open question 3.)*
- **Vendor scores** (Recovery, Readiness) are not used. We can't explain them.
- **Never collected:** location, contacts, audio, keystrokes, screen state, or the
  meaning of what you write.

### Bluesky

Only your own signed-in account, read on your device. What the accounts you follow
posted is what your feed *offered*, not what you saw.

It currently has **no weight in the model.** The scorer matches keywords inside
other words ("party" counts as "art"), so it needs replacing first.

When it returns, it should request only the access it needs. Ordinary AT Protocol
records are public, so moods are not written to them, and we are not publishing a
mood record format.

## Evidence

Checked on PubMed, **from the abstracts only**. The full papers still need reading
before this is published.

| Finding | Used for | Limits | Source |
|---|---|---|---|
| Feelings vary around a personal home base and are pulled back to it | Section 2, and the rule we rejected in section 3 | Frequent check-ins, not one a day | Kuppens et al. 2010, [doi][kuppens] |
| Jumps between successive check-ins capture instability better than overall variance | Section 5 | Shown with clinical groups | Jahng et al. 2008, [doi][jahng] |
| Such measures add little to predicting wellbeing | What we don't claim | | Dejonckheere et al. 2019, [doi][dejonckheere] |
| Heart-rate variability changes under stress | Section 6 | A sign of stress, not of pleasant or unpleasant mood | Kim et al. 2018, [doi][kim] |
| Heart, attention and emotion regulation are linked | Background to section 6 | A theoretical model | Thayer & Lane 2000, [doi][thayer] |
| Losing sleep lowers positive mood and raises anxiety (154 studies) | Section 6 | Mostly shown by experiments that cut sleep; results for negative mood were mixed | Palmer et al. 2024, [doi][palmer] |
| Mood varies with time of day and season | Open question 4 | Judged from the wording of tweets | Golder & Macy 2011, [doi][golder] |
| Phone and wearable data can predict mood | Why signals stay secondary | Outpatients; used location and app use | Sükei et al. 2021, [doi][sukei] |
| People complete about 79% of check-ins in studies | Whether tapping is realistic | Studies averaged 7 days; payment helped | Wrzus & Neubauer 2023, [doi][wrzus] |

**Still to check:** Russell 1980 for the mood wheel, which is not covered by the
searches above.

Sleep regularity (Phillips et al. 2017, [doi][phillips]) was in the earlier draft.
It is left out because the study linked it to grades and body clock timing, not
mood.

## What the app does today

The Watercolour card paints from this method. The front page's other two cards,
Classical and Ambient wave, still paint with the older code in `src/shared/aura`,
and that is what "Today" means below.

| | Today | This method |
|---|---|---|
| Colour | From taps in one path, from strain in another, so yellow can mean "joyful" or "slightly strained" | Taps only |
| Usual | The last 90 days, always moving | A home base and reference period that change only when you agree |
| Between taps | The last colour holds, as strong as ever | Holds and fades |
| Unsettledness | One value for the whole painting | One per week |
| Edge of the painting | 90 days drawn from nine weeks of colour, so recent weeks repeat at the edge | Thirteen weeks, or bare canvas |
| Arithmetic | Averages angles | Averages points |
| Unknown | A large centre | Thin paint |

The strain maths in `src/shared/aura/model.ts` mostly carries over. Its split into
"level" and "disagreement" across three timescales does not: time is already shown
as distance from the centre.

## Validation plan

**1. Simulated people.** These become tests. The method fails if any is wrong.

| Life | Must look |
|---|---|
| New person, one tap | One clear centre, bare canvas around it |
| Steady and content | Even, smooth |
| Steady, then one bad day | Only the centre and its week change |
| Unsettled month | Rough in that month only |
| Low for six months, tapping daily or weekly | Blue throughout, **clearly different from steady and content** |
| Two weeks with no taps | A faint band, not a mood |
| Strained signals, calm taps | Calm colours, rougher texture |

**2. Ourselves.** A few months of real taps, to test sections 3 and 4. Is
the last tap a better guess at the next one than your usual is? If not, holding is the
wrong rule. And does the last tap become a worse guess at the rate `C` says it does?

**3. A small opt-in study.** The same test with other people, plus one question: is
this a fair picture of your month? No claim that it works comes before this, and
the results are published either way.

## Changes to this method

Any change to a formula, weight or constant gets a new version number and an entry
here. Paintings record the version that made them.

- **0.2**: between taps the colour holds instead of easing towards the home base, and
  the tilt fades with confidence.
- **0.1**: first draft of the published method. Replaces the three-timescale draft.

## Open questions

1. **How little tapping is enough?** Weekly taps keep the colours honest, but
   roughness needs several taps close together, and suggesting a home base needs 14.
2. **Should a tap have a strength?** It would say more, and cost a second gesture.
3. **How should Apple's State of Mind map onto the wheel?** It has no energy value.
4. **Does time of day matter?** Morning and evening taps may not be comparable.
5. **Where is it published, and under what licence?** The plan is a public page and
   an open-source package with the simulator.
6. **Sensors and [`phenotyping.md`](phenotyping.md).** That document rules out all
   device sensors. This one allows sleep, heart data and calendar. If this is
   accepted, that rule needs rewriting.

[kuppens]: https://doi.org/10.1037/a0020962
[jahng]: https://doi.org/10.1037/a0014173
[dejonckheere]: https://doi.org/10.1038/s41562-019-0555-0
[kim]: https://doi.org/10.30773/pi.2017.08.17
[thayer]: https://doi.org/10.1016/s0165-0327(00)00338-4
[palmer]: https://doi.org/10.1037/bul0000410
[golder]: https://doi.org/10.1126/science.1202775
[sukei]: https://doi.org/10.2196/24465
[wrzus]: https://doi.org/10.1177/10731911211067538
[phillips]: https://doi.org/10.1038/s41598-017-03171-4
[hc-faq]: https://developer.android.com/guide/health-and-fitness/health-connect/frequently-asked-questions
[hc-compare]: https://developer.android.com/health-and-fitness/health-connect/comparison-guide
[hk]: https://developer.apple.com/documentation/xcode/configuring-healthkit-access
[som]: https://developer.apple.com/videos/play/wwdc2024/10109/
