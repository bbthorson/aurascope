'use server';

/**
 * @fileOverview Generates a tailored initial vocabulary list of interest terms for the user
 * based on their archetype, element, and vibe vector.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { calibrationRateLimiter } from '@/lib/rate-limit';
import { headers } from 'next/headers';
import { getClientIp } from '@/lib/ip-utils';

const PLANET_KEYS = ['Mars', 'Venus', 'Mercury', 'Moon', 'Saturn'] as const;

const GenerateInitialVocabularyInputSchema = z.object({
  archetype: z.string().max(100).describe("The user's archetype (e.g., 'The Smoldering Alchemist')."),
  element: z.string().max(20).describe('The zodiac element (Fire, Earth, Air, Water).'),
  vibeVector: z.object({
    mars: z.number().min(0).max(1),
    venus: z.number().min(0).max(1),
    mercury: z.number().min(0).max(1),
    moon: z.number().min(0).max(1),
    saturn: z.number().min(0).max(1),
  }).describe('The finalized vibe vector.'),
});
export type GenerateInitialVocabularyInput = z.infer<typeof GenerateInitialVocabularyInputSchema>;

const VocabularyTermSchema = z.object({
  term: z.string().max(100).describe('A word or short phrase representing an interest keyword or semantic topic.'),
  weight: z.number().min(-1.0).max(1.0).describe('Affinity weight. Seed positive values (0.3 to 0.8) for things they would love, and optionally some negative values (-0.3 to -0.8) for things they want to avoid.'),
  planet: z.enum(PLANET_KEYS).describe('The planet this term primarily aligns with.'),
});

const GenerateInitialVocabularyOutputSchema = z.object({
  terms: z.array(VocabularyTermSchema).min(10).max(20).describe('A list of 10 to 20 initial vocabulary terms.'),
});
export type GenerateInitialVocabularyOutput = z.infer<typeof GenerateInitialVocabularyOutputSchema>;

export async function generateInitialVocabulary(
  input: GenerateInitialVocabularyInput
): Promise<GenerateInitialVocabularyOutput> {
  const headersList = await headers();
  const ip = getClientIp(headersList);
  const rateLimitKey = `calibration_vocab_${ip}`;

  if (calibrationRateLimiter.isRateLimited(rateLimitKey)) {
    console.warn(`Rate limit exceeded for generateInitialVocabulary (IP: ${ip})`);
    throw new Error('Rate limit exceeded');
  }
  return generateInitialVocabularyFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateInitialVocabularyPrompt',
  input: { schema: GenerateInitialVocabularyInputSchema },
  output: { schema: GenerateInitialVocabularyOutputSchema },
  prompt: `You are a mystical astrologer creating a personalized vocabulary of terms (keywords/topics) for a user based on their cosmic identity:
- Archetype: {{archetype}}
- Element: {{element}}
- Vibe Vector:
  - Mars: {{vibeVector.mars}}
  - Venus: {{vibeVector.venus}}
  - Mercury: {{vibeVector.mercury}}
  - Moon: {{vibeVector.moon}}
  - Saturn: {{vibeVector.saturn}}

Based on their dominant energy axes, generate exactly 15 personalized vocabulary terms that represent content topics, styles, and themes they will resonate with or want to avoid.

Rules:
1. Each term must be a specific, practical word or short phrase (2-4 words) that might appear in social media posts (e.g. "ambient music", "creative writing", "absurdist memes", "career advice", "cozy home", "physical training").
2. Assign a weight between -1.0 and 1.0. Seed positive values (0.4 to 0.8) for resonant interests. Assign negative values (-0.3 to -0.7) for discordant topics they want to filter out (e.g. a highly quiet Moon-dominant might dislike "sensational outrage" or "needless drama"; a highly focused Saturn-dominant might dislike "mindless distractions").
3. Assign the primary planet it matches: Mars, Venus, Mercury, Moon, or Saturn.
4. Keep the tone evocative and aligned with their element/archetype.

Respond with exactly 15 terms.`,
});

const generateInitialVocabularyFlow = ai.defineFlow(
  {
    name: 'generateInitialVocabularyFlow',
    inputSchema: GenerateInitialVocabularyInputSchema,
    outputSchema: GenerateInitialVocabularyOutputSchema,
  },
  async (input): Promise<GenerateInitialVocabularyOutput> => {
    try {
      const { output } = await prompt(input);
      return output!;
    } catch (error) {
      console.error('Error in generateInitialVocabularyFlow:', error);
      // Fallback: return generic terms matching the dominant planet
      const dominant = Object.entries(input.vibeVector).sort((a, b) => b[1] - a[1])[0][0] as 'mars' | 'venus' | 'mercury' | 'moon' | 'saturn';
      const fallbackMap: Record<'mars' | 'venus' | 'mercury' | 'moon' | 'saturn', Array<{ term: string; weight: number; planet: 'Mars' | 'Venus' | 'Mercury' | 'Moon' | 'Saturn' }>> = {
        mars: [
          { term: 'self-improvement', weight: 0.6, planet: 'Mars' },
          { term: 'athletic training', weight: 0.6, planet: 'Mars' },
          { term: 'personal growth', weight: 0.5, planet: 'Mars' },
          { term: 'entrepreneurship', weight: 0.5, planet: 'Mars' },
          { term: 'decisive action', weight: 0.4, planet: 'Mars' },
          { term: 'confronting challenges', weight: 0.4, planet: 'Mars' },
          { term: 'creative expression', weight: 0.3, planet: 'Venus' },
          { term: 'gossip column', weight: -0.4, planet: 'Mercury' },
        ],
        venus: [
          { term: 'aesthetic curation', weight: 0.6, planet: 'Venus' },
          { term: 'art exhibition', weight: 0.6, planet: 'Venus' },
          { term: 'poetry reading', weight: 0.5, planet: 'Venus' },
          { term: 'interpersonal harmony', weight: 0.5, planet: 'Venus' },
          { term: 'romantic design', weight: 0.4, planet: 'Venus' },
          { term: 'creative styling', weight: 0.4, planet: 'Venus' },
          { term: 'mindful moments', weight: 0.3, planet: 'Moon' },
          { term: 'needless conflict', weight: -0.5, planet: 'Mars' },
        ],
        mercury: [
          { term: 'absurdist humor', weight: 0.6, planet: 'Mercury' },
          { term: 'tech innovation', weight: 0.6, planet: 'Mercury' },
          { term: 'meme culture', weight: 0.5, planet: 'Mercury' },
          { term: 'intellectual debate', weight: 0.5, planet: 'Mercury' },
          { term: 'scientific discovery', weight: 0.4, planet: 'Mercury' },
          { term: 'playful banter', weight: 0.4, planet: 'Mercury' },
          { term: 'art history', weight: 0.3, planet: 'Venus' },
          { term: 'rigid routines', weight: -0.4, planet: 'Saturn' },
        ],
        moon: [
          { term: 'cozy interiors', weight: 0.6, planet: 'Moon' },
          { term: 'mental health reflection', weight: 0.6, planet: 'Moon' },
          { term: 'dream interpretation', weight: 0.5, planet: 'Moon' },
          { term: 'nurturing spaces', weight: 0.5, planet: 'Moon' },
          { term: 'childhood nostalgia', weight: 0.4, planet: 'Moon' },
          { term: 'introspective thoughts', weight: 0.4, planet: 'Moon' },
          { term: 'artistic inspiration', weight: 0.3, planet: 'Venus' },
          { term: 'aggressive arguments', weight: -0.5, planet: 'Mars' },
        ],
        saturn: [
          { term: 'productive habits', weight: 0.6, planet: 'Saturn' },
          { term: 'career milestones', weight: 0.6, planet: 'Saturn' },
          { term: 'structured discipline', weight: 0.5, planet: 'Saturn' },
          { term: 'financial planning', weight: 0.5, planet: 'Saturn' },
          { term: 'long-term legacy', weight: 0.4, planet: 'Saturn' },
          { term: 'historical archive', weight: 0.4, planet: 'Saturn' },
          { term: 'logical systems', weight: 0.3, planet: 'Mercury' },
          { term: 'chaotic shitposting', weight: -0.5, planet: 'Mercury' },
        ],
      };
      
      const basicList = fallbackMap[dominant] || fallbackMap.moon;
      // fill with standard terms to reach at least 10 terms
      const uniqueFallbacks = [...basicList];
      const additionalFallback = [
        { term: 'mindfulness', weight: 0.4, planet: 'Moon' as const },
        { term: 'nature walk', weight: 0.4, planet: 'Venus' as const },
        { term: 'deep reading', weight: 0.3, planet: 'Saturn' as const },
        { term: 'quiet solitude', weight: 0.3, planet: 'Moon' as const },
        { term: 'needless gossip', weight: -0.3, planet: 'Mercury' as const },
        { term: 'mindless scroll', weight: -0.5, planet: 'Saturn' as const },
      ];
      for (const item of additionalFallback) {
        if (!uniqueFallbacks.some(f => f.term === item.term)) {
          uniqueFallbacks.push(item);
        }
      }
      return { terms: uniqueFallbacks.slice(0, 15) };
    }
  }
);
