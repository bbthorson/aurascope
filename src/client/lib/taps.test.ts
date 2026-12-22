import { describe, expect, it } from 'vitest';
import { addDays, moodPoint, nearestMood } from '@aurascope/model';
import { MOODS } from '@aurascope/brand';
import type { Saved } from './checkins';
import { explainTaps, paintTaps, paintWeeks, suggestUsual } from './taps';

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

describe('asking about their usual', () => {
  const days = (n: number, angle: number, until = 0) =>
    Array.from({ length: n }, (_, i) => ({ day: addDays(TODAY, -(until + n - 1 - i)), angle }));
  const CALM = 315;
  const LOW = 225;
  const saved = (checkins: Saved['checkins'], rest: Partial<Saved> = {}): Saved => ({ checkins, card: 'classical', ...rest });

  it('waits for three weeks of check-ins, then suggests their own', () => {
    expect(suggestUsual(saved(days(10, CALM)), TODAY)).toBeNull();
    expect(suggestUsual(saved(days(30, CALM)), TODAY)?.mood).toBe('Calm');
  });

  it('does not ask again for four weeks, whatever they said', () => {
    const asked = (n: number) => suggestUsual(saved(days(60, CALM), { homeAsked: addDays(TODAY, -n) }), TODAY);
    expect(asked(27)).toBeNull();
    expect(asked(28)?.mood).toBe('Calm');
  });

  it('asks once more only if the last four weeks are somewhere else', () => {
    const home = moodPoint('Calm');
    expect(suggestUsual(saved(days(60, CALM), { home }), TODAY)).toBeNull();
    expect(suggestUsual(saved([...days(30, CALM, 30), ...days(30, LOW)], { home }), TODAY)?.mood).toBe('Low');
  });

  it('tilts the painting away from it and says why, without touching a colour', () => {
    const list = days(30, CALM);
    const flat = paintTaps(list, TODAY);
    const tilted = paintTaps(list, TODAY, moodPoint('Upset'));
    expect([flat.tilt, tilted.tilt > 0.5]).toEqual([0, true]);
    expect(tilted.days).toEqual(flat.days);
    expect(explainTaps(list, TODAY, moodPoint('Upset')).join(' ')).toContain('your usual, Upset');
  });
});
