# The brand, as a package

The identity lives in [`packages/brand`](../packages/brand) as `@aurascope/brand`,
not in the app. Any surface — the client, a marketing page, a docs site, an
embedded card — imports the same object rather than reimplementing it.

```ts
import '@aurascope/brand/css';
import { mountDeckleFilters, halftone, token } from '@aurascope/brand';
```

The package README carries the full API. This file records *why* it is shaped
the way it is.

## CSS is the source of truth for values

`tokens.ts` exports token **names** and a `token()` helper that resolves them at
runtime. It deliberately does not restate the hex values in TypeScript.

A duplicated palette is a palette that drifts — one of the two copies gets
updated and nobody notices for a month. Resolving at runtime also means JS
consumers automatically follow the viewer's stock: `halftone()` reads `--ink`
and therefore prints in white on night stock without being told.

The cost is that `token()` needs a live DOM, so it cannot run at build time. For
this identity that is the right trade, because everything reading a token is
canvas work happening in the browser anyway.

## Two stocks, not two themes

Paper has no dark mode. It has a **night stock**: warm black cotton with blind
deboss and white ink. `currentStock()` returns `'day' | 'night'` rather than
`'light' | 'dark'` so the vocabulary in code matches the vocabulary in the
design, and nobody is tempted to "invert" anything.

Day is a **warm rag** — oat, pulled toward red rather than yellow — and the ink
is warm-black rather than blue-black, so the type belongs to the same material
as the sheet. This replaces the original cool bone, which read as office paper.
The line between a warm rag and an aged sepia prop is drawn, with the specific
tests, in [`texture.md`](texture.md); sepia is still refused.

Both are defined on bare `:root` first, then redefined under
`prefers-color-scheme` and `[data-theme]`, so the un-stamped default state — the
one most viewers are in — always resolves to a complete palette.

## What the package refuses to contain

**Texture assets.** Grain, mottle, deckle and halftone are generated at runtime
from SVG turbulence and canvas. Nothing is downloaded. This is the rule from
[`texture.md`](texture.md), and enforcing it at the package boundary is what
keeps it true: there is nowhere to put a JPEG.

**Layout.** `paper.css` gives you `.sheet`, `.grain`, `.printed`, the sheet
primitives (`.broadsheet`, `.card-sheet`, `.callout`, `.badge`, `.folio`) and
the controls (`.btn`, `.btn--go`, `.linkish`, `.field`). It does not give you
`.rail` or `.card__foot` — those are the app's, in `src/client/styles/`. The
brand describes *material*; the app describes *arrangement*. Keeping the line
there is what lets a marketing page use the identity without inheriting a
client's IA.

A control is material, not arrangement: a button looks the same wherever it is
put. So when the app grows a control that is not specific to one surface — the
inked primary button, the link-button, the text field all started in the app —
it moves into `paper.css`, and the app keeps only where it sits.

## Two identities, one package

The product is moving from paper to **canvas** ([`app.md`](app.md)): primed
canvas, oil paint, Instrument Serif and Geist. Rather than fork the package, the
canvas identity is a **surface**: `.surface-canvas` remaps the same tokens
(ground, stock, inks, rules, shadows, the three type roles) on whatever element
carries it. Everything inside — `.btn`, `.field`, `.linkish`, `.spec`, the
painter — restyles without knowing about it, and its night version follows the
stock exactly as paper's does.

The landing page sits on it; the reading flow and the table are still on paper.
When they move, the surface's values become `:root`'s and the paper values can
go. The tests hold the surface to the same rules as the stocks: its two night
blocks must be identical, and it may only remap tokens the brand already has.

**The mood palette** (`--mood-*`) is the canvas identity's meaning-carrying ink,
as the aura plates are paper's: eight pigments around the circumplex of affect,
read by `paintOrb()` at paint time. Like the plates, they are not for decoration.

## The scale, and what holds it

Type and spacing are scales, not suggestions. `--space-1` … `--space-16` is a
4px grid; the type scale runs `--text-2xs` (9px, stamps) to `--text-display`
(the masthead), with semantic in-between steps — `--text-caption`,
`--text-note`, `--text-lead`, `--text-figure`, `--text-title` — where the
design genuinely uses a size the plain steps miss. A size that is not on the
scale is a size the system does not have: add a step, don't write a pixel value.

Spacing that is optical rather than rhythmic — `12px 16px 11px` on a button, which
sits the caps on the visual centre — stays a literal. It is not a step anyone
should reuse.

The rules are enforced by tests rather than by review:

| Test | Holds |
|---|---|
| `packages/brand/src/tokens.test.ts` | `tokens.ts` names exactly the tokens `tokens.css` defines; the night stock, which CSS forces us to write twice, is written identically both times |
| `src/client/styles/design-system.test.ts` | app CSS has no hex colours, no colour functions outside shadows, no off-scale font sizes, no typefaces but the brand's; every `var(--x)` read is defined somewhere; the web manifest's colours equal `--ground` |

The manifest is the one place a colour is copied — JSON cannot read a token —
and the test is what makes that copy safe.

## The aura mark

An aura on a screen wants to be a glow, and a glow is the one thing this
identity cannot do: glass and light, when everything else is paper and ink. So
`auraHalo()` **prints** it — one halftone screen per plate, each on its own
separation angle, laid over the last and deliberately a little out of register.

Five inks exist for it and for nothing else — `--ink-flame`, `--ink-rose`,
`--riso-blue`, `--ink-slate`, `--ink-ochre`, exported as `AURA_TOKENS`. One per
planet, assigned in [`figure.ts`](../src/shared/aura/figure.ts), which is the
app's business rather than the brand's: the package owns the *colours*, the app
owns which planet gets which. They live under the same rule as the two riso
inks — the colour is the meaning, so none of them is available to decorate with.

Two properties the mark has to keep:

- **It is the ranking, not a picture of it.** The rings are the per-planet
  weights the feed actually sorts by. `figure.ts` stretches them against each
  other so five plates within twelve percent are legible, and says so in the
  legend beside them; it never invents a number.
- **It cannot claim more than the reading does.** `density` is the resolution,
  so a barely-founded aura prints barely there — the same honesty `auraInk()`
  carries for the figure.

Sizes are not the component's business either. Everything is `.aura` plus a
modifier in `app.css`; `AuraMark` measures the box CSS gave it and screens into
that, which is what lets the mark scale on a phone.

## Where saturation renders

`--ink-density` is a token the app sets per-frame from
[`saturation.ts`](../src/shared/aura/saturation.ts). Anything carrying
`.printed` multiplies its opacity by it, so "the plate is running dry" is one
custom property rather than a prop threaded through every component.

Two functions, deliberately separate:

- **`plateInk(saturation)`** → the cards, floored at 0.5. Driven by this
  session's conduct alone.
- **`auraInk(resolution)`** → the aura's own figure, floored at 0.25. Driven by
  how well-founded the aura is.

They were briefly one function, and that was a bug: it printed *other people's
posts* faintly because we did not yet know the reader, which punishes someone
for being new and reads as a rendering fault. Resolution describes our knowledge
of you; it has no business dimming a stranger's writing.

The 0.5 floor on cards is a usability line, not taste. Below it the mono
metadata — handles, tallies, the settling time — stops being readable, and a
signal that destroys legibility has become an obstacle.
