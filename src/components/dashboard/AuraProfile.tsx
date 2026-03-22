'use client';

import { Card } from '@/components/ui/card';
import {
  Mars,
  Venus,
  Mercury,
  Moon,
  Saturn,
  PlanetIconProps,
} from '@/components/icons/PlanetIcons';
import type { VibeVector } from '@/types';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { useId, memo } from 'react';

const planetDetails: {
  [key in keyof VibeVector]: {
    icon: React.FC<PlanetIconProps>;
    name: string;
    color: string;
  };
} = {
  mars: { icon: Mars, name: 'Mars', color: 'bg-mars' },
  venus: { icon: Venus, name: 'Venus', color: 'bg-venus' },
  mercury: { icon: Mercury, name: 'Mercury', color: 'bg-mercury' },
  moon: { icon: Moon, name: 'Moon', color: 'bg-moon' },
  saturn: { icon: Saturn, name: 'Saturn', color: 'bg-saturn' },
};

function AuraProfile({
  archetype,
  vibeVector,
}: {
  archetype: string;
  vibeVector: VibeVector;
}) {
  const uniqueId = useId();
  const sortedVibes = (
    Object.entries(vibeVector) as [keyof VibeVector, number][]
  ).sort((a, b) => b[1] - a[1]);

  return (
    <Card className="bg-card/80 backdrop-blur-xl p-6 border-border card-glow">
      <div className="text-center mb-6">
        <p className="text-xs tracking-widest uppercase text-muted-foreground">
          Your Archetype
        </p>
        <h2 className="text-2xl font-serif italic text-foreground text-glow-gold">
          {archetype}
        </h2>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs tracking-widest uppercase text-muted-foreground text-center font-normal">
          Vibe Vector
        </h3>
        <div className="space-y-2">
          {sortedVibes.map(([planet, score]) => {
            const PlanetIcon = planetDetails[planet].icon;
            const labelId = `${uniqueId}-${planet}`;
            return (
              <div key={planet} className="grid grid-cols-5 items-center gap-2 text-sm">
                <div className="col-span-1 flex items-center gap-2 text-foreground/80" id={labelId}>
                  <PlanetIcon className="h-4 w-4" />
                  <span className='capitalize'>{planet}</span>
                </div>
                <div className="col-span-3">
                  <div
                    className="w-full bg-white/10 rounded-full h-2"
                    role="progressbar"
                    aria-valuenow={Math.round(score * 100)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-labelledby={labelId}
                  >
                    <motion.div
                      className={cn(
                        'h-2 rounded-full',
                        planetDetails[planet].color
                      )}
                      initial={{ width: 0 }}
                      animate={{ width: `${score * 100}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                    />
                  </div>
                </div>
                <div className="col-span-1 text-right text-muted-foreground text-xs font-mono" aria-hidden="true">
                    {(score * 100).toFixed(0)}%
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

// Optimization: Memoize to prevent re-renders when parent state updates (e.g. card swipes)
export default memo(AuraProfile);
