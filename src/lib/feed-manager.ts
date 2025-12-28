import { AtpAgent, AppBskyFeedPost, AppBskyFeedDefs } from '@atproto/api';
import { Post, VibeVector } from '@/types';
import { PLANET_ENTRIES } from './constants';
import { classifyBlueskyPost } from '@/ai/flows/classify-bluesky-posts';
import { matchUserProfilesWithPosts } from '@/ai/flows/match-user-profiles-with-posts';

// Fallback/Default Cohort Feed (e.g., "Mutuals" or similar popular feed)
// Using a placeholder URI for now. Users can add more.
// This is "What's Hot" feed URI (example)
export const DEFAULT_COHORT_FEEDS = [
    'at://did:plc:z72i7hdynqa6cdbj6stjo5r5/app.bsky.feed.generator/whats-hot',
];

interface AggregateOptions {
    limit?: number;
    cohortFeeds?: string[];
}

export class FeedManager {
    private agent: AtpAgent;

    constructor(agent: AtpAgent) {
        this.agent = agent;
    }

    /**
     * Aggregates posts from the user's timeline and specified cohort feeds.
     */
    async aggregateFeeds(options: AggregateOptions = {}): Promise<AppBskyFeedDefs.FeedViewPost[]> {
        const { limit = 50, cohortFeeds = DEFAULT_COHORT_FEEDS } = options;
        const halfLimit = Math.ceil(limit / 2);

        try {
            // 1. Fetch Timeline (Following)
            const timelinePromise = this.agent.app.bsky.feed.getTimeline({ limit: halfLimit });

            // 2. Fetch Cohort Feeds
            // We'll just take the first cohort feed for now to keep it simple, or parallelize if multiple
            const cohortPromises = cohortFeeds.map(uri =>
                this.agent.app.bsky.feed.getFeed({ feed: uri, limit: halfLimit })
                    .then(res => res.data.feed)
                    .catch(err => {
                        console.error(`Failed to fetch feed ${uri}`, err);
                        return [] as AppBskyFeedDefs.FeedViewPost[];
                    })
            );

            const [timelineRes, ...cohortResults] = await Promise.all([timelinePromise, ...cohortPromises]);
            const timelinePosts = timelineRes.data.feed;
            const cohortPosts = cohortResults.flat();

            // 3. Merge and Deduplicate
            const allPosts = [...timelinePosts, ...cohortPosts];
            const uniquePostsMap = new Map<string, AppBskyFeedDefs.FeedViewPost>();

            allPosts.forEach(post => {
                if (!uniquePostsMap.has(post.post.uri)) {
                    uniquePostsMap.set(post.post.uri, post);
                }
            });

            return Array.from(uniquePostsMap.values());

        } catch (error) {
            console.error("Error aggregating feeds:", error);
            return [];
        }
    }

    /**
     * WURS (Weighted User Relevance Score) Implementation
     * 1. Fast Scoring (Client-side Heuristic)
     * 2. (Optional) Deep Scoring (LLM) for top candidates
     */
    async curateFeed(
        posts: AppBskyFeedDefs.FeedViewPost[],
        vibeVector: VibeVector,
        classificationCache?: Map<string, Post>
    ): Promise<Post[]> {
        // A. Fast Scoring
        const scoredCandidates = posts.map(post => {
            const record = post.post.record as AppBskyFeedPost.Record;
            const text = record.text || '';
            const { planet, score } = this.heuristicScore(text);

            // Adjust score based on User's Vibe Vector
            // If the post is 'Mars' and user has high 'Mars', boost it.
            const userResonance = planet ? vibeVector[planet] : 0.1;
            const finalScore = score * (1 + userResonance);

            return {
                post,
                planet,
                rawScore: score,
                finalScore
            };
        });

        // Sort by final score
        scoredCandidates.sort((a, b) => b.finalScore - a.finalScore);

        // B. Deep Scoring (LLM) - Select top candidates to classify fully
        // limiting to top 5 to avoid quota limits / latency
        const topCandidates = scoredCandidates.slice(0, 5);

        const classifiedPosts = await Promise.all(topCandidates.map(async (candidate) => {
             const uri = candidate.post.post.uri;

             // Check cache first
             if (classificationCache && classificationCache.has(uri)) {
                 const cached = classificationCache.get(uri)!;
                 // Optimization: Update the vibe_score based on new user resonance if we wanted to be super precise,
                 // but the cached post has a fixed planet label which is the most expensive part.
                 // We can return the cached object directly.
                 return cached;
             }

             const record = candidate.post.post.record as AppBskyFeedPost.Record;
             try {
                // If heuristic score is very low, maybe skip LLM?
                // But for now we want high quality "Reading".
                const result = await classifyBlueskyPost({ text: record.text });

                const post: Post = {
                    uri: candidate.post.post.uri,
                    text: record.text,
                    created_at: record.createdAt,
                    planet_label: result.planetLabel as Post['planet_label'],
                    vibe_score: result.vibeScore,
                    resonance_explanation: result.resonance_explanation,
                    author: {
                        handle: candidate.post.post.author.handle,
                        displayName: candidate.post.post.author.displayName,
                        avatar: candidate.post.post.author.avatar,
                    }
                };

                // Store in cache
                if (classificationCache) {
                    classificationCache.set(uri, post);
                }

                return post;

             } catch (e) {
                 console.warn("LLM classification failed, falling back to heuristic", e);
                 // Fallback to heuristic
                 const fallbackPost: Post = {
                    uri: candidate.post.post.uri,
                    text: record.text,
                    created_at: record.createdAt,
                    planet_label: (candidate.planet ? candidate.planet.charAt(0).toUpperCase() + candidate.planet.slice(1) : 'Moon') as Post['planet_label'],
                    vibe_score: candidate.rawScore,
                    resonance_explanation: "This post resonated with your vibe.", // Fallback explanation
                     author: {
                        handle: candidate.post.post.author.handle,
                        displayName: candidate.post.post.author.displayName,
                        avatar: candidate.post.post.author.avatar,
                    }
                 };
                 return fallbackPost;
             }
        }));

        // C. Match & Rank (Genkit Flow)
        try {
            const finalSelection = await matchUserProfilesWithPosts({
                userVibeVector: vibeVector,
                posts: classifiedPosts
            });
            // Return top 3 as per requirements
            return finalSelection.slice(0, 3);
        } catch (error) {
            console.error("Matching flow failed, falling back to simple sort:", error);
            // Fallback: Just return the classified posts (which are already somewhat sorted by heuristic, 
            // but we might want to re-sort by vibe_score if matching failed)
            return classifiedPosts.sort((a, b) => b.vibe_score - a.vibe_score).slice(0, 3);
        }
    }

    private heuristicScore(text: string): { planet: keyof VibeVector | null, score: number } {
        const lowerText = text.toLowerCase();
        let bestPlanet: keyof VibeVector | null = null;
        let maxScore = 0;

        for (const { planet, keywords } of PLANET_ENTRIES) {
            let matchCount = 0;
            // Optimization: Use for...of loop instead of forEach for better performance
            // and avoid repeated toLowerCase() calls
            for (const keyword of keywords) {
                if (lowerText.includes(keyword)) {
                    matchCount++;
                }
            }

            // Simple score: match count. normalized slightly.
            const score = Math.min(matchCount * 0.2, 1);
            if (score > maxScore) {
                maxScore = score;
                bestPlanet = planet;
            }
        }

        return { planet: bestPlanet, score: maxScore };
    }
}
