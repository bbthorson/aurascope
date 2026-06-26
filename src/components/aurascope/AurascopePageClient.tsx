'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { useSession } from '@/lib/session-context';
import { FeedManager } from '@/lib/feed-manager';
import { generateHoroscope, type GenerateHoroscopeOutput } from '@/ai/flows/generate-horoscope';
import { readTodayHoroscope, writeHoroscope, readVibeVector, readVocabulary } from '@/lib/lexicon-client';
import AuraBackground from '@/components/dashboard/AuraBackground';
import AuraProfile from '@/components/dashboard/AuraProfile';
import MiniTarotCard from '@/components/grimoire/MiniTarotCard';
import type { VibeVector, Post, PlanetKey, VocabularyTerm } from '@/types';
import { AppBskyFeedPost, AppBskyFeedDefs } from '@atproto/api';
import { PLANET_PATTERNS, ALL_PLANETS_REGEX, KEYWORD_TO_PLANET } from '@/lib/constants';

function heuristicScorePost(text: string, vibeVector: VibeVector, vocabulary?: VocabularyTerm[] | null): { planet: PlanetKey | null; score: number } {
  const matches = text.match(ALL_PLANETS_REGEX);
  if (!matches || matches.length === 0) return { planet: null, score: 0 };

  const scores: Record<string, number> = {};
  for (const match of matches) {
    const planet = KEYWORD_TO_PLANET.get(match.toLowerCase());
    if (planet) scores[planet] = (scores[planet] || 0) + 1;
  }

  let topPlanet: PlanetKey | null = null;
  let topScore = 0;
  for (const [planet, score] of Object.entries(scores)) {
    const weighted = score * (1 + (vibeVector[planet as PlanetKey] || 0.1));
    if (weighted > topScore) {
      topScore = weighted;
      topPlanet = planet as PlanetKey;
    }
  }

  // Apply custom vocabulary weights
  if (vocabulary && vocabulary.length > 0) {
    let vocabMultiplier = 1.0;
    const lowerText = text.toLowerCase();
    for (const item of vocabulary) {
      if (lowerText.includes(item.term.toLowerCase())) {
        vocabMultiplier += item.weight;
      }
    }
    topScore = topScore * Math.max(0.0, vocabMultiplier);
  }

  return { planet: topPlanet, score: topScore };
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15, delayChildren: 0.2 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
};

export default function AurascopePageClient() {
  const router = useRouter();
  const { session, agent } = useSession();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [horoscope, setHoroscope] = useState<GenerateHoroscopeOutput | null>(null);
  const [vibeVector, setVibeVector] = useState<VibeVector | null>(null);
  const [resonantPosts, setResonantPosts] = useState<Post[]>([]);
  const [archetype, setArchetype] = useState('Cosmic Wanderer');

  const fetchAurascope = useCallback(async () => {
    if (!agent || !session) return;

    try {
      // Load vibe vector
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

      if (!vibe) {
        router.replace('/calibration');
        return;
      }

      setVibeVector(vibe);
      setArchetype(sessionStorage.getItem('archetype') || 'Cosmic Wanderer');

      // Fetch vocabulary from PDS
      const vocabulary = await readVocabulary(agent, session.did).catch(() => null);

      // Check PDS for today's horoscope
      const pdsHoroscope = await readTodayHoroscope(agent, session.did);
      if (pdsHoroscope) {
        setHoroscope({
          horoscope: pdsHoroscope.horoscope,
          theme: pdsHoroscope.theme,
          mantra: (pdsHoroscope as Record<string, unknown>).mantra as string || 'Trust the unseen path',
          luckyPlanet: ((pdsHoroscope as Record<string, unknown>).luckyPlanet as PlanetKey) || 'moon',
        });
      }

      // Fetch posts for resonant cards (and for horoscope generation if needed)
      const feedManager = new FeedManager(agent);
      const posts = await feedManager.aggregateFeeds({ limit: 20 });

      // Build resonant post cards using heuristic scoring
      const scored = posts
        .map(p => {
          const record = p.post.record as AppBskyFeedPost.Record;
          const text = record?.text || '';
          if (text.length < 20) return null;
          const { planet, score } = heuristicScorePost(text, vibe!, vocabulary);
          if (!planet || score === 0) return null;
          return {
            post: p,
            planet,
            score,
            text,
            record,
          };
        })
        .filter(Boolean)
        .sort((a, b) => b!.score - a!.score)
        .slice(0, 5);

      const resonant: Post[] = scored.map(s => ({
        uri: s!.post.post.uri,
        text: s!.text,
        created_at: s!.record.createdAt,
        planet_label: (s!.planet.charAt(0).toUpperCase() + s!.planet.slice(1)) as Post['planet_label'],
        vibe_score: Math.min(s!.score * 0.3, 1),
        resonance_explanation: 'Aligned with your cosmic resonance.',
        author: {
          handle: s!.post.post.author.handle,
          displayName: s!.post.post.author.displayName,
          avatar: s!.post.post.author.avatar,
        },
      }));
      setResonantPosts(resonant);

      // Generate horoscope if not cached
      if (!pdsHoroscope) {
        const today = new Date().toISOString().split('T')[0];
        const stored = localStorage.getItem(`aurascopes-horoscope-${today}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          setHoroscope({
            horoscope: parsed.horoscope,
            theme: parsed.theme,
            mantra: parsed.mantra || 'Trust the unseen path',
            luckyPlanet: parsed.luckyPlanet || 'moon',
          });
        } else {
          const postTexts = posts
            .map(p => (p.post.record as AppBskyFeedPost.Record)?.text)
            .filter(t => t && t.length > 20)
            .slice(0, 10);

          const result = await generateHoroscope({ posts: postTexts, vibe });
          setHoroscope(result);
          localStorage.setItem(`aurascopes-horoscope-${today}`, JSON.stringify(result));
          writeHoroscope(agent, result, vibe).catch(() => {});
        }
      }
    } catch (error) {
      console.error('Failed to generate aurascope:', error);
      toast({
        title: 'Cosmic interference',
        description: 'Couldn\u2019t reach the stars. Showing a cached reading.',
      });
      setHoroscope({
        horoscope: 'The cosmic winds are silent right now. Listen to your own heartbeat.',
        theme: 'Inner Silence',
        mantra: 'Be still and listen',
        luckyPlanet: 'moon',
      });
    } finally {
      setLoading(false);
    }
  }, [agent, session, router]);

  useEffect(() => {
    if (session === undefined) return;
    if (!session) { router.replace('/login'); return; }
    fetchAurascope();
  }, [session, fetchAurascope, router]);

  if (loading || !horoscope || !vibeVector) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
        <Sparkles className="w-16 h-16 text-accent animate-spin-slow" />
        <h2 className="text-3xl font-serif italic text-foreground">Consulting the Stars...</h2>
        <p className="text-muted-foreground text-lg max-w-md">Weaving the threads of the atmosphere into your daily guidance.</p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <AuraBackground vibe={vibeVector} />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 flex flex-col items-center w-full max-w-2xl mx-auto text-center space-y-10 py-8"
      >
        {/* Daily badge */}
        <motion.div variants={itemVariants}>
          <span className="inline-block px-4 py-1 rounded-full border border-accent/20 bg-accent/5 text-accent text-[10px] font-medium tracking-[0.25em] uppercase">
            Daily Aurascope
          </span>
        </motion.div>

        {/* Theme */}
        <motion.h1
          variants={itemVariants}
          className="text-6xl md:text-8xl font-serif italic text-foreground text-glow-gold leading-tight"
        >
          {horoscope.theme}
        </motion.h1>

        {/* Mantra */}
        <motion.p
          variants={itemVariants}
          className="text-lg md:text-xl font-serif italic text-muted-foreground tracking-wide"
        >
          &ldquo;{horoscope.mantra}&rdquo;
        </motion.p>

        {/* Horoscope text */}
        <motion.p
          variants={itemVariants}
          className="text-xl md:text-2xl font-serif text-foreground/80 leading-relaxed max-w-xl"
        >
          {horoscope.horoscope}
        </motion.p>

        {/* Vibe snapshot */}
        <motion.div variants={itemVariants} className="w-full max-w-sm">
          <AuraProfile archetype={archetype} vibeVector={vibeVector} />
        </motion.div>

        {/* Resonant cards */}
        {resonantPosts.length > 0 && (
          <motion.div variants={itemVariants} className="w-full space-y-4">
            <p className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground">
              Resonant Transmissions
            </p>
            <TooltipProvider>
              <div className="grid grid-cols-1 gap-4 max-w-sm mx-auto">
                {resonantPosts.slice(0, 3).map(post => (
                  <MiniTarotCard key={post.uri} post={post} />
                ))}
              </div>
            </TooltipProvider>
          </motion.div>
        )}

        {/* Actions */}
        <motion.div variants={itemVariants} className="flex flex-col items-center gap-4">
          <Button
            onClick={() => router.push('/feed')}
            className="group text-lg px-8 py-6 rounded-full bg-accent text-accent-foreground hover:bg-accent/80 transition-all shadow-xl shadow-black/20"
          >
            Enter the Feed
            <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Button>
          <button
            onClick={() => {
              const text = `${horoscope.theme} — "${horoscope.mantra}"\n\n${horoscope.horoscope}\n\nMy daily Aurascope`;
              const url = 'https://aura.scope.cards';
              window.open(
                `https://bsky.app/intent/compose?text=${encodeURIComponent(text + '\n\n' + url)}`,
                '_blank'
              );
            }}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground text-xs tracking-widest uppercase transition-colors"
          >
            <Share2 size={14} />
            Share to Bluesky
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}
