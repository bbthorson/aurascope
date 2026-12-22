import { describe, expect, it } from 'vitest';
import { nearestMood } from '@aurascope/model';
import { MOODS } from '@aurascope/brand';
import { explainTaps, paintTaps } from './taps';

const TODAY = '2026-12-22';

describe('saved check-ins in the new model', () => {
  it('keep the mood that was tapped', () => {
    for (const m of MOODS) {
      const p = paintTaps([{ day: TODAY, angle: m.angle }], TODAY);
      expect(nearestMood(p.days[0].mood!)).toBe(m.name);
      expect(p.days[1].mood).toBeNull();
    }
  });

  it('skip a damaged day instead of failing', () => {
    const p = paintTaps([{ day: '2026-02-31', angle: 90 }, { day: TODAY, angle: 0 }], TODAY);
    expect(p.days[0].mood).not.toBeNull();
    expect(p.days[90].mood).toBeNull();
  });

  it('are explained only once there are some', () => {
    expect(explainTaps([], TODAY)).toEqual([]);
    expect(explainTaps([{ day: TODAY, angle: MOODS[0].angle }], TODAY)[0]).toContain(MOODS[0].name);
  });
});
