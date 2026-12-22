import type { PlanetKey } from './planets';

/** What the classifier matches on, per planet. `weights.ts` is derived from these. */
const PLANET_KEYWORDS: Record<PlanetKey, string[]> = {
  mars: ['challenge', 'fitness', 'startup', 'hustle', 'protest', 'energy', 'debate', 'anger', 'fight', 'win', 'fire', 'action', 'conflict', 'drive', 'ambition', 'courage'],
  venus: ['art', 'music', 'beautiful', 'love', 'relationship', 'design', 'poetry', 'aesthetic', 'romance', 'fashion', 'beauty', 'creativity', 'pleasure', 'harmony'],
  mercury: ['meme', 'funny', 'shitpost', 'weird', 'tech', 'science', 'news', 'twitter', 'chat', 'gossip', 'chaos', 'communication', 'intellect', 'humor', 'information', 'change'],
  moon: ['mental health', 'feeling', 'family', 'food', 'cozy', 'memory', 'dream', 'sad', 'nostalgia', 'sleep', 'emotion', 'intuition', 'home', 'nurturing'],
  saturn: ['work', 'job', 'career', 'productivity', 'discipline', 'finance', 'real estate', 'law', 'structure', 'time', 'responsibility', 'limitation', 'achievement'],
};

// Optimized Single-Pass Matching
const allKeywords: { keyword: string; planet: PlanetKey }[] = [];
Object.entries(PLANET_KEYWORDS).forEach(([planet, keywords]) => {
  keywords.forEach(k => {
    allKeywords.push({ keyword: k.toLowerCase(), planet: planet as PlanetKey });
  });
});

// Sort by length descending to match longest phrases first (e.g. "mental health" before "mental")
allKeywords.sort((a, b) => b.keyword.length - a.keyword.length);

export const KEYWORD_TO_PLANET = new Map<string, PlanetKey>();
allKeywords.forEach(({ keyword, planet }) => {
    // If a keyword exists for multiple planets, the first one (longest/based on loop order) wins.
    if (!KEYWORD_TO_PLANET.has(keyword)) {
        KEYWORD_TO_PLANET.set(keyword, planet);
    }
});

const allPattern = allKeywords.map(item => item.keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
export const ALL_PLANETS_REGEX = new RegExp(allPattern, 'gi');
