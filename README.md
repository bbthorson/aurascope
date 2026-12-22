# Aurascope

**aura.scope.cards** — the app you don't open. The *cards* are the background
styles your aura can be painted in.

Aurascope is becoming a native mood app that reads how you are from what is
already on your phone and paints it as your wallpaper: no notifications, nothing
uploaded. See [`docs/app.md`](docs/app.md). That app is in development.

What runs in this repo today is the web side: the landing page, a reading built
from public Bluesky posts, a custom feed ranked by what you ask for, and a
reading room where every post is a card on cotton rag.

## Where the thinking lives

The design work is the load-bearing part of this repo. Read in this order:

| | |
|---|---|
| [`docs/app.md`](docs/app.md) | The native app: the app you don't open (direction) |
| [`docs/model.md`](docs/model.md) | How mood is tracked and painted, with the evidence for each rule (method v0.2, draft; built in `packages/model`, not yet used by the app) |
| [`docs/value-prop.md`](docs/value-prop.md) | What Aurascope is for: everyone's ask, blended into one public signal (draft) |
| [`docs/archive/rebuild.md`](docs/archive/rebuild.md) | Archive: what was torn out and why |
| [`docs/client-first.md`](docs/client-first.md) | Why a client ships before a network; the two-axis layout |
| [`docs/onboarding.md`](docs/onboarding.md) | The first ten minutes, and what they may not do |
| [`docs/aura-schema.md`](docs/aura-schema.md) | The aura as a **demand** signal, not a profile |
| [`docs/phenotyping.md`](docs/phenotyping.md) | How deep to go, and where to stop |
| [`docs/social.md`](docs/social.md) | Follow graph, resolution, the rising-sign labeler |
| [`docs/atproto.md`](docs/atproto.md) | Where the protocol is real leverage |
| [`docs/texture.md`](docs/texture.md) | Texture rules; what was declined |
| [`docs/brand.md`](docs/brand.md) | How the identity is packaged |
| [`docs/feeds.md`](docs/feeds.md) | Columns as feeds, and the tension in that |

Two interactive reference renders: [study 01 — the card stock](docs/archive/interface-study-01.html)
and [study 02 — the table](docs/archive/interface-study-02.html). Open them in a browser.

## Stack

- **Vite + React** SPA on **Cloudflare Workers Assets**
- **Hono** worker for the feed generator XRPC and `.well-known`
- **AT Protocol** — the user's own PDS is the database; no app-owned user store
- **`@aurascope/brand`** — the visual identity as an importable package

Four surfaces, four paths — `/` shows what Aurascope is (a wallpaper that shows
how your days are going, steady against busy), then paints one for you from a
single tap on how you are right now, with a birth chart as an optional extra;
`/week` paints how tense your own Bluesky feed has been (sign-in, read on
the device); `/read` is the Bluesky reading; `/table` is the reading room and
needs no handle. The Bluesky surfaces are still on the paper identity, and reachable from
the front page's last step.

```
src/
  client/              the SPA
    components/        one file per surface or piece of one (Home, Onboarding, Table, …)
    hooks/  lib/       routing, feed loading, the reading, sign-in, birthplaces, wallpaper
    styles/            arrangement only — app.css (layout, the table),
                       controls.css, home.css (/), flow.css (/read)
  worker/              Hono: XRPC, did:web, sign-in (@bbthorson/atproto-cf-auth,
    routes/  lib/      D1 sessions), image relay
  shared/              code both sides use
    aura/              the aura model — need, observe, figure, saturation, ask,
                       the three-timescale model (model, simulate), and the
                       sign palette
    bluesky/           appview types, mapping, the sign feeds
    feed-builder.ts    astrology-utils.ts, zodiac-vectors.ts, constants.ts, …
packages/
  model/               @aurascope/model — how mood is tracked (docs/model.md). Pure,
                       for the web and native apps; the front page paints from it
  brand/               @aurascope/brand — tokens (paper and the canvas surface),
                       primitives, controls, the mood palette, and the cards
                       that paint an aura (Classical, Ambient wave)
lexicons/              cards.scope.aura.* — our AT Protocol record schemas
docs/                  the design record (table above)
```

The legacy `vibeVector` record is still read by the feed generator until `need` replaces it; `docs/aura-schema.md` covers the move.

## The design system

Every visual value comes from **`@aurascope/brand`** — colours, the type and
spacing scales, the controls. The app's stylesheets only arrange what the brand
provides. Two rules are worth knowing before touching CSS:

- **No literal values in app CSS.** Colours are tokens; font sizes are
  `var(--text-*)`; on-grid spacing is `var(--space-*)`. If the size you need
  isn't on the scale, add a step to `packages/brand/src/css/tokens.css`.
- **Controls are material, so they live in the brand.** A new button or field
  variant that isn't specific to one surface goes in `paper.css`.

Both are enforced by tests (`npm test`), not review. The reasoning is in
[`docs/brand.md`](docs/brand.md); the API is in
[`packages/brand/README.md`](packages/brand/README.md).

## Run it

```bash
npm install
npm run dev        # SPA + worker on one origin
npm test           # all tests, including the design-system checks
npm run typecheck
npm run preview    # build, then serve through wrangler
```

## Deploy

The Worker serves the SPA from Workers Assets and handles `/xrpc/*`,
`/.well-known/did.json`, `/client-metadata.json` and the image relay itself.

```bash
npm run deploy     # vite build, then wrangler deploy
```

**The custom domain is not optional.** `SERVICE_DID` is
`did:web:aura.scope.cards`, which resolves by fetching
`https://aura.scope.cards/.well-known/did.json`. On a `workers.dev` subdomain
the feed generator is unresolvable and the OAuth client metadata points at an
origin that isn't serving it. Add the zone to the account, then uncomment
`routes` in `wrangler.jsonc`.

One binding beyond that: `RATE_LIMIT`, the KV namespace the reading endpoint
counts anonymous callers in. It is configured in `wrangler.jsonc` and needs
nothing further here. Deploying from a **fork or another account** needs its own
namespace, since the id in that file is a resource in this one:

```bash
wrangler kv namespace create RATE_LIMIT
```

Sign-in adds a D1 database (`DB`, provisioned on deploy) and one secret, the
key that seals sessions — 32 or more random characters, and changing it signs
everyone out:

```bash
wrangler secret put SESSION_SECRET
```

For local development put the same in `.dev.vars` (`SESSION_SECRET=…`), or the
session endpoints throw. There is still no build-time environment.

### What is live, and what is not

| | |
|---|---|
| SPA on Workers Assets | ✅ |
| The front page — paint your aura from your chart and your mood, then the app | ✅ at `/`, on the canvas surface |
| Sun, moon and rising from a birth date, time and place | ✅ real ephemeris; birthplace timezone from Open-Meteo's geocoder |
| Choosing a card (background style): Classical, Ambient wave or Watercolour | ✅ the same reading in each |
| Saving your painted aura as a phone wallpaper | ✅ a PNG the size of your phone’s screen, painted in the browser, in your card |
| Onboarding: handle → reading → two dials → the ask | ✅ at `/read`, declared beats observed |
| The aura mark — the ranking printed as overprinted halftone plates | ✅ on the reading, the dials and the ask |
| `app.bsky.feed.describeFeedGenerator` | ✅ |
| `app.bsky.feed.getFeedSkeleton` | ✅ serves the 12 sign feeds, and they end |
| `GET /api/reading?actor=` | ✅ unauthenticated, heuristics only, stores nothing |
| `my-aura` ranked from `cards.scope.aura.need` | ✅ via the join in `src/shared/aura/supply-demand.ts` |
| `did:web` document, OAuth client metadata | ✅ |
| Image relay for halftoning | ✅ allowlisted to the Bluesky CDNs |
| Reading real Bluesky data | ✅ unauthenticated, public appview |
| Signing in, and publishing the tuned `need` | ✅ server-side sign-in (`SESSION_SECRET` + D1), writing `cards.scope.aura.need` to user PDS |
| Pinning `my-aura` and broadcasting asks to mutuals | ✅ 1-click deep links to Bluesky feed generator and compose intent |
| Sign feeds visible **inside Bluesky** | ❌ needs the `app.bsky.feed.generator` records published |
| Sorting a finite hand of real cards | ❌ the calibration step; `docs/onboarding.md` open #3 |
| Keep / Inscribe / Return | ❌ the metrics model is specified, not built |
| Settling, Jetstream, the labeler | ❌ no KV, D1 or Queues bound yet |

So: deployable and genuinely useful as an intentional demand client and reading room. Not yet an automatic labeler network.

> **Not verified against the live API.** The environment this was built in
> blocks every ATProto host, so the read path was verified end-to-end against
> lexicon-shaped fixtures at the fetch boundary rather than against
> `public.api.bsky.app` itself. The first real request is unproven.

## Two ideas worth knowing before reading the code

**The aura is a request, not a profile.** `cards.scope.aura.need` says what
someone is asking the network to send them — never what they are feeling.
Estimated affect stays on the device and has no lexicon on purpose. See
[`docs/aura-schema.md`](docs/aura-schema.md).

**The plate runs dry.** There is no card limit. Read as many as you like and the
ink thins as you go, faster if you are reading shallowly — because shallow reads
genuinely are worse data. Read slowly and the plate stays wet however many cards
you get through. Volume is not what's discouraged; shallowness is.
See [`src/shared/aura/saturation.ts`](src/shared/aura/saturation.ts).
