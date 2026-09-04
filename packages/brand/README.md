# @aurascope/brand

Aurascope's visual identity, as a package. Stock, inks, type, and the paper
primitives — importable by any surface so the app, a marketing page and a docs
site are unmistakably the same object.

The reference renders live in [`docs/interface-study-01.html`](../../docs/interface-study-01.html)
and [`-02.html`](../../docs/interface-study-02.html). This package is the system
those studies describe.

## Use it

```ts
import '@aurascope/brand/css';                 // fonts + tokens + primitives
import { mountDeckleFilters } from '@aurascope/brand';

mountDeckleFilters(); // once, at startup
```

Take less if you want less:

```ts
import '@aurascope/brand/css/tokens.css';      // just the custom properties
import '@aurascope/brand/css/paper.css';       // primitives (needs tokens)
import '@aurascope/brand/css/fonts.css';       // the Google Fonts import
```

`fonts.css` is separate so a surface that self-hosts the faces can skip it and
still take everything else.

## What's in it

| | |
|---|---|
| `css/tokens.css` | Two stocks (day warm rag, night black cotton), inks, the aura's five plates, relief, ply, lift, type stacks |
| `css/paper.css`  | `.sheet`, `.grain`, `.mottle`, `.printed`, `.letterpress`, `.btn`, the table ground |
| `tokens.ts`      | `token()`, `currentStock()`, `onStockChange()` |
| `deckle.ts`      | `mountDeckleFilters()`, `deckleFilter(i)`, `fibreOffsets(i)` |
| `halftone.ts`    | `halftone(canvas, source)` — real variable-radius screening, one plate at a time |
| `aura.ts`        | `auraHalo(canvas, bands)` — the aura as overprinted screens, not a glow |

## Rules this package enforces

**Texture is generated, never downloaded.** Grain, mottle, deckle and halftone
are produced at runtime from SVG turbulence or canvas. There are no texture
assets here, which is why it stays sharp at any density and cannot rot when an
asset host goes away.

**Two stocks, not two themes.** Day is a warm cotton rag — oat, pulled toward
red rather than yellow, with warm-black ink so the type is the same material as
the sheet. Night is warm black cotton with blind deboss and white ink. Both are
paper. Neither glows, the aura mark included: it is printed as overprinted
halftone screens rather than lit. Warm is not aged — the tests that keep this a
rag rather than a tea-stained prop are in `docs/texture.md`.

**No two sheets are the same paper.** `fibreOffsets(i)` and `deckleFilter(i)`
give each card its own place in the noise and its own torn edge.

**Fluorescent pink is for marks only.** The moment it decorates, it stops
meaning anything.

**Photographs get printed, not filtered.** A full-colour image on cotton rag
reads as a sticker. `halftone()` screens it — dot area tracking real luminance,
drawn in the page's own ink so it follows the stock.
