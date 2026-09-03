# Aurascope

**aura.scope.cards** — a quieter way to read the atmosphere. Printed on paper.

A Bluesky client where every post is a physical card on cotton rag. Conversations
run *across* the table; threads run *down* into it. Nothing counts up while you
watch it, and the engagement metrics are priced by what they cost the person
giving them.

## Where the thinking lives

The design work is the load-bearing part of this repo. Read in this order:

| | |
|---|---|
| [`docs/rebuild.md`](docs/rebuild.md) | What was torn out and why; the Cloudflare target |
| [`docs/client-first.md`](docs/client-first.md) | Why a client ships before a network; the two-axis layout |
| [`docs/aura-schema.md`](docs/aura-schema.md) | The aura as a **demand** signal, not a profile |
| [`docs/phenotyping.md`](docs/phenotyping.md) | How deep to go, and where to stop |
| [`docs/social.md`](docs/social.md) | Follow graph, resolution, the rising-sign labeler |
| [`docs/atproto.md`](docs/atproto.md) | Where the protocol is real leverage |
| [`docs/texture.md`](docs/texture.md) | Texture rules; what was declined |
| [`docs/brand.md`](docs/brand.md) | How the identity is packaged |
| [`docs/feeds.md`](docs/feeds.md) | Columns as feeds, and the tension in that |

Two interactive reference renders: [study 01 — the card stock](docs/interface-study-01.html)
and [study 02 — the table](docs/interface-study-02.html). Open them in a browser.

## Stack

- **Vite + React** SPA on **Cloudflare Workers Assets**
- **Hono** worker for the feed generator XRPC and `.well-known`
- **AT Protocol** — the user's own PDS is the database; no app-owned user store
- **`@aurascope/brand`** — the visual identity as an importable package

```
src/
  client/     the SPA
  worker/     Hono: XRPC, did:web, OAuth client metadata
  shared/     code both sides use — feed builder, astrology, the aura model
packages/
  brand/      stock, inks, type, paper primitives, halftone
lexicons/     cards.scope.aura.* — our AT Protocol record schemas
```

## Run it

```bash
npm install
npm run dev        # SPA + worker on one origin
npm test
npm run typecheck
npm run preview    # build, then serve through wrangler
npm run deploy
```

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
