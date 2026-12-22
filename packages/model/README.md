# @aurascope/model

How Aurascope tracks mood, as code. The method, its evidence and its limits are in
[`docs/model.md`](../../docs/model.md). It is a draft, it has not been validated
with real people, and it is not medical.

**Only the Watercolour card uses it so far.** The other cards still paint with `src/shared/aura`.

## Use it

```ts
import { explain, moodPoint, paint, record, suggestHome } from '@aurascope/model';

const checkins = record(saved, { day: '2026-12-22', mood: moodPoint('Calm') });
const painting = paint({ checkins, home }, '2026-12-22');
const why = explain({ checkins, home }, '2026-12-22');
```

- `paint` returns what to draw: a mood and a confidence for each of 91 days, a
  roughness for each of 13 weeks, and a tilt. It does no drawing.
- `null` means unknown. Draw it as bare canvas, never as neutral or smooth.
- `suggestHome`, `suggestNewHome` and `buildReference` only suggest. Ask the person,
  store the answer, and pass it back in.

## Rules

- **Pure.** No DOM, network, storage, clock or time zone, so it runs the same in a
  browser and on a phone. The app says what day it is.
- **All constants are in `src/constants.ts`.** Changing one, or a formula, means a
  new `METHOD_VERSION` and an entry in `docs/model.md`.
- **`src/lives.test.ts` is the specification**: seven simulated lives and what each
  must look like. If one fails, fix the method, not the test.
