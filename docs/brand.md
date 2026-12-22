# The look, as a package

The look lives in [`packages/brand`](../packages/brand) as `@aurascope/brand`, not
in the app, so the app, the preview and any later page use the same one. Its
README has the API. This file records why it is shaped the way it is.

## CSS is the source of truth for values

`tokens.css` holds every value. `tokens.ts` exports token **names** and a `token()`
helper that reads them at runtime, and does not repeat the values.

A duplicated palette is a palette that drifts. Reading at runtime also means the
painters follow day and night without being told. The cost is that `token()` needs a
live page, which is fine: everything that calls it is painting a canvas.

The web manifest is the one place a colour is copied, because JSON cannot read a
token. A test keeps that copy equal.

## Day and night

Primed canvas by day, deep blue by night. `currentStock()` returns `'day' | 'night'`.
Night is its own ground, not an inversion: the painters lift the pigments to sit on
it. Day is defined on bare `:root`, then redefined under `prefers-color-scheme` and
`[data-theme]`, so every state has a complete palette.

## Colour that means something

- **The mood palette** (`--mood-*`) is eight pigments around the mood wheel
  ([`app.md`](app.md#the-mood-palette)), read by the cards when they paint. They are
  never used for decoration.
- **The accent** (`--accent`) is for what you can act on: links, focus, and the one
  button that carries a screen forward.
- **The inks** (`--ink` to `--ink-faint`) carry all the text.

## Material here, arrangement in the app

A button looks the same wherever it is put, so what it is made of belongs in
`base.css`. Where it sits belongs in `src/client/styles/`. A new control that is not
specific to one screen goes in the brand.

Texture is generated, never downloaded. The weave, the paper grain and the
brushwork are painted at runtime, so they are sharp at any size.

## What holds it

Type and spacing are scales. A size that is not on the scale is a size the system
does not have: add a step, don't write a pixel value. Optical nudges, such as a
button's `12px`/`11px` padding, stay literal.

| Test | Holds |
|---|---|
| `packages/brand/src/tokens.test.ts` | `tokens.ts` names exactly the tokens `tokens.css` defines; night, which CSS forces us to write twice, is written the same both times |
| `packages/brand/src/cards.test.ts` | Every card shows the same things in the same places ([`app.md`](app.md#cards)) |
| `src/client/styles/design-system.test.ts` | App CSS has no hex colours, no off-scale type, no foreign typefaces; every `var(--x)` is defined; the manifest matches `--ground` |

The earlier paper look is in the [archive](archive/README.md).
