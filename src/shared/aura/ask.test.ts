import { describe, it, expect } from 'vitest';
import { askSentence, askSummary, asks, ASK_WORDS, POLES, TUNED_AXES } from './ask';
import { AXES, zeroAxes } from './need';

describe('asks', () => {
  it('says nothing about an ask too small to be worth a word', () => {
    expect(asks({ ...zeroAxes(), arousal: 4 })).toEqual([]);
  });

  it('names the largest ask first', () => {
    expect(asks({ ...zeroAxes(), arousal: -20, demand: 60 })).toEqual([
      'more demanding',
      'calmer',
    ]);
  });

  it('takes the sign from the request, not its size', () => {
    expect(asks({ ...zeroAxes(), novelty: -40 })).toEqual(['more familiar']);
    expect(asks({ ...zeroAxes(), novelty: 40 })).toEqual(['stranger']);
  });
});

describe('askSentence', () => {
  it('is the ask, in the first person, and answerable', () => {
    expect(askSentence({ ...zeroAxes(), arousal: -60, demand: 40, novelty: 20 })).toBe(
      'I’m asking for calmer, more demanding, stranger things this week.',
    );
  });

  it('does not invent a preference for someone who has expressed none', () => {
    expect(askSentence(zeroAxes())).toBe('I’m not asking for anything in particular this week.');
  });

  it('never describes the person, only the request', () => {
    const sentence = askSentence({ ...zeroAxes(), arousal: -90 });
    expect(sentence.startsWith('I’m asking for')).toBe(true);
    expect(sentence).not.toMatch(/you are|you're|type/i);
  });
});

describe('askSummary', () => {
  it('drops the first person for the person’s own reading', () => {
    expect(askSummary({ ...zeroAxes(), demand: 30 })).toBe('more demanding things.');
    expect(askSummary(zeroAxes())).toBe('Nothing in particular.');
  });
});

describe('the vocabulary itself', () => {
  it('has a word for both ends of every axis', () => {
    for (const axis of AXES) {
      expect(ASK_WORDS[axis]).toHaveLength(2);
      expect(POLES[axis].less).toBeTruthy();
      expect(POLES[axis].more).toBeTruthy();
    }
  });

  it('tunes two axes on the first pass, and they are the pair that can be felt', () => {
    expect(TUNED_AXES).toEqual(['arousal', 'demand']);
  });
});
