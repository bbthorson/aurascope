import { describe, expect, it } from 'vitest';
import { nearestMood } from '@aurascope/model';
import { MOODS } from '@aurascope/brand';
import { explainTaps, paintTaps, paintWeeks } from './taps';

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

describe('weeks that are not check-ins', () => {
  const weeks = [{ angle: 45, strength: 0.8 }, { angle: 180, strength: 0.7 }];
  const now = { angle: 315, strength: 0.85 };

  it('put today in the middle and the weeks behind it, unsure where told to be', () => {
    const p = paintWeeks(weeks, TODAY, { history: 28, now, confidence: 0.5 });
    expect(nearestMood(p.days[0].mood!)).toBe('Calm');
    expect(nearestMood(p.days[1].mood!)).toBe('Joyful');
    expect(nearestMood(p.days[7].mood!)).toBe('Upset');
    expect([p.days[0].confidence, p.days[1].confidence]).toEqual([1, 0.5]);
  });

  it('never repeat to fill the space', () => {
    const p = paintWeeks(weeks, TODAY, { history: 90, now });
    expect(p.days[13].mood).not.toBeNull();
    expect(p.days[14].mood).toBeNull();
    expect(paintWeeks([], TODAY, { history: 0, now }).days[1].mood).toBeNull();
  });
});
