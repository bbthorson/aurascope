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

## Ambient only

**No notifications.** Everything reaches the person through surfaces they
already look at:

- **The wallpaper is the aura.** The three horizons as one image:
  - **Season:** the background halo. Changes slowly.
  - **This week:** the ring. Thin and broken when stretched; full and even when
    steady.
  - **Now:** the centre. Small and cool when low; large and warm when bright.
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
open".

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

## Measuring it

An app that works will be opened rarely, so opens are the wrong number. Measure
outcomes: did sleep improve, did the person say they felt better. That rules out
an ads model and points to a subscription.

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
3. **The visual system for the aura.** The mockups prove the encoding; the look
   needs work.
4. **The planets.** Where the planet layer appears: the ring's colour, the
   season card, the aurascope's language, or all three.
5. **The declared-state record.** Its fields, coarseness and decay (see
   "Sharing with the network").
6. **Business model.** Subscription, and what is free.

## First build step

A small technical spike: an iOS app that reads HealthKit sleep and today's
calendar, renders a real Now card, and draws it as a wallpaper image. It tests
the hardest assumption early, which is whether the reading feels right.
