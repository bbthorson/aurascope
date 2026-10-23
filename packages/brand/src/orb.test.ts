import { describe, expect, it } from 'vitest';
import { mix, moodAt, moodColor, nearestMood, pigmentName, parseHex, reactivity, scatter, SAMPLE_WEEKS, type RGB } from './orb';

// Two-colour palette for arithmetic that is easy to check by hand.
const RED: RGB = [255, 0, 0];
const BLUE: RGB = [0, 0, 255];
const WHITE: RGB = [255, 255, 255];

describe('moodColor', () => {
  it('is the pure anchor pigment at full strength', () => {
    expect(moodColor([RED, BLUE], { angle: 0, strength: 1 }, WHITE)).toEqual(RED);
    expect(moodColor([RED, BLUE], { angle: 180, strength: 1 }, WHITE)).toEqual(BLUE);
  });

  it('blends neighbouring anchors in between', () => {
    expect(moodColor([RED, BLUE], { angle: 90, strength: 1 }, WHITE)).toEqual([127.5, 0, 127.5]);
  });

  it('wraps past 360° and below 0°', () => {
    const at = (angle: number) => moodColor([RED, BLUE], { angle, strength: 1 }, WHITE);
    expect(at(360)).toEqual(at(0));
    expect(at(-180)).toEqual(at(180));
  });

  it('fades a mild mood toward the ground, never all the way', () => {
    const faint = moodColor([RED, BLUE], { angle: 0, strength: 0 }, WHITE);
    expect(faint).toEqual(mix(WHITE, RED, 0.2));
  });
});

describe('moodAt', () => {
  const weeks = [
    { angle: 315, strength: 1 },
    { angle: 0, strength: 0 },
  ];

  it('returns the newest week today', () => {
    expect(moodAt(weeks, 0)).toEqual({ angle: 315, strength: 1 });
  });

  it('interpolates the short way round the wheel', () => {
    // Halfway from calm (315°) to content (0°) is 337.5°, not 157.5°.
    expect(moodAt(weeks, 3.5)).toEqual({ angle: 337.5, strength: 0.5 });
  });

  it('treats the future as today', () => {
    expect(moodAt(weeks, -4)).toEqual(moodAt(weeks, 0));
  });
});

describe('reactivity', () => {
  it('starts large and settles small', () => {
    expect(reactivity(0)).toBeGreaterThan(reactivity(30));
    expect(reactivity(30)).toBeGreaterThan(reactivity(120));
    expect(reactivity(10_000)).toBeCloseTo(0.06, 3);
  });
});

it('parses short and long hex', () => {
  expect(parseHex('#fff')).toEqual([255, 255, 255]);
  expect(parseHex(' #4fa3c7 ')).toEqual([79, 163, 199]);
});

it('ships two sample histories of twelve weeks', () => {
  expect(SAMPLE_WEEKS.variable).toHaveLength(12);
  expect(SAMPLE_WEEKS.consistent).toHaveLength(12);
});

it('names the nearest pigment for any angle', () => {
  expect(nearestMood(0).name).toBe('Content');
  expect(nearestMood(80).pigment).toBe('cadmium orange');
  expect(nearestMood(350).name).toBe('Content');
  expect(nearestMood(-45).name).toBe('Calm');
});

it('names in-between colours as a mix', () => {
  expect(pigmentName(315)).toBe('cerulean');
  expect(pigmentName(295)).toBe('cerulean with grey-violet');
  expect(pigmentName(348)).toBe('sap green');
  expect(pigmentName(20)).toBe('sap green with cadmium yellow');
});

describe('scatter', () => {
  const mood = { angle: 100, strength: 0.6 };
  const noise = () => 1;

  it('returns the mood unchanged with no churn', () => {
    expect(scatter(mood, 0, noise)).toBe(mood);
  });

  it('moves colour and strength in proportion to churn, and stays in range', () => {
    const a = scatter(mood, 0.3, noise);
    const b = scatter(mood, 1, noise);
    expect(b.angle - mood.angle).toBeGreaterThan(a.angle - mood.angle);
    expect(scatter({ angle: 0, strength: 0.95 }, 1, noise).strength).toBeLessThanOrEqual(1);
    expect(scatter({ angle: 0, strength: 0.05 }, 1, () => -1).strength).toBeGreaterThanOrEqual(0);
  });
});
