import { VibeVector } from '@/types';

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
