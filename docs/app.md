# The app you don't open

**Status: direction agreed, details open.** Aurascope's first product is a native
mood app that reads how you are from signals already on your phone, explains
its reasoning, and changes small things around you. It does all of this
through surfaces you already glance at, never through notifications. The web
app becomes its companion (landing page, feed server, network reading).

This builds on [`value-prop.md`](value-prop.md): stated, user-controlled signals
instead of the ones platforms infer privately and use against you.

## Positioning

Every competitor wants you inside its app. Aurascope wants to stay out of your
way.

| Neighbour | Examples | What they miss |
|---|---|---|
| Mood journals | Daylio, How We Feel | You do all the logging, and nothing acts on it |
| Wearable readiness | Oura, Whoop, Apple Vitals | Clinical; ignores what you consume |
| Digital wellbeing | Screen Time, Opal, one sec | Counts minutes and polices you |
| Astrology | Co-Star, The Pattern | No grounding in your actual life |

**Lead:** the app you don't open. Your lock screen, wallpaper and widgets *are*
the product.

**Proof:**
- **Astrology you can audit.** A voice with personality, with the science one
  tap away.
- **Private by architecture.** Everything is read and written on the phone. That
  is a provable claim, not a policy.
- **Care about what you consume, not how long.** Suggestions, never scolding.

**Long game:** your mood can count. Opt in, and your declared state helps steer
your feeds and the network ([`value-prop.md`](value-prop.md)).

## The reading: three horizons

Each card is measured against the one after it, so every reading is "compared
with your own usual", never with anyone else.

| Card | Horizon | Driven by | Updates | Compared with |
|---|---|---|---|---|
| **Now** | the last few hours | last night's sleep, this morning's resting heart rate and HRV, movement so far, today's calendar | hourly | this week |
| **This week** | rolling 7 days | sleep debt, activity trend, calendar load, HRV trend | daily | this season |
| **This season** | rolling ~3 months | long-run averages | weekly | itself: the baseline |

**Cold start.** Now works on day one from last night's sleep and today's calendar.
This week fills in over a few days. This season says "still learning you" until
it has enough history.

The cards are the in-app, readable version. The wallpaper shows the same three
horizons without words: Now is the centre of the orb, and the weeks and season
are its field, read outward (see [The orb](#the-orb)).

## Ambient only

**No notifications.** Everything reaches the person through surfaces they
already look at:

- **The wallpaper is the aura:** the orb, painted (see [The orb](#the-orb)).
- **The lock screen widget carries one suggestion.** "Quiet hour at 12:45."
  This replaces a notification: you see it when you pick up the phone anyway.
- **StandBy and the Watch** for night and wrist.

Design rules for these surfaces:

- **Readable in a one-second glance, without words.**
- **Readable by you, not by bystanders.** The aura is abstract on purpose; a
  phone on a table should show a nice wallpaper, not "running low". Words
  that say how you are live behind Face ID.
- **Meaning in form as well as colour,** for colour-blind users and night mode.
- **Changes over hours, not minutes.** Fast enough to trust, slow enough not to
  be noise.

Mockups: the "Aurascope home page directions" canvas, row "The app you don't
open". The wallpaper in those frames predates the orb below.

## The orb

The aura is a painting: a burst of paint from a centre, on primed canvas. It is
the whole reading in one image, readable at a glance once learned and
meaningless to a bystander.

### What it encodes

| Part | Means |
|---|---|
| **The centre** | You, now. Its colour is the current mood. Its **size is reactivity**: with little history every small change swings the reading, so a new user has a big centre; it settles small as history builds. |
| **The field** | Your history. **Distance from the centre is time**: recent days paint close in, older days further out, the oldest thinner and paler. The field grows outward as history accumulates. |
| **Tilt** | A **mood shift** tips the whole disc into an ellipse, as if seeing a 3D field at an angle, and **churns** the paint: strokes from other days land out of place, so colours mix across the field and into the centre. Aligning settles it again. |

There are no discrete rings. Consistency shows as an even colour across the
outside; a changeable stretch shows as mixed or banded colour exactly where in
time it happened.

**The ideal is a small, solid centre and an even outside.** Small means a settled
baseline; solid means nothing has recently shifted. A big centre means new or
reactive; a centre flecked with other colours means something has moved, which
is the cue to align.

### The mood palette

Built on the **circumplex model of affect** (Russell, 1980): two axes, energy and
pleasantness, which the app already models as `arousal` and `valence`
(`src/shared/aura/need.ts`). Where a mood sits on the wheel picks the pigment;
how far it is from the centre sets the strength, so a mild mood is mostly bare
canvas and a strong one is full pigment.

| Angle | Mood | Pigment | Planet |
|---|---|---|---|
| 0° | Content | Sap green `#6FA65A` | Venus (copper, green in alchemy) |
| 45° | Joyful | Cadmium yellow `#F2C230` | Venus / Mercury |
| 90° | Energised | Cadmium orange `#F08A2E` | Mercury |
| 135° | Tense | Vermilion `#E0452B` | Mars |
| 180° | Upset | Crimson `#B5345A` | Mars |
| 225° | Low | Ultramarine `#3B4FA0` | Saturn |
| 270° | Tired | Grey-violet `#6F6890` | Saturn |
| 315° | Calm | Cerulean `#4FA3C7` | Moon |

0° is pleasant, 90° energetic. Colours between anchors are interpolated, so
neighbouring moods are neighbouring pigments and mix the way the moods do. The
planets name regions of the wheel rather than being a separate system.

The other three axes (novelty, effort, sociability) are candidates for
**texture** rather than colour: effort as paint thickness, novelty as knife
lines. That keeps colour simple and still draws on the whole model.

### How it is painted

- **Primed canvas,** light, with a visible weave. A night version lifts the
  pigments onto a dark ground.
- **Radial strokes,** flicked outward from the centre: heavy where the brush
  lands, tapering as it leaves.
- **Impasto, faked for now:** each stroke has a shadow edge, a body, a lit ridge
  and bristle drag.
- **Knife rays:** long thin scratches from the centre through the field.
- **Deterministic:** the same reading always paints the same picture.

References: gestural abstract painting (sweeping strokes, warm against cool,
white showing through) and palette-knife landscape impasto (thick ridges,
layered paint). The live prototype is the "Painted orb" row of the canvas, with
sliders for history, tilt and pattern.

### Later: heavy, layered paint

Real impasto is achievable, and worth coming back to:

- **Paint thickness as data.** Each stroke deposits colour *and* height into a
  height map. Lighting that height map with a normal-mapping shader gives real
  ridges, troughs and catch-light, not drawn-on highlights. iOS can do this with
  Core Image or Metal; Android with `RuntimeShader`.
- **Layers that accumulate.** Instead of repainting from scratch, each day paints
  on top of the day before, so the canvas literally thickens over time, and old
  paint is covered or pushed outward. The state lives on the device.
- **Cost is not a problem.** The wallpaper re-renders every few hours, not every
  frame, so a heavy render is affordable.

The trade-off: accumulated layers are no longer reproducible from the reading
alone, so the "same reading, same painting" rule becomes "same history, same
painting", and the stored canvas becomes part of the private on-device state.

## Cards

The **cards** in aura.scope.cards are the background styles. A reading is data
(a history of moods, how you are now, how far you have drifted); a card is how
that reading is drawn, chosen the way someone would choose a watch face.

**Every card encodes the same things**: the centre is you now, sized by
reactivity; the field is your history, read outward; a shift tilts and churns
it. Changing card never changes what the painting says, only its medium.

| Card | Medium | Code |
|---|---|---|
| **Classical** | Oil: radial strokes laid on with a knife, on primed canvas | `paintOrb` in `packages/brand/src/orb.ts` |
| **Ambient wave** | Light: soft, undulating bands layered from the outside in | `paintWaves` in `packages/brand/src/waves.ts` |
| **Watercolour** | Washes of pigment on rough paper; thin where we are unsure, bare where we do not know | `paintWatercolour` in `packages/brand/src/watercolour.ts` |

**Watercolour is the first card on the new model** ([model.md](model.md)). It draws
only from `@aurascope/model`; Classical and Ambient wave still draw from the older
code, so until they move the same check-ins can look different between cards. A
birth chart does not colour it, because a chart is not a mood. `npm run styles`
opens every simulated life in it, and `watercolour.test.ts` measures the paint
against the same lives. A new card should pass both.


Cards are registered in `packages/brand/src/cards.ts`; each is given the same
options and shares `prepareCanvas()` for size, stock, palette and seeding. A new
card is one painter and one line in the registry. Candidates: halftone print (the original paper identity), ink, stained glass.

The front page asks for a card after it explains the painting, and the saved
wallpaper is painted in it.

## What it changes

Suggestions, offered on the ambient surfaces and taken with a tap:

- **A quieter hour.** Mute notifications before a run of meetings.
- **A softer feed.** If you have shared your state, your Bluesky feed shifts.
- **What to consume.** "Something slow, or nothing" on a tired evening, instead
  of a screen-time warning.
- **The wallpaper itself,** which is the most constant suggestion of all.

## The aurascope, and the witchiness dial

The written reading is produced **on the device**, by the platform's own model
(Apple's Foundation Models framework, Gemini Nano on Android), so nothing about
how someone is goes to a server to get a horoscope.

The person sets **how witchy** the writing is, from plain ("You slept badly and
today is busy") to full mystic ("Saturn presses on a short night").

**The rule: witchiness changes the writing, never the numbers.** Every card has
two layers:

- **The reading,** in the chosen voice.
- **How we know,** one tap away and always plain: the inputs, how each moved
  the reading, how confident it is, and, where it exists, the research behind
  it.

If the mystic layer ever changes what the science says, "astrology you can
audit" is gone.

## Sharing with the network

Off by default. When a person agrees with a shift in their reading, they can
**declare** it: post the change, like setting a status. Only what they choose to
say is published, never what the model inferred and never health numbers.

- **Now** is shareable.
- **This week** may be.
- **This season** stays private by default; it is the closest thing to a
  personality profile.

This reopens the rule in [`aura-schema.md`](aura-schema.md) that estimated
affect never leaves the device. Inference still never does. Declared states
would. That change needs its own write-up before any lexicon work: what the
record holds, how coarse it is, how it decays, and that every update is public
history on the firehose.

## Platform limits

| Idea | iOS | Android |
|---|---|---|
| Set the wallpaper | Not directly. A Shortcuts automation ("Set Wallpaper") can, with an image the app provides. | Yes, directly. |
| Lock and home screen widgets | Yes. Lock screen widgets are drawn tinted by the system, so colour is lost there. | Yes. |
| StandBy | Two widgets side by side. | Not applicable. |
| Mute notifications for a while | Not directly. Offered as a Shortcuts action. | Yes, with the Do Not Disturb permission. |
| Limit chosen apps for a while | Yes, through the Screen Time API with permission. | Possible through usage-access permissions. |
| Sleep, heart rate, HRV, movement | HealthKit, with permission. | Health Connect, with permission. |
| Calendar | Yes, with permission. | Yes, with permission. |
| Screen-time data | Not readable; only Apple's own reports can be shown. | Yes, with usage access. |
| On-device writing model | Foundation Models framework. | Gemini Nano, on supported phones. |

**Health data rules.** Apple forbids using HealthKit data for advertising and
restricts sharing it. Declared states, not health values, are what may leave the
phone, and never automatically.

**No medical claims.** Sensor-based mood is a noisy estimate. The reading says
what it thinks and why, and must never read as a diagnosis.

## The monthly postcard

A paid extra: each month, your orb printed on a postcard and mailed to you, or
to someone you choose. It is the physical twin of the app you don't open, and it
costs real money to make, so paying for it makes sense to people.

- **Front:** the month's painting, edge to edge, with the month's name.
- **Back:** the month's aurascope in the person's chosen voice, a small facts
  line (shifts, how settled the centre is), and the address.
- **Privacy:** the painting and text are made on the phone and uploaded only when
  a card is ordered; the address goes only to the print partner. The card never
  carries health details, so the back stays impressionistic.
- **Production:** print-and-mail services with APIs (for example Lob or Prodigi)
  mean no print operation of our own.

Mockup: the "monthly postcard" row of the canvas.

## Measuring it

An app that works will be opened rarely, so opens are the wrong number. Measure
outcomes: did sleep improve, did the person say they felt better. That rules out
an ads model and points to a subscription.

## The front page

The web front page is the app's first experience, not a brochure. It shows the
idea first, then makes it the visitor's own.

1. **The idea.** An orb and one sentence: a wallpaper that shows how your days
   are going. A toggle flips between *steady days* (one calm colour) and *busy
   days* (colours layered at different depths), both painted by the same model
   the app runs (`docs/model.md`, `src/shared/aura/simulate.ts`).
2. **How are you right now?** One tap, painted as the centre of a new wallpaper.
   A new person gets a big, soft centre, because nothing is known yet. The tap
   is kept on the device, once a day (a second tap the same day replaces the
   first), and nowhere else.
3. **Your birth chart (optional).** Birthday, then birth time and place, give a
   personal starting palette (sun, moon, rising). Both steps skip. Real days
   paint over the chart.
4. **Choose a style,** the card the wallpaper is painted in.
5. **Take it with you:** what the app will do, saving the painting as a phone
   wallpaper today, and secondary links to the Bluesky pages. A waiting list for
   the iPhone app is built but held back until there is a privacy page (it is
   in commit `334bd0a`).

**How we know.** A one-tap panel on the last screen, and on a returning visit,
says in plain sentences why the wallpaper looks as it does: the middle is
today's answer, the outer paint is the weeks behind it, it tips because today
sits away from your usual, the colours scatter because answers have jumped
about (`src/client/lib/explain.ts`). It uses the same functions that paint the
picture, so what is said cannot drift from what is drawn, and it ends by
saying it only repeats what you told it and is never a diagnosis.

**Coming back.** A returning visitor skips straight to "How are you today?"
and sees the wallpaper their check-ins have built: the centre is today, the
field is the weeks behind it, tilt is how far today sits from their usual, and
churn is how much their answers jump between visits
(`src/shared/aura/checkins.ts`). A gap in visits is not a mood: the earlier
colour carries across it. "Clear my check-ins" wipes it all.

There is no verdict. The page never tells someone they are off-centre or out of
alignment; the wallpaper's own shape is the message. Signs map onto the mood
wheel by element (`src/shared/aura/sign-palette.ts`); it is a starting palette,
not an astrological standard. Nothing typed is stored; only the place name leaves
the page.

## What it means for this repo

- **A native app** alongside the web app, for example `apps/mobile`. React Native
  with Expo would reuse the team's React and `src/shared/aura`; widgets and the
  wallpaper need some native code either way.
- **Brand tokens move to a format both can read.** Today they live only in CSS
  (`packages/brand/src/css/tokens.css`). A JSON or TS source would generate the
  CSS and the native theme, and the drift tests would cover both.
- **The web app's role** becomes the landing page, the public reading from posts,
  the feed server and the network reading.
- **The home page** becomes the landing page for the app, so it waits on this.

## Open questions

1. **iOS first, or both?** The surfaces differ a lot; Android allows more.
2. **React Native or native Swift and Kotlin?** Shared code against the best
   widget and wallpaper support.
3. **Tuning the orb.** Pace of growth and drift, stroke density, and how much
   a shift churns. The canvas prototype has sliders for this.
4. **Palette accessibility.** Content (green) and tense (vermilion) must also
   differ in lightness, not only hue, for colour-blind users; the strength
   encoding helps but needs checking.
5. **Texture from the other axes.** Whether effort and novelty drive paint
   thickness and knife lines.
6. **The declared-state record.** Its fields, coarseness and decay (see
   "Sharing with the network").
7. **Business model.** Subscription, what is free, and the postcard's price.

## First build step

A small technical spike: an iOS app that reads HealthKit sleep and today's
calendar, renders a real Now card, and paints the orb as a wallpaper image. It
tests the hardest assumption early, which is whether the reading feels right.
