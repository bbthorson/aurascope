'use server';
/**
 * @fileOverview Matches user vibe vectors with relevant posts based on vibe scores.
 *
 * - matchUserProfilesWithPosts - A function that matches user profiles with posts.
 * - MatchUserProfilesWithPostsInput - The input type for the matchUserProfilesWithPosts function.
 * - MatchUserProfilesWithPostsOutput - The return type for the matchUserProfilesWithPosts function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {matchProfilesRateLimiter} from '@/lib/rate-limit';
import {headers} from 'next/headers';
import { getClientIp } from '@/lib/ip-utils';

const MatchUserProfilesWithPostsInputSchema = z.object({
  userVibeVector: z
    .object({
      mars: z.number(),
      venus: z.number(),
      mercury: z.number(),
      moon: z.number(),
      saturn: z.number(),
    })
    .describe('The vibe vector of the user.'),
  posts: z
    .array(
      z.object({
        // Sentinel: Ensure URI uses at:// protocol to prevent malicious schemes
        uri: z.string().startsWith('at://').max(1000),
        text: z.string().max(5000),
        planet_label: z.enum(['Mars', 'Venus', 'Mercury', 'Moon', 'Saturn']),
        vibe_score: z.number(),
        resonance_explanation: z.string().optional(),
        created_at: z.string(),
        author: z.object({
          // Sentinel: Strictly validate handle format to prevent injection/spoofing
          handle: z.string()
            .regex(/^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/, "Invalid handle format")
            .max(255),
          displayName: z.string().max(255).optional(),
          // Sentinel: Enforce HTTPS for avatar URLs to prevent javascript: or data: XSS vectors
          avatar: z.string().url().startsWith('https://').max(2048).optional(),
        }),
      })
    )
    .max(100) // Sentinel: Limit array size to prevent DoS
    .describe('The list of posts to match against the user profile.'),
});
export type MatchUserProfilesWithPostsInput = z.infer<typeof MatchUserProfilesWithPostsInputSchema>;

const MatchUserProfilesWithPostsOutputSchema = z.array(
  z.object({
    uri: z.string(),
    text: z.string(),
    planet_label: z.enum(['Mars', 'Venus', 'Mercury', 'Moon', 'Saturn']),
    vibe_score: z.number(),
    resonance_explanation: z.string(),
    created_at: z.string(),
    author: z.object({
      handle: z.string(),
      displayName: z.string().optional(),
      avatar: z.string().optional(),
    }),
  })
);
export type MatchUserProfilesWithPostsOutput = z.infer<typeof MatchUserProfilesWithPostsOutputSchema>;

export async function matchUserProfilesWithPosts(
  input: MatchUserProfilesWithPostsInput
): Promise<MatchUserProfilesWithPostsOutput> {
  // Sentinel: Rate limiting to prevent DoS (CPU exhaustion)
  // Using IP-based rate limiting for fairness
  const headersList = await headers();
  // Sentinel: Use secure IP extraction to prevent header spoofing (taking the last IP)
  const ip = getClientIp(headersList);
  const rateLimitKey = `match_profiles_${ip}`;

  if (matchProfilesRateLimiter.isRateLimited(rateLimitKey)) {
    console.warn(`Rate limit exceeded for matchUserProfilesWithPosts (IP: ${ip})`);
    throw new Error('Rate limit exceeded');
  }
  return matchUserProfilesWithPostsFlow(input);
}

const matchUserProfilesWithPostsFlow = ai.defineFlow(
  {
    name: 'matchUserProfilesWithPostsFlow',
    inputSchema: MatchUserProfilesWithPostsInputSchema,
    outputSchema: MatchUserProfilesWithPostsOutputSchema,
  },
  async input => {
    try {
      // Filter posts based on user's vibe vector and sort by weighted score
      const relevantPosts = input.posts
        .map(post => {
            const planet = post.planet_label.toLowerCase() as keyof typeof input.userVibeVector;
            // Calculate weighted score
            // Sentinel: Safe access to userVibeVector
            const userResonance = Object.prototype.hasOwnProperty.call(input.userVibeVector, planet) 
                ? input.userVibeVector[planet] 
                : 0;
            
            const weightedScore = post.vibe_score * userResonance;
            return { 
                ...post, 
                planet_label: post.planet_label as "Mars" | "Venus" | "Mercury" | "Moon" | "Saturn",
                resonance_explanation: post.resonance_explanation || "",
                weightedScore 
            };
        })
        .filter(post => post.weightedScore > 0)
        .sort((a, b) => b.weightedScore - a.weightedScore)
        .map(post => {
            const { ...postWithoutScore } = post;
            // @ts-expect-error - weightedScore is internal
            delete postWithoutScore.weightedScore;
            return postWithoutScore;
        });

      return relevantPosts;
    } catch (error) {
      console.error('Error in matchUserProfilesWithPostsFlow:', error);
      // Sentinel: Fail securely, return empty list instead of leaking error
      return [];
    }
  }
);
