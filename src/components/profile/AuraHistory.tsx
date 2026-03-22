'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { useSession } from '@/lib/session-context';
import { listHoroscopes, type HoroscopeEntry } from '@/lib/lexicon-client';
import type { VibeVector, PlanetKey } from '@/types';

const PLANET_COLORS: Record<PlanetKey, string> = {
  mars: 'bg-red-500',
  venus: 'bg-pink-400',
  mercury: 'bg-yellow-500',
  moon: 'bg-sky-300',
  saturn: 'bg-saturn',
};

export default function AuraHistory() {
  const { session, agent } = useSession();
  const [entries, setEntries] = useState<HoroscopeEntry[]>([]);

  useEffect(() => {
    if (!agent || !session) return;
    listHoroscopes(agent, session.did, 7).then(setEntries);
  }, [agent, session]);

  if (entries.length === 0) return null;

  const withSnapshots = entries.filter(e => e.vibeSnapshot);
  if (withSnapshots.length === 0) return null;

  return (
    <Card className="bg-card/80 backdrop-blur-sm border-border p-4 space-y-3">
      <h3 className="text-xs tracking-widest uppercase text-muted-foreground text-center">
        Aura History
      </h3>
      <div className="space-y-2">
        {withSnapshots.map(entry => {
          const date = new Date(entry.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          });
          const vibe = entry.vibeSnapshot!;
          const planets = Object.entries(vibe) as [PlanetKey, number][];

          return (
            <div key={entry.rkey} className="flex items-center gap-3">
              <span className="text-[10px] text-muted-foreground w-12 text-right shrink-0">{date}</span>
              <div className="flex-1 flex h-3 rounded-full overflow-hidden bg-white/5">
                {planets.map(([planet, val]) => (
                  <div
                    key={planet}
                    className={`${PLANET_COLORS[planet]} transition-all duration-500`}
                    style={{ width: `${val * 100}%` }}
                    title={`${planet}: ${(val * 100).toFixed(0)}%`}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
