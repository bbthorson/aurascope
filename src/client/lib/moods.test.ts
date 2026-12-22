import { expect, it } from 'vitest';
import { MOODS as painted } from '@aurascope/brand';
import { MOODS as tracked } from '@aurascope/model';

// The model says what a mood is and the brand gives it a pigment. Neither
// package depends on the other, so this is what keeps them on the same wheel.
it('the model and the brand share one mood wheel', () => {
  expect(painted.map(({ name, angle }) => ({ name, angle }))).toEqual(tracked.map(({ name, angle }) => ({ name, angle })));
});
