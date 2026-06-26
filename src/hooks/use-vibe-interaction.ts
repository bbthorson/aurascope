'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import { AppBskyFeedDefs, AppBskyFeedPost } from '@atproto/api';
import type { VibeVector, PlanetKey, VocabularyTerm } from '@/types';
import { PLANET_PATTERNS } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import { useSession } from '@/lib/session-context';
import { writeVibeVector, readVibeVector, readVocabulary, writeVocabulary } from '@/lib/lexicon-client';

function extractKeywords(text: string): string[] {
  const stopWords = new Set([
    'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'arent', 'as', 'at',
    'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'cant', 'cannot',
    'could', 'couldnt', 'did', 'didnt', 'do', 'does', 'doesnt', 'doing', 'dont', 'down', 'during', 'each',
    'few', 'for', 'from', 'further', 'had', 'hadnt', 'has', 'hasnt', 'have', 'havent', 'having', 'he', 'hed',
    'hell', 'hes', 'her', 'here', 'heres', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'hows', 'i',
    'id', 'ill', 'im', 'ive', 'if', 'in', 'into', 'is', 'isnt', 'it', 'its', 'itself', 'lets', 'me', 'more',
    'most', 'mustnt', 'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other',
    'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'shant', 'she', 'shed', 'shell', 'shes',
    'should', 'shouldnt', 'so', 'some', 'such', 'than', 'that', 'thats', 'the', 'their', 'theirs', 'them',
    'themselves', 'then', 'there', 'theres', 'these', 'they', 'theyd', 'theyll', 'theyre', 'theyve', 'this',
    'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'wasnt', 'we', 'wed', 'well',
    'were', 'weve', 'werent', 'what', 'whats', 'when', 'whens', 'where', 'wheres', 'which', 'while', 'who',
    'whos', 'whom', 'why', 'whys', 'with', 'wont', 'would', 'wouldnt', 'you', 'youd', 'youll', 'youre',
    'youve', 'your', 'yours', 'yourself', 'yourselves', 'post', 'bluesky'
  ]);
  
  const words = text
    .toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'\n]/g, " ")
    .split(/\s+/);
  
  const keywords = new Set<string>();
  for (const word of words) {
    const cleaned = word.trim();
    if (cleaned.length > 4 && !stopWords.has(cleaned) && !/^\d+$/.test(cleaned)) {
      keywords.add(cleaned);
    }
  }
  return Array.from(keywords);
}

/**
 * Hook that manages vibe vector state and updates it based on feed interactions.
 * Extracts the handleInteraction pattern from DashboardClient for reuse.
 */
export function useVibeInteraction(initialVibeVector: VibeVector) {
  const [vibeVector, setVibeVector] = useState<VibeVector>(initialVibeVector);
  const [vocabulary, setVocabulary] = useState<VocabularyTerm[]>([]);
  const accumulatedVibeShift = useRef<Partial<VibeVector>>({});
  const initialVectorRef = useRef<VibeVector>(initialVibeVector);
  const { toast } = useToast();
  const { agent } = useSession();

  // Track session start vector for delta display
  useEffect(() => {
    initialVectorRef.current = initialVibeVector;
    setVibeVector(initialVibeVector);
  }, [initialVibeVector]);

  // Load vocabulary from PDS on mount
  useEffect(() => {
    if (agent && agent.did) {
      readVocabulary(agent, agent.did)
        .then((vocab) => {
          if (vocab) setVocabulary(vocab);
        })
        .catch(() => {});
    }
  }, [agent]);

  const handleInteraction = useCallback((post: AppBskyFeedDefs.PostView, type: 'like' | 'repost' | 'reply') => {
    const text = (post.record as AppBskyFeedPost.Record).text || '';
    let detectedPlanet: PlanetKey | null = null;

    for (const { planet, regex } of PLANET_PATTERNS) {
      if (regex.test(text)) {
        detectedPlanet = planet;
        break;
      }
    }

    if (!detectedPlanet) detectedPlanet = 'moon';

    let boostAmount = 0.0;
    switch (type) {
      case 'like': boostAmount = 0.05; break;
      case 'reply': boostAmount = 0.08; break;
      case 'repost': boostAmount = 0.10; break;
    }

    // --- Update Vocabulary ---
    if (agent) {
      const postKeywords = extractKeywords(text);
      let vocabUpdated = false;
      const updatedVocab = vocabulary.map(vocabTerm => {
        if (postKeywords.includes(vocabTerm.term.toLowerCase())) {
          vocabUpdated = true;
          return {
            ...vocabTerm,
            weight: parseFloat(Math.min(1.0, vocabTerm.weight + boostAmount).toFixed(2))
          };
        }
        return vocabTerm;
      });

      // Limit vocabulary size to 100 to prevent token exhaustion/PDS bloat
      if (updatedVocab.length < 100) {
        for (const kw of postKeywords) {
          const lowerKw = kw.toLowerCase();
          const exists = updatedVocab.some(t => t.term.toLowerCase() === lowerKw);
          if (!exists) {
            vocabUpdated = true;
            updatedVocab.push({
              term: kw,
              weight: boostAmount,
              planet: (detectedPlanet.charAt(0).toUpperCase() + detectedPlanet.slice(1)) as any
            });
          }
        }
      }

      if (vocabUpdated) {
        setVocabulary(updatedVocab);
        writeVocabulary(agent, updatedVocab).catch((err) =>
          console.warn('Could not update vocabulary in PDS:', err)
        );
      }
    }

    accumulatedVibeShift.current[detectedPlanet] = (accumulatedVibeShift.current[detectedPlanet] || 0) + boostAmount;

    const currentShift = accumulatedVibeShift.current[detectedPlanet] || 0;
    if (currentShift > 0.1) {
      setVibeVector(prev => {
        const next = { ...prev };
        next[detectedPlanet!] += currentShift;

        const total = Object.values(next).reduce((sum, v) => sum + v, 0);
        if (total > 0) {
          for (const key in next) {
            next[key as PlanetKey] /= total;
            next[key as PlanetKey] = parseFloat(next[key as PlanetKey].toFixed(3));
          }
        }

        // Persist to PDS in background
        if (agent) {
          writeVibeVector(agent, next).catch(() => {});
        }
        // Persist to sessionStorage for cross-tab consistency
        sessionStorage.setItem('vibeVector', JSON.stringify(next));

        return next;
      });

      accumulatedVibeShift.current[detectedPlanet] = 0;

      toast({
        title: "Your Aura Shifts...",
        description: `Engagement with ${detectedPlanet} energy has altered your resonance.`,
      });
    }
  }, [toast, agent, vocabulary]);

  // Compute session delta for display
  const sessionDelta = useCallback((): Partial<Record<PlanetKey, number>> => {
    const delta: Partial<Record<PlanetKey, number>> = {};
    for (const key of Object.keys(vibeVector) as PlanetKey[]) {
      const diff = vibeVector[key] - initialVectorRef.current[key];
      if (Math.abs(diff) > 0.005) {
        delta[key] = parseFloat(diff.toFixed(3));
      }
    }
    return delta;
  }, [vibeVector]);

  return {
    vibeVector,
    setVibeVector,
    handleInteraction,
    sessionDelta,
  };
}
