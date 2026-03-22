'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { horoscopeRateLimiter } from '@/lib/rate-limit';
import { headers } from 'next/headers';
import { getClientIp } from '@/lib/ip-utils';

const GenerateHoroscopeInputSchema = z.object({
  // Sentinel: Reduced limits to prevent DoS/Token exhaustion. Max 1000 chars per post, max 20 posts.
  posts: z.array(z.string().max(1000)).max(20).describe('A list of text content from recent posts in the user\'s feed.'),
  vibe: z.object({
    mars: z.number(),
    venus: z.number(),
    mercury: z.number(),
    moon: z.number(),
    saturn: z.number(),
  }).optional().describe('The user\'s current vibe vector.'),
});

export type GenerateHoroscopeInput = z.infer<typeof GenerateHoroscopeInputSchema>;

const GenerateHoroscopeOutputSchema = z.object({
  horoscope: z.string().describe('A 2-3 sentence daily horoscope based on the vibe of the feed.'),
  theme: z.string().describe('A 1-3 word theme for the day (e.g. "Creative Chaos", "Quiet Reflection").'),
  mantra: z.string().describe('A short mantra for the day (3-7 words, e.g. "Embrace the chaos within", "Let stillness speak").'),
  luckyPlanet: z.enum(['mars', 'venus', 'mercury', 'moon', 'saturn']).describe('The planet most active in today\'s cosmic weather based on the feed atmosphere.'),
});

export type GenerateHoroscopeOutput = z.infer<typeof GenerateHoroscopeOutputSchema>;

export async function generateHoroscope(input: GenerateHoroscopeInput): Promise<GenerateHoroscopeOutput> {
  // Sentinel: Rate limiting to prevent DoS/Token exhaustion
  // Using IP-based rate limiting
  const headersList = await headers();
  // Sentinel: Use secure IP extraction to prevent header spoofing (taking the last IP)
  const ip = getClientIp(headersList);
  const rateLimitKey = `horoscope_${ip}`;

  if (horoscopeRateLimiter.isRateLimited(rateLimitKey)) {
    console.warn(`Rate limit exceeded for generateHoroscope (IP: ${ip})`);
    throw new Error('Rate limit exceeded. Please try again later.');
  }
  return generateHoroscopeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateHoroscopePrompt',
  input: { schema: GenerateHoroscopeInputSchema },
  output: { schema: GenerateHoroscopeOutputSchema },
  prompt: `You are a mystical cosmic entity that generates daily horoscopes based on the collective unconscious (the social feed) and the user's personal resonance (vibe vector).

  Input:
  - Recent Feed Posts (The Atmosphere): {{posts}}
  - User Vibe (The Resonance): {{vibe}}

  Task:
  Synthesize the mood of the "Atmosphere" and the user's "Resonance" into a short, evocative daily horoscope.
  - The horoscope should be 2-3 sentences long.
  - It should be mystical but grounded in the themes found in the posts.
  - If the posts are chaotic, advise on how to navigate chaos.
  - If the posts are calm, advise on how to use the peace.
  - Use the vibe vector to tailor the message (e.g. if Mars is high, focus on action; if Moon is high, focus on emotion).
  - Generate a short mantra (3-7 words) that captures the day's energy.
  - Identify which planet is most active today based on the feed atmosphere.

  Output Format:
  - horoscope: The text of the horoscope.
  - theme: A short theme title (1-3 words).
  - mantra: A short mantra for the day (3-7 words).
  - luckyPlanet: The most active planet today (mars, venus, mercury, moon, or saturn).
  `,
});

const generateHoroscopeFlow = ai.defineFlow(
  {
    name: 'generateHoroscopeFlow',
    inputSchema: GenerateHoroscopeInputSchema,
    outputSchema: GenerateHoroscopeOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await prompt(input);
      return output!;
    } catch (error) {
      console.error('Error in generateHoroscopeFlow:', error);
      // Fallback in case of AI failure
      return {
        horoscope: "The stars are clouded today. Trust your intuition and proceed with kindness.",
        theme: "Obscured Destiny",
        mantra: "Trust the unseen path",
        luckyPlanet: 'moon' as const,
      };
    }
  }
);
