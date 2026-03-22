'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Filter, List } from 'lucide-react';
import { motion } from 'framer-motion';
import { AppBskyFeedDefs, AppBskyFeedPost } from '@atproto/api';
import SocialFeed from '@/components/community/SocialFeed';
import FeedEndState from '@/components/feed/FeedEndState';
import { FeedManager } from '@/lib/feed-manager';
import { useSession } from '@/lib/session-context';
import { useVibeInteraction } from '@/hooks/use-vibe-interaction';
import { readVibeVector } from '@/lib/lexicon-client';
import { useToast } from '@/hooks/use-toast';
import { ALL_PLANETS_REGEX, KEYWORD_TO_PLANET } from '@/lib/constants';
import type { VibeVector, PlanetKey } from '@/types';

function scorePost(text: string, vibeVector: VibeVector): number {
  const matches = text.match(ALL_PLANETS_REGEX);
  if (!matches || matches.length === 0) return 0;

  let totalScore = 0;
  for (const match of matches) {
    const planet = KEYWORD_TO_PLANET.get(match.toLowerCase());
    if (planet) {
      totalScore += 1 * (1 + (vibeVector[planet] || 0.1));
    }
  }
  return totalScore;
}

export default function FeedPageClient() {
  const router = useRouter();
  const { session, agent } = useSession();
  const { toast } = useToast();
  const [allPosts, setAllPosts] = useState<AppBskyFeedDefs.FeedViewPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialVibeVector, setInitialVibeVector] = useState<VibeVector | null>(null);
  const [mode, setMode] = useState<'digest' | 'full'>('digest');

  const { vibeVector, handleInteraction, sessionDelta } = useVibeInteraction(
    initialVibeVector || { mars: 0.2, venus: 0.2, mercury: 0.2, moon: 0.2, saturn: 0.2 }
  );

  // Load vibe vector
  useEffect(() => {
    if (session === undefined) return;
    if (!session) { router.replace('/login'); return; }

    async function loadVibe() {
      if (agent && session) {
        const pdsVibe = await readVibeVector(agent, session.did);
        if (pdsVibe) {
          setInitialVibeVector(pdsVibe);
          return;
        }
      }
      const stored = sessionStorage.getItem('vibeVector');
      if (stored) {
        try {
          setInitialVibeVector(JSON.parse(stored));
          return;
        } catch { /* ignore */ }
      }
      router.replace('/calibration');
    }
    loadVibe();
  }, [session, agent, router]);

  // Fetch posts
  const fetchFeed = useCallback(async () => {
    if (!agent) return;
    setLoading(true);
    try {
      const feedManager = new FeedManager(agent);
      const posts = await feedManager.aggregateFeeds({ limit: 50 });
      const valid = posts.filter(p => (p.post.record as AppBskyFeedPost.Record)?.text);
      setAllPosts(valid);
    } catch (error) {
      console.error('Failed to fetch feed:', error);
      toast({
        title: 'Feed unavailable',
        description: 'Couldn\u2019t load your feed. Pull down to try again.',
      });
    } finally {
      setLoading(false);
    }
  }, [agent]);

  useEffect(() => {
    if (initialVibeVector && agent) {
      fetchFeed();
    }
  }, [initialVibeVector, agent, fetchFeed]);

  // Digest: score and rank posts, take top 25
  const digestPosts = useMemo(() => {
    if (!vibeVector || allPosts.length === 0) return [];

    const scored = allPosts.map(p => {
      const text = (p.post.record as AppBskyFeedPost.Record)?.text || '';
      return { post: p, score: scorePost(text, vibeVector) };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 25).map(s => s.post);
  }, [allPosts, vibeVector]);

  const displayPosts = mode === 'digest' ? digestPosts : allPosts;

  if (loading && allPosts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <Sparkles className="w-12 h-12 text-accent animate-spin-slow" />
        <h2 className="text-2xl font-serif italic text-foreground">Tuning into the Ether...</h2>
        <p className="text-muted-foreground">Filtering the cosmic noise for your signal.</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm mx-auto space-y-4">
      {/* Mode toggle */}
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={() => setMode('digest')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs tracking-widest uppercase transition-all ${
            mode === 'digest'
              ? 'bg-accent/15 text-accent border border-accent/30'
              : 'text-muted-foreground hover:text-foreground border border-transparent'
          }`}
        >
          <Filter size={12} />
          Digest
        </button>
        <button
          onClick={() => setMode('full')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs tracking-widest uppercase transition-all ${
            mode === 'full'
              ? 'bg-accent/15 text-accent border border-accent/30'
              : 'text-muted-foreground hover:text-foreground border border-transparent'
          }`}
        >
          <List size={12} />
          Full Feed
        </button>
      </div>

      {mode === 'digest' && (
        <p className="text-center text-[10px] tracking-[0.2em] uppercase text-muted-foreground/60">
          {digestPosts.length} posts aligned with your aura
        </p>
      )}

      <SocialFeed
        posts={displayPosts}
        onInteraction={handleInteraction}
        finite={mode === 'digest'}
      />

      {mode === 'digest' && digestPosts.length > 0 && (
        <FeedEndState sessionDelta={sessionDelta()} />
      )}
    </div>
  );
}
