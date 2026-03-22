'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/session-context';
import { FeedManager } from '@/lib/feed-manager';
import { generateHoroscope } from '@/ai/flows/generate-horoscope';
import { readTodayHoroscope, writeHoroscope, readVibeVector } from '@/lib/lexicon-client';
import type { VibeVector } from '@/types';
import { AppBskyFeedPost } from '@atproto/api';

export default function HoroscopePageClient() {
  const router = useRouter();
  const { session, agent } = useSession();
  const [loading, setLoading] = useState(true);
  const [horoscope, setHoroscope] = useState<{ horoscope: string; theme: string } | null>(null);

  const fetchHoroscope = useCallback(async () => {
    if (!agent || !session) return;

    try {
      // Check PDS for today's horoscope first
      const pdsHoroscope = await readTodayHoroscope(agent, session.did);
      if (pdsHoroscope) {
        setHoroscope({ horoscope: pdsHoroscope.horoscope, theme: pdsHoroscope.theme });
        setLoading(false);
        return;
      }

      // Fall back to localStorage
      const today = new Date().toISOString().split('T')[0];
      const stored = localStorage.getItem(`aurascopes-horoscope-${today}`);
      if (stored) {
        setHoroscope(JSON.parse(stored));
        setLoading(false);
        return;
      }

      setLoading(true);
      const feedManager = new FeedManager(agent);
      const posts = await feedManager.aggregateFeeds({ limit: 20 });

      const postTexts = posts
        .map(p => (p.post.record as AppBskyFeedPost.Record)?.text)
        .filter(t => t && t.length > 20)
        .slice(0, 10);

      // Get user vibe from PDS, fall back to sessionStorage
      let vibe: VibeVector | undefined;
      const pdsVibe = await readVibeVector(agent, session.did);
      if (pdsVibe) {
        vibe = pdsVibe;
      } else {
        const storedVibe = sessionStorage.getItem('vibeVector');
        if (storedVibe) {
          try { vibe = JSON.parse(storedVibe); } catch { /* ignore */ }
        }
      }

      const result = await generateHoroscope({
        posts: postTexts,
        vibe: vibe
      });

      setHoroscope(result);
      localStorage.setItem(`aurascopes-horoscope-${today}`, JSON.stringify(result));
      // Persist to PDS in background
      writeHoroscope(agent, result, vibe).catch(() => {});

    } catch (error) {
      console.error("Failed to generate horoscope:", error);
      setHoroscope({
        horoscope: "The cosmic winds are silent right now. Listen to your own heartbeat.",
        theme: "Inner Silence"
      });
    } finally {
      setLoading(false);
    }
  }, [agent, session]);

  useEffect(() => {
    if (session) {
      fetchHoroscope();
    }
  }, [session, fetchHoroscope]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
        <Sparkles className="w-16 h-16 text-primary animate-spin-slow" />
        <h2 className="text-3xl font-serif italic text-primary">Consulting the Stars...</h2>
        <p className="text-muted-foreground text-lg max-w-md">We are weaving the threads of the atmosphere into your daily guidance.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] w-full max-w-4xl mx-auto text-center space-y-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="space-y-6"
      >
        <span className="inline-block px-4 py-1 rounded-full border border-primary/20 bg-primary/5 text-primary text-sm font-medium tracking-wider uppercase">
            Daily Horoscope
        </span>
        <h1 className="text-6xl md:text-8xl font-serif italic text-primary text-glow">
          {horoscope?.theme}
        </h1>
        <p className="text-xl md:text-2xl font-serif text-foreground/80 leading-relaxed max-w-2xl mx-auto">
          {horoscope?.horoscope}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.8 }}
      >
        <Button
            onClick={() => router.push('/dashboard')}
            className="group text-lg px-8 py-6 rounded-full bg-accent text-accent-foreground hover:bg-accent/80 transition-all shadow-xl shadow-black/20"
        >
            Reveal Your Cards
            <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </Button>
      </motion.div>
    </div>
  );
}
