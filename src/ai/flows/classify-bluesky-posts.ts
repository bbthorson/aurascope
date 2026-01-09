'use server';

/**
 * @fileOverview Classifies incoming Bluesky posts into planetary categories using an AI model.
 *
 * - classifyBlueskyPost - A function that classifies a Bluesky post.
 * - ClassifyBlueskyPostInput - The input type for the classifyBlueskyPost function.
 * - ClassifyBlueskyPostOutput - The return type for the classifyBlueskyPost function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {postClassificationRateLimiter} from '@/lib/rate-limit';
import {headers} from 'next/headers';
import { getClientIp } from '@/lib/ip-utils';

const ClassifyBlueskyPostInputSchema = z.object({
  // Sentinel: Added max length limit to prevent DoS/Token exhaustion
  text: z.string().max(1000).describe('The text content of the Bluesky post.'),
});
export type ClassifyBlueskyPostInput = z.infer<typeof ClassifyBlueskyPostInputSchema>;

const ClassifyBlueskyPostOutputSchema = z.object({
  planetLabel: z
    .enum(['Mars', 'Venus', 'Mercury', 'Moon', 'Saturn'])
    .describe('The planetary category the post belongs to.'),
  vibeScore: z.number().describe('The vibe score of the post. A higher score indicates higher planetary energy.'),
  resonance_explanation: z.string().describe('A short, mystical explanation of why this post resonates with the assigned planet (e.g., "This reflects the fiery drive of Mars.").'),
});
export type ClassifyBlueskyPostOutput = z.infer<typeof ClassifyBlueskyPostOutputSchema>;

export async function classifyBlueskyPost(input: ClassifyBlueskyPostInput): Promise<ClassifyBlueskyPostOutput> {
  // Sentinel: Rate limiting to prevent DoS/Token exhaustion
  // Using IP-based rate limiting for fairness
  const headersList = await headers();
  // Sentinel: Use secure IP extraction to prevent header spoofing (taking the last IP)
  const ip = getClientIp(headersList);
  const rateLimitKey = `classify_post_${ip}`;

  if (postClassificationRateLimiter.isRateLimited(rateLimitKey)) {
    console.warn(`Rate limit exceeded for classifyBlueskyPost (IP: ${ip})`);
    // We throw an error here so the caller (FeedManager) can catch it and fallback to heuristic
    throw new Error('Rate limit exceeded');
  }
  return classifyBlueskyPostFlow(input);
}

const prompt = ai.definePrompt({
  name: 'classifyBlueskyPostPrompt',
  input: {schema: ClassifyBlueskyPostInputSchema},
  output: {schema: ClassifyBlueskyPostOutputSchema},
  prompt: `You are an AI assistant classifying Bluesky posts into planetary categories.

  The available categories are:
  - Mars (Fire/Action): Posts about conflict, energy, drive, ambition, and courage.
  - Venus (Love/Art): Posts about relationships, beauty, creativity, pleasure, and harmony.
  - Mercury (Chaos/Meme): Posts about communication, intellect, humor, information, and change.
  - Moon (Emotion): Posts about feelings, intuition, home, nurturing, and memories.
  - Saturn (Work): Posts about responsibility, discipline, structure, limitations, and achievements.

  Analyze the following Bluesky post and determine its primary planetary category. Also, provide a vibe score between 0 and 1 indicating the strength of the planetary energy in the post. Finally, provide a short, mystical explanation of why this post resonates with that planet.

  Post: {{{text}}}

  Ensure that the planetLabel is one of the valid enum values, vibeScore is between 0 and 1, and resonance_explanation is a string.
  `,
});

const classifyBlueskyPostFlow = ai.defineFlow(
  {
    name: 'classifyBlueskyPostFlow',
    inputSchema: ClassifyBlueskyPostInputSchema,
    outputSchema: ClassifyBlueskyPostOutputSchema,
  },
  async (input): Promise<ClassifyBlueskyPostOutput> => {
    try {
      const {output} = await prompt(input);
      return output!;
    } catch (error) {
      console.error('Error in classifyBlueskyPostFlow:', error);
      // Sentinel: Prevent stack trace leakage. Return a default/fallback.
      // Since we can't easily change the return type to include error, we throw a sanitized error or return a neutral classification.
      // Returning a neutral classification ensures the UI doesn't break.
      return {
        planetLabel: 'Mercury', // Default to Mercury (Chaos/Communication)
        vibeScore: 0.1,
        resonance_explanation: "The stars are cloudy, but Mercury's chaotic energy is always present.",
      };
    }
  }
);
