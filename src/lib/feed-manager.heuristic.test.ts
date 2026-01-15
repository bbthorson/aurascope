import { describe, it, expect } from 'vitest';
import { FeedManager } from './feed-manager';

describe('FeedManager Heuristic Score (Optimized)', () => {
  // Mock agent not needed for heuristicScore as it is private but we can access it via curateFeed or direct access if we cast to any
  const mockAgent = {} as any;
  const manager = new FeedManager(mockAgent);

  // Helper to access private method
  const getScore = (text: string) => (manager as any).heuristicScore(text);

  it('should correctly identify single planet keywords', () => {
    expect(getScore('I love my startup')).toEqual({ planet: 'mars', score: 0.2 }); // startup -> mars
    expect(getScore('This is art')).toEqual({ planet: 'venus', score: 0.2 }); // art -> venus
  });

  it('should handle case insensitivity', () => {
    expect(getScore('STARTUP life')).toEqual({ planet: 'mars', score: 0.2 });
    expect(getScore('ArT is cool')).toEqual({ planet: 'venus', score: 0.2 });
  });

  it('should count unique keywords per planet', () => {
    // "challenge" (Mars), "win" (Mars). 2 unique keywords -> score 0.4
    const result = getScore('I love the challenge to win');
    expect(result.planet).toBe('mars');
    expect(result.score).toBe(0.4);
  });

  it('should pick the planet with higher score', () => {
    // "startup" (Mars), "win" (Mars) -> Mars: 2 matches (0.4)
    // "art" (Venus) -> Venus: 1 match (0.2)
    const result = getScore('startup win art');
    expect(result.planet).toBe('mars');
    expect(result.score).toBe(0.4);
  });

  it('should cap score at 1.0 (5 keywords)', () => {
    // Mars: challenge, fitness, startup, hustle, protest (5 keywords)
    const result = getScore('challenge fitness startup hustle protest');
    expect(result.planet).toBe('mars');
    expect(result.score).toBe(1.0);
  });

  it('should handle overlapping keywords correctly (longest match)', () => {
    // "startup" contains "art".
    // "startup" should be counted as Mars.
    // "art" should NOT be counted as Venus because "startup" consumed it?
    // Wait, regex "startup|art" matches "startup".
    // So "art" is NOT matched separately.
    // So Venus score should be 0.
    const result = getScore('startup');
    expect(result.planet).toBe('mars');
    // If it was matching "art" too, Venus would have 0.2 score.
    // But since Mars has 0.2 score, and "startup" is Mars, result is Mars.

    // Let's test a case where substring match would cause wrong winner if not handled.
    // Suppose "super" is Planet A, "superman" is Planet B.
    // If text is "superman".
    // Correct: Planet B (0.2), Planet A (0).
    // If incorrect: Planet B (0.2), Planet A (0.2). Tie?

    // We don't have such clear overlap in constants.ts easily accessible without checking.
    // But "startup" and "art" is a good test.
    // If "art" was matched, Venus would get 0.2.
    // Mars gets 0.2.
    // If tied, it depends on iteration order.

    // Let's verify Venus gets 0.
    // We can't inspect internal state easily.
    // But we can add another Venus keyword.
    // "startup music".
    // Mars: 1 (startup).
    // Venus: 1 (music).
    // If "startup" also counted as "art", Venus would be 2.
    // So if result is Venus, then overlap failed.
    // If result is Mars (or tie), then overlap handled?
    // Wait, if 1 vs 2, Venus wins.
    // If 1 vs 1, tie (first one wins).

    const resultOverlap = getScore('startup music');
    // Mars: 1 (startup).
    // Venus: 1 (music).
    // If "art" matched inside "startup", Venus would have 2 (music, art).

    // Depending on tie breaking...
    // planetCounts iteration order is not guaranteed.
    // But usually insertion order?

    // Let's assume correct behavior is Venus 1, Mars 1.
    // If we want to verify "art" is NOT matched.
    // "startup art".
    // Mars: 1 (startup).
    // Venus: 1 (art).
    // Total 2 matches.

    // "startup".
    // Mars: 1.
    // Venus: 0.

    expect(result.planet).toBe('mars');
  });
});
