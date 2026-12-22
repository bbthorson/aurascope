# Onboarding

What the first ten minutes are for, and what they are forbidden from doing.
Companion to `aura-schema.md` (the demand model), `phenotyping.md` (the rails on
depth) and `client-first.md` (which this file amends — see the end).

Status: **principles settled, steps and interactions still open.** This is the
part we want in front of users before we build the rest of it.

Built so far, at `/` and `/read`: the front page, the handle, the reading, and
the two dials — with the published-record step present and honest about not
being wired. The finite hand (open #3) and the OAuth round trip (open #6) are
not built; the tuning is already persisted on the device against the day the
redirect lands.

## The project, narrowed

Two jobs. Everything else waits.

| | |
|---|---|
| **Read** | Show a person what a healthy engagement pattern looks like **for them**, in the moment — against their own baseline, never a population norm. |
| **Ask** | Let them ask for what would actually help, and broadcast that request to creators who want to be found. |

Aura calculation is the mechanism for both. The first job is the mirror; the
second is the market.

**Deferred, not cancelled:** the full reading client as the primary surface;
Keep / Inscribe / Return as network metrics; the compose assister; the labeler.
All are good and none of them is either job.

**Posture: companion, not replacement.** Aurascope runs alongside whatever
client someone already uses. This is the single largest friction removal
available to us — onboarding never has to argue for a switch, only deliver
something the other client structurally cannot. Becoming the full client later
is a graduation, not a bet we have to place now.

## Seven principles

Each is stated with what it forbids. A principle that rules nothing out decides
nothing, and these exist to settle arguments we have not had yet.

### 1. A reading before a question

Every step returns something before it asks for anything. The first screen
produces a real reading of a real account. The tuning step immediately changes
what the person is looking at.

*Rules out:* welcome carousels, feature tours, a quiz standing between someone
and the payoff, an account wall anywhere ahead of value.

### 2. One input, and it is also the sign-in

The handle. Resolving it is literally the first half of the ATProto OAuth flow
— handle → DID → PDS → authorization server — so the hook and the auth take the
identical input. We never ask twice, and we ask for nothing else.

*Rules out:* email, display name, birth data, or any second identity field as a
gate. Sign-in is never framed as a gate; it is "this needs somewhere to live,"
and the somewhere is the person's own repo.

### 3. Print only what we know, and say how we know it

Resolution is visible from the first frame. A first reading is faint because it
is genuinely provisional, and every move the aura makes carries one printable
sentence explaining it.

*Rules out:* confident first readings, invented precision, percentage-complete
meters, and any claim we cannot explain in a sentence on a card. This is
`phenotyping.md` rail 9 applied at the moment of maximum temptation to seem
impressive.

### 4. Every step is a hand, and the hand ends

Bounded, visibly terminal interactions. The person can always see how many cards
are left.

*Rules out:* infinite swipe, "keep going for a better result," any step of
unknown length, and any onboarding step that gets *better* the more of it you do.

Note on swiping specifically: it is the right gesture and also the gesture of the
products we are arguing against. The line is that **a finite stack you can see
the bottom of is a hand being sorted, not a stream being consumed.** Ten cards,
visibly ten. An endless swipe with a result at some unannounced point is the
arousal ratchet with our typography on it.

### 5. Describe the request, never the person

We say what someone appears to be **asking for**. We never say what they are,
what they feel, or what they are like.

*Rules out:* personality results, "you're a Mars type," anything diagnostic.

This has a real cost and it is chosen deliberately: being told flattering things
about yourself is the most viral mechanic in this category, and we are giving it
up. The shareable artifact has to be **the ask**, not the verdict. That is why
the ask card (below) is load-bearing rather than decorative — it is the
replacement for the thing we refuse to ship.

### 6. Declared beats observed, and you can see it win

The tuning step must be able to contradict what we computed, and the interface
must visibly show the person's answer overriding ours. `aura-schema.md` already
makes `source: declared` first-class; onboarding is where that promise is either
kept or quietly broken.

*Rules out:* silently regressing a declared need back toward observation,
"are you sure?" friction on a stated preference, and treating a declaration as
one more signal to be averaged in.

### 7. Onboarding ends outside the app, and nothing chases them

Success is an artifact in the user's own repo, visible in the client they
already use: a published `need`, a pinned feed, a banner. The reason to come
back is that **the need lapses** — `expiresAt` is already a required field —
not that we sent something.

*Rules out:* measuring onboarding by session length or time-on-table, a
completion screen that says "start scrolling," and push, email or streaks of any
kind. Rail 7 holds: absence lowers resolution and does nothing else.

Two of these carry more weight than the rest. **#5** is what makes this
different from every other product that reads you and tells you about yourself.
**#7** is what makes it a companion rather than a client.

## The shape that falls out

A sketch, not the spec. Steps and interactions are the next piece of work.

**handle → a faint but true reading → tune it → sort a finite hand → publish, and pin the feed**

- **Handle.** The only field. Also the start of sign-in.
- **Reading.** Computed from the public repo. Ghosted, because we barely know
  anything yet, with the sentence saying so.
- **Tune.** Two axes on the first pass, not five — *calming ⟷ charging* and
  *restful ⟷ effortful*. `aura-schema.md` open #2 already leans this way, and
  these two are the pair people can feel the difference of immediately. Keeping
  them apart is what lets someone ask for hard-but-calm, which nothing currently
  serves.
- **The hand.** A finite stack of real cards, sorted. This is the calibration,
  and it replaces the legacy quiz in `vibe.ts` — which is supply-side planet
  vocabulary sitting in a demand-side slot, and should be read once to seed and
  then retired (`aura-schema.md` open #4). It doubles as the EMA instrument
  described in `phenotyping.md`.
- **Publish and pin.** The need record goes to the person's own PDS, and the
  request becomes **a custom feed they can pin in the client they already use.**

That last step is the one that matters most. A need record is an abstraction; a
feed is a thing you see tomorrow morning without opening our app. Making the ask
*operational* is the moment the thesis stops being a claim.

### The ask card

The human-readable rendering of the same record: *"I'm asking for quieter,
harder, stranger things this week."* Shareable, and answerable.

Two things to be deliberate about. First, the obvious comparison is the
anonymous-question genre, and **anonymity is exactly where its harms came from**
— the FTC and the LA District Attorney settled with NGL in 2024 and barred it
from serving minors. Ours is the opposite by construction: replies are ordinary
ATProto posts with real identity attached, and the value we add is the filter,
not the mask.

Second, filtering replies for whether they are "genuine" is a judgment about
people. **Fit to the ask** is a judgment about content, it is the same
supply-demand join we already compute, and it survives being wrong. Sort by how
well a reply answers what was asked. Never score sincerity.

## Costs we are choosing

Written down so nobody rediscovers them later and mistakes them for oversights.

1. **No personality verdict.** Principle 5 costs us the most viral mechanic in
   the category, on purpose.
2. **No re-engagement levers at all.** Rail 7 leaves us with no push, no email,
   no streak. Everything has to be carried by the artifact and by the lapse.
3. **Broadcast has a cold start the reading does not.** One person's need is not
   a signal to any creator; the aggregate is. On day one the honest version is
   atmosphere-level — *the network is asking for quieter, harder things this
   week* — and the individual broadcast only becomes real at volume. Onboarding
   may promise that an ask is **counted**. It may never promise it is answered.

## Amendment to `client-first.md`

That doc sequences the work **client → reading → aura → network**, partly on the
grounds that "if the aura model turns out to be wrong, a good client is still a
good client."

Companion-first inverts it: the aura and the protocol-native artifacts ship
first, the full client last. That is a *bet* on the aura being right where the
original sequencing was a hedge against it being wrong. The trade is deliberate
and should be visible.

The narrower claim that resolves most of the tension: **the table is a reading
room, not a feed.** Everything already built stays and keeps its argument — it
simply is not where anyone spends their hour. This also rescues saturation,
which is faintly self-defeating in a client we want people to stay in, and
straightforwardly honest in a companion: the reading ends, go and live.

## Taking it to users

What each principle predicts, so a session can actually falsify it.

| Principle | If it is right | If it is wrong, we will see |
|---|---|---|
| 1 — reading first | People stay through a step that asks nothing of them | They bounce before the first reading finishes computing |
| 2 — one input | Handle entry feels like arrival, not signup | Hesitation at the field; "why do you need this" |
| 3 — print what we know | Faintness reads as honesty | It reads as a rendering bug, or as the app being broken |
| 4 — the hand ends | People finish the stack | They stop partway, or ask how many are left |
| 5 — request not person | People still want to share the ask card | Flat response; they wanted to be told about themselves |
| 6 — declared wins | People override us and feel ownership | Nobody touches the dials — we guessed too well, or the control is invisible |
| 7 — ends outside | They pin the feed | They pin nothing, and the session was the whole value |

The one to watch hardest is **5**. It is the principle most likely to be right
ethically and wrong commercially, and a user session is the cheapest place to
find that out.

## Open

1. **What can we afford to compute for a stranger?** Step one runs a
   classification on unauthenticated traffic — a cost line and an abuse surface
   at the top of the funnel. Heuristics only until sign-in is the conservative
   answer and also the more honest one, since it prints faint for a real reason.
   Unresolved.
2. **Birth data.** Deliberately left open for testing rather than settled. If it
   ships it is a *deepening* someone opts into after seeing something true, never
   a gate, and it must visibly change something.
3. **The quiz.** Replaced here by sorting a finite hand of real cards. Worth
   testing against an actual questionnaire before we call it: the instinct that a
   good onboarding *changes its interaction mechanism* partway through is right,
   and our flow gets that for free (type → pull → sort), but "for free" is not
   the same as "better."
4. **Saturation on day one.** A curious new reader can hit a dry plate in their
   first session, which reads as punishment rather than signal. The companion
   posture helps and does not fully solve it. Standing open question, to be
   returned to whenever the in-app experience moves.
5. **Looking up someone else.** The handle field is *yours*. If we ever let
   people type a stranger's handle, the line from `social.md` applies verbatim:
   demand is only ever computed for yourself, supply is what is public. A reading
   of what an account **offers** is a claim about content; a reading of what a
   person **needs** is not ours to publish about anyone who has not opted in.
6. **The OAuth round trip will eat the tuning if we let it.** The redirect leaves
   our origin; the tuned aura has to be persisted before the jump and restored on
   return, alongside the sign-in redirect (`lib/auth.ts`). If this breaks, the flow
   destroys its own value at the last step.
7. **The creator side is a second onboarding** and is not designed. It is
   probably much smaller — a page and a query — but it should not be assumed into
   existence.
