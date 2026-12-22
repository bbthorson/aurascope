import { describe, expect, it } from 'vitest';
import { record, type Checkin } from './checkins';
import { DAYS, WEEKS } from './constants';
import { addDays, daysBetween } from './day';
import { explain } from './explain';
import { suggestHome, suggestNewHome } from './home';
import { angleOf, distance, moodPoint, MOODS, nearestMood, type MoodName } from './mood';
import { type History, paint } from './painting';
import { LIVES, simulate } from './simulate';
import { buildReference, type SignalDay, strainOf } from './strain';

const TODAY = '2026-12-22';
const ago = (n: number) => addDays(TODAY, -n);
const tap = (n: number, name: MoodName): Checkin => ({ day: ago(n), mood: moodPoint(name) });
const steadySignals = (from: number, to: number): SignalDay[] =>
  Array.from({ length: from - to + 1 }, (_, i) => ({ day: ago(from - i), sleepHours: 7 + (i % 3) * 0.5, restingHr: 57 + (i % 3) }));

describe('days', () => {
  it('counts across months, leap days and clock changes', () => {
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31);
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });
  it('refuses things that are not days', () => {
    for (const bad of ['2026-02-31', '2026-1-1', '', '2026-12-22T10:00:00Z']) {
      expect(() => daysBetween(bad, TODAY)).toThrow(RangeError);
    }
  });
});

describe('moods', () => {
  it('round-trips every mood through a point', () => {
    for (const m of MOODS) {
      expect(nearestMood(moodPoint(m.name))).toBe(m.name);
      expect(angleOf(moodPoint(m.name)) % 360).toBeCloseTo(m.angle);
    }
  });
});

describe('between taps', () => {
  it('holds the last colour, home base or not', () => {
    for (const home of [undefined, moodPoint('Calm')]) {
      const p = paint({ checkins: [tap(30, 'Tense')], home }, TODAY);
      expect(p.days[0].mood).toEqual(moodPoint('Tense'));
    }
  });
  it('lets the tilt fade with confidence, and has none without a home base', () => {
    const tilt = (n: number) => paint({ checkins: [tap(n, 'Tense')], home: moodPoint('Calm') }, TODAY).tilt;
    expect(tilt(0)).toBeCloseTo(0.85);
    expect(tilt(7)).toBeCloseTo(0.425);
    expect(tilt(60)).toBeLessThan(0.01);
    expect(paint({ checkins: [tap(0, 'Tense')] }, TODAY).tilt).toBe(0);
  });
  it('halves confidence every seven days', () => {
    const p = paint({ checkins: [tap(14, 'Calm')] }, TODAY);
    expect(p.days[14].confidence).toBe(1);
    expect(p.days[7].confidence).toBeCloseTo(0.5);
    expect(p.days[0].confidence).toBeCloseTo(0.25);
  });
});

describe('the painting', () => {
  it('covers thirteen weeks and never repeats history it does not have', () => {
    const p = paint({ checkins: [tap(20, 'Upset'), tap(0, 'Calm')] }, TODAY);
    expect([p.days.length, p.weeks.length]).toEqual([DAYS, WEEKS]);
    expect(p.days.slice(21).every((d) => d.mood === null)).toBe(true);
  });
  it('a new tap leaves the days already painted alone', () => {
    const h = simulate('unsettledMonth', TODAY, { tapEvery: 3 });
    const before = paint(h, ago(1));
    const after = paint({ ...h, checkins: record(h.checkins, tap(0, 'Upset')) }, TODAY);
    expect(after.days.slice(1)).toEqual(before.days.slice(0, -1));
  });
  it('ignores taps and signals after today, and the order they arrive in', () => {
    const h = simulate('strainedButCalm', TODAY);
    const now = ago(40);
    const past: History = {
      ...h,
      checkins: h.checkins.filter((c) => daysBetween(c.day, now) >= 0),
      signals: h.signals!.filter((s) => daysBetween(s.day, now) >= 0),
    };
    const shuffled: History = { ...h, checkins: [...h.checkins].reverse(), signals: [...h.signals!].reverse() };
    expect(paint(shuffled, now)).toEqual(paint(past, now));
  });
  it('does not change what it is given', () => {
    const h = simulate('steady', TODAY);
    const copy = structuredCloneJson(h);
    paint(h, TODAY);
    explain(h, TODAY);
    expect(h).toEqual(copy);
  });
  it('survives a round trip through storage', () => {
    for (const life of LIVES) {
      const h = simulate(life, TODAY);
      expect(paint(structuredCloneJson(h), TODAY)).toEqual(paint(h, TODAY));
    }
  });
});

const structuredCloneJson = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('unsettledness', () => {
  it('is unknown, not smooth, with fewer than three pairs', () => {
    expect(paint({ checkins: [tap(2, 'Calm'), tap(1, 'Calm'), tap(0, 'Calm')] }, TODAY).weeks[0].roughness).toBeNull();
    expect(paint({ checkins: [3, 2, 1, 0].map((n) => tap(n, 'Calm')) }, TODAY).weeks[0].roughness).toBe(0);
  });
  it('does not count taps more than three days apart as a jump', () => {
    const checkins = [24, 20, 16, 12, 8, 4, 0].map((n, i) => tap(n, i % 2 ? 'Upset' : 'Content'));
    expect(paint({ checkins }, TODAY).weeks.every((w) => w.roughness === null)).toBe(true);
  });
});

describe('check-ins', () => {
  it('a second tap on a day replaces the first', () => {
    const list = record(record([tap(1, 'Low')], tap(0, 'Low')), tap(0, 'Calm'));
    expect(list).toEqual([tap(1, 'Low'), tap(0, 'Calm')]);
  });
});

describe('home base', () => {
  const daily = (n: number, name: MoodName) => Array.from({ length: n }, (_, i) => tap(n - 1 - i, name));
  it('waits for enough taps over enough time', () => {
    expect(suggestHome(daily(13, 'Calm'), TODAY)).toBeNull();
    expect(suggestHome(daily(20, 'Calm'), TODAY)).toBeNull();
    expect(suggestHome(daily(22, 'Calm'), TODAY)).toEqual(moodPoint('Calm'));
  });
  it('suggests nothing when the taps point every way', () => {
    const mixed = Array.from({ length: 40 }, (_, i) => tap(39 - i, MOODS[i % MOODS.length].name));
    expect(suggestHome(mixed, TODAY)).toBeNull();
    expect(suggestNewHome(mixed, moodPoint('Calm'), TODAY)).toBeNull();
  });
  it('asks about a new home only after a real move', () => {
    expect(suggestNewHome(daily(40, 'Calm'), moodPoint('Calm'), TODAY)).toBeNull();
    expect(distance(suggestNewHome(daily(40, 'Low'), moodPoint('Calm'), TODAY)!, moodPoint('Low'))).toBeCloseTo(0);
  });
});

describe('strain', () => {
  it('says nothing until a signal has 28 days', () => {
    expect(buildReference(steadySignals(26, 0))).toEqual({});
    expect(Object.keys(buildReference(steadySignals(27, 0)))).toEqual(['restingHr', 'sleepHours']);
  });
  it('uses the first 28 days, so months of strain never become the new usual', () => {
    const ref = buildReference(steadySignals(200, 173));
    const strained = Array.from({ length: 173 }, (_, i) => ({ day: ago(172 - i), sleepHours: 5, restingHr: 66 }));
    expect(buildReference([...steadySignals(200, 173), ...strained])).toEqual(ref);
    expect(strainOf(strained[172], ref)!.value).toBeGreaterThan(2);
  });
  it('treats missing and impossible readings as absent, not zero', () => {
    const ref = buildReference(steadySignals(60, 30));
    expect(strainOf({ day: TODAY }, ref)).toBeNull();
    expect(strainOf({ day: TODAY, hrv: 0, sleepHours: NaN }, { ...ref, hrv: { median: 4, mad: 0.1 } })).toBeNull();
  });

  const signals = [...steadySignals(60, 1), { day: TODAY, sleepHours: 3, restingHr: 75 }];
  const reference = buildReference(signals);
  it('makes an untapped day fainter without touching its colour', () => {
    const base: History = { checkins: [tap(1, 'Calm')], home: moodPoint('Content') };
    const plain = paint(base, TODAY);
    const strained = paint({ ...base, signals, reference }, TODAY);
    expect(strained.days[0].mood).toEqual(plain.days[0].mood);
    expect(strained.days[0].confidence).toBeCloseTo(plain.days[0].confidence / 2);
    expect(strained.ask).toBe(true);
  });
  it('gives way entirely to a tap that day', () => {
    const p = paint({ checkins: [tap(0, 'Calm')], signals, reference }, TODAY);
    expect(p.days[0]).toMatchObject({ mood: moodPoint('Calm'), confidence: 1 });
    expect(p.ask).toBe(false);
  });
  it('does not ask when the last tap already agrees', () => {
    expect(paint({ checkins: [tap(1, 'Tense')], signals, reference }, TODAY).ask).toBe(false);
  });
  it('is explained by the signal that moved most, in the right direction', () => {
    expect(explain({ checkins: [tap(1, 'Calm')], signals, reference }, TODAY)[1]).toMatch(
      /^The centre is fainter because your (sleep is below|resting heart rate is above) your usual today\.$/,
    );
  });
});

describe('explaining it', () => {
  it('says what is painted and why', () => {
    expect(explain({ checkins: [] }, TODAY)).toEqual(['Nothing is painted yet, because you have not checked in.']);
    expect(explain({ checkins: [tap(0, 'Low')], home: moodPoint('Content') }, TODAY)).toEqual([
      'The centre is Low, because that is what you said today.',
      'It tilts because now is a long way from your usual, Content.',
    ]);
    expect(explain({ checkins: [tap(9, 'Low')] }, TODAY)).toEqual([
      'You said Low 9 days ago, and the colour holds, fading, until you check in again.',
      'The centre is faint because it has been a while since you checked in.',
      'It reaches back 9 days, to when you started. Beyond that is bare.',
    ]);
  });
  it('explains the older rings that can be seen', () => {
    const of = (life: 'twoWeekGap' | 'unsettledMonth' | 'steady') => explain(simulate(life, TODAY), TODAY).join(' ');
    expect(of('twoWeekGap')).toMatch(/It is thin about 3( to 4)? weeks back, because you did not check in then\./);
    expect(of('unsettledMonth')).toMatch(/It is rough about 4 to 7 weeks back/);
    expect(of('steady')).not.toMatch(/thin|rough/);
    const twenty = Array.from({ length: 20 }, (_, i) => tap(19 - i, 'Calm'));
    expect(explain({ checkins: twenty }, TODAY)).toContain('It reaches back 19 days, to when you started. Beyond that is bare.');
  });
  it('never judges, for any life', () => {
    for (const life of LIVES) {
      for (const line of explain(simulate(life, TODAY), TODAY)) {
        expect(line).not.toMatch(/\b(good|bad|better|worse|should|healthy|stress|depress)/i);
      }
    }
  });
});
