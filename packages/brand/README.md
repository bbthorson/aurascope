# @aurascope/brand

Aurascope's look, and the cards (background styles) that paint an aura. Why it is
shaped this way is in [`docs/brand.md`](../../docs/brand.md).

## Use it

```ts
import '@aurascope/brand/css';
import { cardById } from '@aurascope/brand';
import { paint } from '@aurascope/model';

cardById('watercolour').paint(canvas, paint(history, '2026-12-22'));
```

Take less if you want less: `css/tokens.css` is just the custom properties,
`css/base.css` the page and controls, `css/fonts.css` the Google Fonts import.

To see every card painting every simulated life:

```bash
npm run styles
```

## What's in it

| | |
|---|---|
| `css/tokens.css` | Day and night colours, the mood palette, type and spacing scales |
| `css/base.css`   | The page, headings, and the controls: `.btn`, `.btn--go`, `.linkish`, `.field` |
| `tokens.ts`      | `token()`, `currentStock()`, `onStockChange()` |
| `cards.ts`       | `CARDS`, `cardById()`: the styles a painting can be drawn in |
| `field.ts`       | What every card shares: the layout that fits time to the screen's shape, and how confidence and roughness are read |
| `orb.ts`         | `paintOrb()`, the Classical card; `prepareCanvas()`; the mood colours (`MOODS`, `moodColor`, `moodAt`, `pigmentName`) |
| `waves.ts`       | `paintWaves()`, the Ambient wave card |
| `watercolour.ts` | `paintWatercolour()`, the Watercolour card |

To add a card: write one painter, add a line to `cards.ts` and a line to
`cards.test.ts`. Its tests hold it to the same meaning as the others.
