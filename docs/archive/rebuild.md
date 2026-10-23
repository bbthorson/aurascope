# Aurascope — rebuild direction

Supersedes `docs/blueprint.md`. **Status: done.** The teardown and the
Cloudflare skeleton have landed; this file is now the record of what happened
rather than a proposal.

## The thesis that changes

The idea survives: astrology as a legible, non-creepy preference language for
filtering the atmosphere. Everything downstream of it changes.

Three commitments:

1. **Material.** Thick paper, not a mystic void. Rendered grain, deckle edges,
   visible ply, letterpress relief. See `docs/archive/interface-study-01.html`.
2. **Cards.** The card is the atomic unit end to end — a post is a card, a
   reading is a hand, the deck is what you kept. `aura.scope.cards`.
3. **Metrics priced by cost.** Likes are worthless because they are free.
   Every signal we count has to cost the giver something.

### The brand inversion

The current identity is Void Black + neon + glow + blur. Paper and glow are
opposed — you cannot have both. Paper wins. The `--background: 224 10% 10%`
token set, `text-glow`, `card-glow`, `nav-glass` and the particle explosion all
die with it.

Night mode is not the old void. It is **black cotton stock** with blind deboss
and white ink — still paper, lights off.

## What we count

Three public acts, one private measure, one hard rule.

| Act | Replaces | Cost | Public |
|---|---|---|---|
| **Keep** | the like | Five marks a day. No rollover. | yes |
| **Inscribe** | the repost | You must write on the back for a card to travel. | yes |
| **Return** | *nothing* | Coming back to a kept card days later. | yes |

**Dwell** — how long a card stays face up — is measured and never published.
It tunes your own reading and leaves nothing to farm. It is **client-local**, not
a repo record: repo records are world-readable, so publishing dwell would create
the exact attention leaderboard we are trying to avoid. See `docs/atproto.md`.

**Paper doesn't update live.** No count ticks up while you watch it. Every
number on every card is recomputed once overnight and set at 06:00 local. This
removes the variable-reward loop at the root instead of styling around it.

Two consequences worth stating plainly:

- *Keep* is meaningful arithmetic. "Kept by 12" means twelve people each spent a
  fifth of that day's budget. A like count means nothing because the denominator
  is unbounded.
- *Depth* — the one self-facing number — is seconds per card, not cards per day.
  Reading more, faster, makes it **worse**. No streaks, no time-spent trophy,
  nothing rewarding volume.

*Return* is the one nobody else has. It cannot be manufactured in the moment,
which is exactly why it is the strongest number on the card.

## Stack: Cloudflare

Work backwards from what actually needs a server. Almost nothing does — the
user's PDS is already the database.

**Drop Next.js.** It is carrying a marketing site's worth of framework for an
app that is one authenticated SPA plus two XRPC endpoints.

| Today | Becomes |
|---|---|
| Next.js App Router + Firebase App Hosting | Vite SPA on **Workers Assets** |
| API routes / XRPC | **Hono** on a Worker |
| Genkit + `@genkit-ai/google-genai` | **Workers AI** at the edge (or Gemini over `fetch`) |
| `firebase` dep | deleted — zero imports today, it is dead weight |
| ShadCN + 30 Radix packages | ~4 primitives kept; the rest deleted |
| in-memory `rate-limit.ts` | **KV** (survives isolate recycling; today's does not) |
| feed-generator post index | **D1**, fed by a firehose consumer via **Queues** |
| classification cache | **KV**, in front of the existing per-user PDS cache |

Cost shape: Workers free tier covers the SPA and XRPC comfortably; the only real
spend is classification, and the settling rule means it runs on a batch schedule
(**Cron Triggers**) rather than per-request.

## What survives the teardown

Genuinely good work, keep it. (Paths are as they were before the teardown. The
`src/lib/*` modules now live in `src/shared/`, except `atp-oauth.ts`, which is
client-only and lives in `src/client/`.)

- `src/lib/lexicon-client.ts` + `lexicons/cards/scope/aura/*` — the NSIDs are
  already `cards.scope.aura.*`, matching the domain. User data lives in the
  user's own PDS. This is the most valuable thing in the repo.
- `src/lib/astrology-utils.ts` — real ephemeris via `astronomy-engine`, tested.
- the OAuth callback and `client-metadata.json` route (now `/auth/*` via @bbthorson/atproto-cf-auth).
- `src/app/xrpc/*` and `feed-builder.ts` — port to Hono nearly verbatim.
- `src/lib/zodiac-vectors.ts`, `vibe.ts`, `constants.ts` — the vibe vector model.
- The `heuristicScore` single-pass regex work in `feed-manager.ts`.

## What goes

- All 40 `src/components/ui/*` ShadCN files and their Radix deps.
- The dark/glow token set and every `*-glow` / `nav-glass` utility.
- `next-pwa`, `firebase`, `recharts`, `embla-carousel`, `react-day-picker`,
  `react-hook-form` + resolvers, `framer-motion` (paper wants CSS transitions
  and springs, not a 40kb runtime).
- `verification/` (13 PNGs and ad-hoc Playwright scripts), `dev_output.log`,
  `server_*.log`, `test_zod.ts`, `next.config.cjs` (a stale duplicate of
  `next.config.ts`), `generate_icons.py`.
- The 3-tab Aurascope / Feed / Profile IA. Replaced by: **the reading**, **your
  deck**, **the ledger**.
- `use-vibe-interaction.ts` — the like/repost/reply boost model is exactly the
  engagement logic we are replacing.

## What actually landed

Teardown removed ~10k lines: the whole Next.js `src/` tree, 40 ShadCN
components and their Radix dependencies, the dark/glow token set,
`next-pwa`, the dead `firebase` dependency, `framer-motion`, `recharts`,
`embla-carousel`, `react-day-picker`, `react-hook-form`, Genkit, the
`verification/` PNGs and ad-hoc Playwright scripts, `conductor/`, `.jules/`,
stale logs, the duplicate `next.config.cjs`, and the Next-era ESLint config.

Preserved and repointed: the lexicon client, astrology utils (with tests),
ATProto OAuth, feed builder, vibe vectors, constants, the heuristic scorer.

Standing now:

- Vite + React SPA on Workers Assets; Hono worker for XRPC, `did:web` and OAuth
  client metadata. One origin in dev and in production.
- `@aurascope/brand` as a workspace package — see `brand.md`.
- The aura model in `src/shared/aura/`: `need.ts` (demand schema) and
  `saturation.ts` (the plate running dry).
- 20 tests passing, typecheck clean, builds on the current majors.

Two things worth recording from the build:

**The worker was 2,020 kB.** `feed-builder.ts` imported `@atproto/api` for a
single unauthenticated GET. Replaced with `fetch` against the public appview:
**72 kB**. The SDK stays on the client, where the OAuth session needs it.

**The five-card cap is gone.** Replaced by saturation — read as many as you
like, the ink thins as you go, faster if you are reading shallowly. A cap is a
wall that tells you nothing; saturation is the same information as consequence,
which is the posture already settled on for unfollow suggestions in `social.md`.

## Still to build

- ~~Bluesky data fetch~~ — done, unauthenticated against the public appview
- ~~OAuth session~~ — done: the browser OAuth client in
  `src/client/atp-oauth.ts` signs in and writes `cards.scope.aura.need` to the
  reader's own PDS. Still an upgrade only, never a gate on looking.
- Publishing the `app.bsky.feed.generator` records so the sign feeds go live
- D1, Queues, and the 06:00 settling cron — commented in `wrangler.jsonc`,
  added as each lands rather than speculatively. (KV is bound, for
  `RATE_LIMIT` only.)
- Jetstream consumer on `cards.scope.aura.*`
- The labeler

Deployment readiness was audited rather than assumed. Two real problems came out
of it and are fixed: the image relay treated an absent `content-length` as zero,
which passed the size ceiling and then streamed an unbounded body; and the CSP
the old Next config carried had been lost in the teardown and is now back, in
`src/worker/security.ts`, written against what the app genuinely loads.

## Open, in order

1. ~~**The five-card cadence.**~~ Superseded: the cap is gone, replaced by
   saturation (above, and `src/shared/aura/saturation.ts`).
2. ~~**Return needs a surface.**~~ Addressed in `docs/social.md`: aura
   resolution decays, so returning re-inks the plate.
3. ~~**Inscriptions and ATProto.**~~ Settled in `docs/atproto.md`: write both,
   in one `applyWrites` — our lexicon for semantics, a real post for reach.
4. ~~**Cold start.**~~ Settled in `docs/atproto.md`: auras are computable from
   any public repo, so every Bluesky account is already a latent profile.
5. **Keep scarcity is unenforceable client-side.** Anyone can write a sixth mark
   straight to their PDS; only the aggregator can enforce the limit.
