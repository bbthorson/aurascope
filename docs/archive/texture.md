# Texture brief, assessed

Reacting to the general web-texture guidance. Most of the core practice we
already follow and in one respect exceed. One technique is worth taking and
solves a problem we had not addressed. Three items belong to a different brand.

## Already doing, and going further

- **Site-wide lens layer** via a fixed pseudo-element with `pointer-events: none`
  — `body::before` in both studies.
- **Tiling small noise over heavy bitmaps** — we go a step past this. Our grain,
  mottle and deckle are **generated from SVG turbulence at runtime**: zero assets,
  zero bytes, resolution-independent, and no tile seam to hide.
- **Subtlety first** and **usability over decoration** — the ink/stock contrast
  pairs are token-defined and hold in both stocks.

The brief's asset pipeline advice (HalftonePro, SVGO, optimise the export) is
aimed at shops shipping bitmaps. It does not apply to us, because we ship no
texture assets at all.

## Take: halftone

The one genuinely useful item, and it answers a question we had open: **what
happens to images?**

Bluesky posts carry photographs. A full-colour photo dropped onto cotton rag
looks like a sticker on a letter — it breaks the material fiction instantly, and
it is the single most likely thing to make the whole brand collapse in practice.

Halftone is the answer because it is not a filter, it is **how photographs
actually get onto paper.** Screening a photo does not decorate it; it prints it.

Implemented in `archive/interface-study-02.html`:

- Source sampled for Rec. 601 luma, redrawn as **variable-radius dots**, dot area
  tracking darkness — real halftone, not a fixed dot mask.
- **15° screen angle**, the classic single-screen angle.
- Drawn on canvas at load in the page's **own ink colour**, read from the
  computed style, so it repaints correctly for day and night stock.
- Cell size 7px — the brief is right that ultra-fine grids are expensive, and
  chunky reads better here anyway.

Note we diverge on method: the brief says convert to SVG and optimise. We draw to
canvas at load instead, because our images are user content fetched at runtime —
there is no build step to convert in. Cost is one pass over the pixels, once.

## Leave: everything retro

**Scanlines, CRT, phosphor trails.** A different brand entirely. CRT is *glass
and light*; we are *paper and ink*. The two cannot share a screen without one
of them looking like a mistake. Adopting this would undo the whole direction.

**Animated film grain.** Already declined once. Film flickers because each frame
is a fresh emulsion — the motion is the medium being honest. A sheet's fibre is
fixed, and that permanence is what makes paper read as solid.

**Sepia archival treatment.** Sepia is the *cliché* of old paper and would cheapen
the stock. The brief's own advice against skeuomorphic old-book mimicry argues
against its own sepia suggestion.

*Amended.* The stock was originally a cool, slightly green bone on the grounds
that anything warmer reads as a tea-stained prop. It is now a **warm rag** —
oat, pulled toward red rather than yellow — because the cool version read as
office paper rather than as anything with an atmosphere in it, and an app called
Aurascope printing on it had no warmth anywhere.

The refusal above is unchanged, and the distinction is worth stating precisely,
because it is the whole of what keeps this from being the thing we just declined:

| Warm rag (taken) | Aged sepia (still refused) |
|---|---|
| Warmth is in the pulp — one flat stock colour | Warmth is a *wash* laid over it, heavier at the edges |
| Stays light and low-chroma | Goes yellow-brown and loses value |
| Ink is warm-black, so sheet and type are one material | Cool type on a stained sheet, which is what makes props look like props |
| Nothing is distressed, foxed or vignetted | Damage as decoration |

Every one of those is checkable against `tokens.css` rather than a matter of
taste, which is the point of writing it down here.

## Watercolour and ink bleed: not yet

The brief is right that organic media break up digital rigidity, and right that
they need real art direction and asset production. Reserve for a launch page or
narrative moment. Nothing in the reading loop should depend on hand-made assets
we would have to commission per card.

## One rule to add

Texture is generated, never downloaded. If a texture cannot be produced by
turbulence, gradient or canvas at runtime, it does not ship. This keeps the
payload near zero, keeps everything sharp at any density, and means the look
cannot rot when an asset host goes away.
