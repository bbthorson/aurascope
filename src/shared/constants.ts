import type { VibeVector } from './types';

export const PLANET_KEYWORDS: Record<string, string[]> = {
  mars: ['challenge', 'fitness', 'startup', 'hustle', 'protest', 'energy', 'debate', 'anger', 'fight', 'win', 'fire', 'action', 'conflict', 'drive', 'ambition', 'courage'],
  venus: ['art', 'music', 'beautiful', 'love', 'relationship', 'design', 'poetry', 'aesthetic', 'romance', 'fashion', 'beauty', 'creativity', 'pleasure', 'harmony'],
  mercury: ['meme', 'funny', 'shitpost', 'weird', 'tech', 'science', 'news', 'twitter', 'chat', 'gossip', 'chaos', 'communication', 'intellect', 'humor', 'information', 'change'],
  moon: ['mental health', 'feeling', 'family', 'food', 'cozy', 'memory', 'dream', 'sad', 'nostalgia', 'sleep', 'emotion', 'intuition', 'home', 'nurturing'],
  saturn: ['work', 'job', 'career', 'productivity', 'discipline', 'finance', 'real estate', 'law', 'structure', 'time', 'responsibility', 'limitation', 'achievement'],
};

// Pre-computed entries for performance optimization
// This avoids repeated Object.entries() and toLowerCase() calls in hot loops
export const PLANET_ENTRIES = Object.entries(PLANET_KEYWORDS).map(([planet, keywords]) => ({
  planet: planet as keyof VibeVector,
  keywords: keywords.map(k => k.toLowerCase())
}));

// Pre-compiled RegEx patterns for faster matching (Benchmark: ~3x faster than loops)
export const PLANET_PATTERNS = Object.entries(PLANET_KEYWORDS).map(([planet, keywords]) => {
  // Escape special regex characters to ensure literal matching if any existed (safe for alphanumeric)
  const pattern = keywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return {
    planet: planet as keyof VibeVector,
    // Simple regex for existence check (stops at first match)
    regex: new RegExp(pattern, 'i'),
    // Global regex for counting occurrences (stateless when used with String.match)
    matcher: new RegExp(pattern, 'gi')
  };
});

// Optimized Single-Pass Matching
const allKeywords: { keyword: string; planet: keyof VibeVector }[] = [];
Object.entries(PLANET_KEYWORDS).forEach(([planet, keywords]) => {
  keywords.forEach(k => {
    allKeywords.push({ keyword: k.toLowerCase(), planet: planet as keyof VibeVector });
  });
});

// Sort by length descending to match longest phrases first (e.g. "mental health" before "mental")
allKeywords.sort((a, b) => b.keyword.length - a.keyword.length);

export const KEYWORD_TO_PLANET = new Map<string, keyof VibeVector>();
allKeywords.forEach(({ keyword, planet }) => {
    // If a keyword exists for multiple planets, the first one (longest/based on loop order) wins.
    if (!KEYWORD_TO_PLANET.has(keyword)) {
        KEYWORD_TO_PLANET.set(keyword, planet);
    }
});

const allPattern = allKeywords.map(item => item.keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
export const ALL_PLANETS_REGEX = new RegExp(allPattern, 'gi');
