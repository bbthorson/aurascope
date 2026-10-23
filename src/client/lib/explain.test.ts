import { describe, it, expect } from 'vitest';
import { explainCheckins, HOW_WE_KNOW_NOTE } from './explain';
import type { Checkin } from '../../shared/aura/checkins';

const day = (n: number) => new Date(Date.UTC(2026, 9, 1 + n)).toISOString().slice(0, 10);
const run = (angles: number[]): Checkin[] => angles.map((angle, i) => ({ day: day(i), angle }));
const text = (list: Checkin[], today: number) => explainCheckins(list, day(today)).join(' ');

describe('explainCheckins', () => {
  it('says nothing when there is nothing to say', () => {
    expect(explainCheckins([], day(0))).toEqual([]);
  });

  it('names today’s mood and is honest on day one', () => {
    const t = text(run([315]), 0);
    expect(t).toMatch(/middle is today’s answer: calm/);
    expect(t).toMatch(/not yet a week/);
    expect(t).toMatch(/couple more check-ins/);
    expect(t).toMatch(/three check-ins to compare/);
  });

  it('says it sits flat on a usual day and names why it tips on an unusual one', () => {
    const usual = text(run([315, 320, 310, 315, 318, 312, 316, 314]), 7);
    expect(usual).toMatch(/sits flat because today is close to your usual/);
    const odd = text(run([315, 320, 310, 315, 318, 312, 316, 135]), 7);
    expect(odd).toMatch(/tips because today sits away from your usual/);
    expect(odd).toMatch(/has been calm/);
  });

  it('says why colours scatter, or why they are even', () => {
    expect(text(run([0, 180, 45, 225, 90, 270, 135, 315]), 7)).toMatch(/scatter because your answers have jumped/);
    expect(text(run([315, 318, 312, 316, 314, 317, 313, 315]), 7)).toMatch(/even because your answers have stayed close/);
  });

  it('counts check-ins and days in the outer paint', () => {
    expect(text(run([315, 318, 312, 316, 314, 317, 313, 315, 316]), 8)).toMatch(/9 check-ins over 8 days/);
  });

  it('keeps the disclaimer honest', () => {
    expect(HOW_WE_KNOW_NOTE).toMatch(/never a diagnosis/);
  });
});
