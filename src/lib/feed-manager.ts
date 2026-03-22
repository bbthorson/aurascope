import { Agent, AppBskyFeedPost, AppBskyFeedDefs } from '@atproto/api';
import { Post, VibeVector } from '@/types';
import { PLANET_PATTERNS, ALL_PLANETS_REGEX, KEYWORD_TO_PLANET } from './constants';
// Dynamic imports to prevent server-side modules from polluting client bundle
// import { classifyBlueskyPost } from '@/ai/flows/classify-bluesky-posts';
// import { matchUserProfilesWithPosts } from '@/ai/flows/match-user-profiles-with-posts';

// Fallback/Default Cohort Feed (e.g., "Mutuals" or similar popular feed)
export const DEFAULT_COHORT_FEEDS = [
    'at://did:plc:z72i7hdynqa6cdbj6stjo5r5/app.bsky.feed.generator/whats-hot',
];

interface AggregateOptions {
    limit?: number;
    cohortFeeds?: string[];
    useCursors?: boolean;
}

// Public API agent for fetching public feeds (avoids PDS proxy issues)
const publicAgent = new Agent({ service: 'https://public.api.bsky.app' });

export class FeedManager {
    private agent: Agent;
    private cursors: Map<string, string> = new Map();

    constructor(agent: Agent) {
        this.agent = agent;
    }

    getCursor(key: string): string | undefined {
        return this.cursors.get(key);
    }

    /**
     * Aggregates posts from the user's timeline and specified cohort feeds.
     */
    async aggregateFeeds(options: AggregateOptions = {}): Promise<AppBskyFeedDefs.FeedViewPost[]> {
        const { limit = 50, cohortFeeds = DEFAULT_COHORT_FEEDS, useCursors = true } = options;
        const halfLimit = Math.ceil(limit / 2);

        try {
            // 1. Fetch Timeline (Following)
            const timelineParams: any = { limit: halfLimit };
            if (useCursors && this.cursors.has('timeline')) {
                timelineParams.cursor = this.cursors.get('timeline');
            }
            const timelinePromise = this.agent.app.bsky.feed.getTimeline(timelineParams);

            // 2. Fetch Cohort Feeds (use public API to avoid PDS proxy issues)
            const cohortPromises = cohortFeeds.map(uri => {
                const feedParams: any = { feed: uri, limit: halfLimit };
                if (useCursors && this.cursors.has(uri)) {
                    feedParams.cursor = this.cursors.get(uri);
                }
                return publicAgent.app.bsky.feed.getFeed(feedParams)
                    .then(res => {
                        if (useCursors && res.data.cursor) {
                            this.cursors.set(uri, res.data.cursor);
                        }
                        return res.data.feed;
                    })
                    .catch(err => {
                        console.error(`Failed to fetch feed ${uri}`, err);
                        return [] as AppBskyFeedDefs.FeedViewPost[];
                    });
            });

            const [timelineRes, ...cohortResults] = await Promise.all([timelinePromise, ...cohortPromises]);
            
            if (useCursors && timelineRes.data.cursor) {
                this.cursors.set('timeline', timelineRes.data.cursor);
            }

            // 3. Merge and Deduplicate
            // Optimization: Avoid intermediate array allocations (flat(), spread, Array.from)
            // by iterating sources directly and using a Set for deduplication.
            const uniquePosts: AppBskyFeedDefs.FeedViewPost[] = [];
            const seenUris = new Set<string>();

            const addPosts = (posts: AppBskyFeedDefs.FeedViewPost[]) => {
                for (const post of posts) {
                    if (!seenUris.has(post.post.uri)) {
                        seenUris.add(post.post.uri);
                        uniquePosts.push(post);
                    }
                }
            };

            addPosts(timelineRes.data.feed);
            for (const cohortFeed of cohortResults) {
                addPosts(cohortFeed);
            }

            return uniquePosts;

        } catch (error) {
            console.error("Error aggregating feeds:", error);
            return [];
        }
    }

    /**
     * WURS (Weighted User Relevance Score) Implementation
     */
    async curateFeed(
        posts: AppBskyFeedDefs.FeedViewPost[],
        vibeVector: VibeVector,
        classificationCache?: Map<string, Post>
    ): Promise<Post[]> {
        // Dynamic import to avoid bundling server-side Genkit code in client
        const { classifyBlueskyPost } = await import('@/ai/flows/classify-bluesky-posts');
        const { matchUserProfilesWithPosts } = await import('@/ai/flows/match-user-profiles-with-posts');

        // A. Fast Scoring
        const scoredCandidates = posts.map(post => {
            const record = post.post.record as AppBskyFeedPost.Record;
            const text = record.text || '';
            const { planet, score } = this.heuristicScore(text);

            const userResonance = planet ? vibeVector[planet] : 0.1;
            const finalScore = score * (1 + userResonance);

            return {
                post,
                planet,
                rawScore: score,
                finalScore
            };
        });

        scoredCandidates.sort((a, b) => b.finalScore - a.finalScore);

        // B. Deep Scoring (LLM) - Select top candidates to classify fully
        const topCandidates = scoredCandidates.slice(0, 5);

        const classifiedPosts = await Promise.all(topCandidates.map(async (candidate) => {
             const uri = candidate.post.post.uri;

             if (classificationCache && classificationCache.has(uri)) {
                 return classificationCache.get(uri)!;
             }

             const record = candidate.post.post.record as AppBskyFeedPost.Record;
             try {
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

                if (classificationCache) {
                    classificationCache.set(uri, post);
                }

                return post;

             } catch (e) {
                 console.warn("LLM classification failed, falling back to heuristic", e);
                 const fallbackPost: Post = {
                    uri: candidate.post.post.uri,
                    text: record.text,
                    created_at: record.createdAt,
                    planet_label: (candidate.planet ? candidate.planet.charAt(0).toUpperCase() + candidate.planet.slice(1) : 'Moon') as Post['planet_label'],
                    vibe_score: candidate.rawScore,
                    resonance_explanation: "This post resonated with your vibe.",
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
            return finalSelection.slice(0, 3);
        } catch (error) {
            console.error("Matching flow failed, falling back to simple sort:", error);
            return classifiedPosts.sort((a, b) => b.vibe_score - a.vibe_score).slice(0, 3);
        }
    }

    private heuristicScore(text: string): { planet: keyof VibeVector | null, score: number } {
        // Optimization: Use single-pass Regex for O(N) matching of all keywords
        const allMatches = text.match(ALL_PLANETS_REGEX);

        if (!allMatches) {
            return { planet: null, score: 0 };
        }

        const planetCounts: Record<string, Set<string>> = {};

        // Single pass aggregation
        for (const match of allMatches) {
            const lowerMatch = match.toLowerCase();
            const planet = KEYWORD_TO_PLANET.get(lowerMatch);

            if (planet) {
                if (!planetCounts[planet]) {
                    planetCounts[planet] = new Set();
                }
                planetCounts[planet].add(lowerMatch);
            }
        }

        let bestPlanet: keyof VibeVector | null = null;
        let maxScore = 0;

        // Determine best planet
        // Iterate through PLANET_PATTERNS to ensure consistent tie-breaking order (Mars > Venus > etc.)
        for (const { planet } of PLANET_PATTERNS) {
            const counts = planetCounts[planet];
            if (counts) {
                const uniqueMatches = counts.size;
                const score = Math.min(uniqueMatches * 0.2, 1);

                if (score > maxScore) {
                    maxScore = score;
                    bestPlanet = planet;
                }
            }
        }

        return { planet: bestPlanet, score: maxScore };
    }
}
