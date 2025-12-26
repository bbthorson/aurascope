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
        uri: z.string().max(1000),
        text: z.string().max(5000),
        planet_label: z.string().max(50),
        vibe_score: z.number(),
        created_at: z.string(),
        author: z.object({
          handle: z.string().max(255),
          displayName: z.string().optional().refine(val => !val || val.length <= 255, { message: "Display name too long" }),
          avatar: z.string().optional().refine(val => !val || val.length <= 2048, { message: "Avatar URL too long" }),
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
    planet_label: z.string(),
    vibe_score: z.number(),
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
  const ip = headersList.get('x-forwarded-for')?.split(',')[0] || 'unknown';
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
      // Filter posts based on user's vibe vector and sort by vibe_score
      const relevantPosts = input.posts
        .filter(post => {
          // Determine if the post's planet label aligns with the user's interests
          const planet = post.planet_label.toLowerCase();
          // Sentinel: Safe access to userVibeVector
          if (Object.prototype.hasOwnProperty.call(input.userVibeVector, planet)) {
            return input.userVibeVector[planet as keyof typeof input.userVibeVector] > 0;
          }
          return false;
        })
        .sort((a, b) => b.vibe_score - a.vibe_score);

      return relevantPosts;
    } catch (error) {
      console.error('Error in matchUserProfilesWithPostsFlow:', error);
      // Sentinel: Fail securely, return empty list instead of leaking error
      return [];
    }
  }
);
