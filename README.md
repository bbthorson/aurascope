# Aurascope

**aura.scope.cards**: the app you don't open.

Aurascope is a wallpaper that shows how your days are going. You say how you are
with one tap; it paints that at the centre, with the weeks behind it spreading out
to the edge of the screen. No notifications, and check-ins never leave your device.
The *cards* are the styles it can be painted in.

This repo is the web version. A native app comes later, because sleep and heart data
and updating the wallpaper by itself both need one.

## Read first

| | |
|---|---|
| [`docs/app.md`](docs/app.md) | What the product is and where it is going |
| [`docs/model.md`](docs/model.md) | How mood is tracked and painted, with the evidence for each rule (draft) |
| [`docs/brand.md`](docs/brand.md) | The look, and the rules that hold it |
| [`docs/archive/`](docs/archive/README.md) | Notes from the earlier Bluesky reader, and where its code is |

## Where things are

```
packages/
  model/        @aurascope/model: check-ins in, a painting's data out. Pure, no drawing
  brand/        @aurascope/brand: colours, controls, and the cards that draw a painting
src/
  client/       the front page
    components/   Home (the steps) and Orb (the canvas)
    lib/          check-ins on this device, birth chart, saving the wallpaper
    styles/       where things sit; what they are made of is the brand's
  worker/       serves the page
    auth.ts       Bluesky sign-in. Works, but nothing uses it yet
    feeds/        the Bluesky feed server
lexicons/       the AT Protocol record the feed server reads
```

How a tap becomes a wallpaper: `client/lib/checkins.ts` keeps it,
`client/lib/taps.ts` hands it to the model, the model returns a `Painting`, and a
card draws it.

## Run it

```bash
npm install
```

```bash
npm run dev
```

| | |
|---|---|
| `npm test` | All tests, including the simulated lives and the design rules |
| `npm run typecheck` | Types |
| `npm run styles` | Every card painting every simulated life, side by side |
| `npm run preview` | Build, then serve as in production |

## What works today

| | |
|---|---|
| One tap a day, kept on this device, painted into a wallpaper | Yes |
| Three cards: Classical, Ambient wave, Watercolour | Yes |
| Saving it as an image the size of your phone's screen | Yes |
| "How we know": why it looks the way it does, in plain sentences | Yes |
| A birth chart as an optional starting palette | Yes |
| Setting your "usual", so the painting can tilt | Not yet |
| Sleep, heart and calendar signals | Not yet; needs the native app |

## Bluesky

Two parts of the earlier reader remain, both on the server.

- **Feeds** (`src/worker/feeds`): twelve sign feeds, and `my-aura`, ranked by the
  `cards.scope.aura.need` record someone has published. Nothing in the app publishes
  one any more, so without one `my-aura` ranks every kind of post equally. The feeds
  end after 90 posts on purpose.
- **Sign-in** (`src/worker/auth.ts`): asks only who someone is. Anything that comes
  back should request exactly the access it needs, and no more.

## Deploy

```bash
npm run deploy
```

- **The custom domain is not optional.** The feed server's identity is
  `did:web:aura.scope.cards`, found at
  `https://aura.scope.cards/.well-known/did.json`. Add the zone to the account, then
  uncomment `routes` in `wrangler.jsonc`.
- **Sign-in needs** the D1 database in `wrangler.jsonc` and one secret of 32 or more
  random characters. Changing it signs everyone out. A fork needs its own database.

```bash
wrangler secret put SESSION_SECRET
```

For local sign-in, put the same line in `.dev.vars` (`SESSION_SECRET=…`).
