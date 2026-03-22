'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import { AppBskyFeedDefs, AppBskyFeedPost } from '@atproto/api';
import type { VibeVector, PlanetKey } from '@/types';
import { PLANET_PATTERNS } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import { useSession } from '@/lib/session-context';
import { writeVibeVector, readVibeVector } from '@/lib/lexicon-client';

/**
 * Hook that manages vibe vector state and updates it based on feed interactions.
 * Extracts the handleInteraction pattern from DashboardClient for reuse.
 */
export function useVibeInteraction(initialVibeVector: VibeVector) {
  const [vibeVector, setVibeVector] = useState<VibeVector>(initialVibeVector);
  const accumulatedVibeShift = useRef<Partial<VibeVector>>({});
  const initialVectorRef = useRef<VibeVector>(initialVibeVector);
  const { toast } = useToast();
  const { agent } = useSession();

  // Track session start vector for delta display
  useEffect(() => {
    initialVectorRef.current = initialVibeVector;
    setVibeVector(initialVibeVector);
  }, [initialVibeVector]);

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
  }, [toast, agent]);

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
