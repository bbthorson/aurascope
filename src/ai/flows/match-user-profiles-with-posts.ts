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
        uri: z.string(),
        text: z.string(),
        planet_label: z.string(),
        vibe_score: z.number(),
        created_at: z.string(),
      })
    )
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
  })
);
export type MatchUserProfilesWithPostsOutput = z.infer<typeof MatchUserProfilesWithPostsOutputSchema>;

export async function matchUserProfilesWithPosts(
  input: MatchUserProfilesWithPostsInput
): Promise<MatchUserProfilesWithPostsOutput> {
  return matchUserProfilesWithPostsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'matchUserProfilesWithPostsPrompt',
  input: {schema: MatchUserProfilesWithPostsInputSchema},
  output: {schema: MatchUserProfilesWithPostsOutputSchema},
  prompt: `You are an expert in matching user profiles with social media posts.

Given a user profile (vibe vector) and a list of social media posts, you will return a list of posts that are most relevant to the user.

You will sort the posts by their vibe_score, with the highest score first. You will only return posts that match the planets that the user has high affinity for (ie. high values in their vibe vector).

User Vibe Vector: {{{userVibeVector}}}
Posts: {{{posts}}}

Return only the posts that are most relevant to the user, sorted by vibe_score.`,
});

const matchUserProfilesWithPostsFlow = ai.defineFlow(
  {
    name: 'matchUserProfilesWithPostsFlow',
    inputSchema: MatchUserProfilesWithPostsInputSchema,
    outputSchema: MatchUserProfilesWithPostsOutputSchema,
  },
  async input => {
    // Filter posts based on user's vibe vector and sort by vibe_score
    const relevantPosts = input.posts
      .filter(post => {
        // Determine if the post's planet label aligns with the user's interests
        const planet = post.planet_label.toLowerCase();
        return input.userVibeVector[planet as keyof typeof input.userVibeVector] > 0;
      })
      .sort((a, b) => b.vibe_score - a.vibe_score);

    return relevantPosts;
  }
);
