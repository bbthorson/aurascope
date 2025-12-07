
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Post, VibeVector } from '@/types';
import { Mars, Venus, Mercury, Moon, Saturn, PlanetIconProps, Bookmark } from '@/components/icons/PlanetIcons';
import { cn } from '@/lib/utils';
import { Button } from '../ui/button';

const planetDetails: { [key: string]: { icon: React.FC<PlanetIconProps>; color: string; style: string, explanation: string } } = {
  Mars: { icon: Mars, color: 'mars', style: 'border-mars text-mars shadow-mars/40', explanation: "This message carries the energy of action and drive." },
  Venus: { icon: Venus, color: 'venus', style: 'border-venus text-venus shadow-venus/40', explanation: "This message carries the energy of love and beauty." },
  Mercury: { icon: Mercury, color: 'mercury', style: 'border-mercury text-mercury shadow-mercury/40', explanation: "This message carries the energy of communication and chaos." },
  Moon: { icon: Moon, color: 'moon', style: 'border-moon text-moon shadow-moon/40', explanation: "This message carries the energy of emotion and intuition." },
  Saturn: { icon: Saturn, color: 'saturn', style: 'border-saturn text-saturn shadow-saturn/40', explanation: "This message carries the energy of structure and discipline." },
};

export default function TarotCard({ post, isStatic = false, onSavePost }: { post: Post; vibeVector: VibeVector; isStatic?: boolean; onSavePost?: (post: Post) => void; }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const details = planetDetails[post.planet_label] || planetDetails.Mercury;
  const PlanetIcon = details.icon;

  const handleFlip = () => {
    if (isStatic) return;
    setIsFlipped(!isFlipped);
  };
  
  if (isStatic) {
    return (
      <Card className="group relative w-full p-6 overflow-hidden rounded-2xl border-2 border-stone-200 bg-white/30 backdrop-blur-sm shadow-lg">
         <div className="absolute -inset-4 opacity-10" style={{background: `radial-gradient(circle at 10% 20%, hsl(var(--${details.color})) 0%, transparent 50%)`}}></div>
         
         {onSavePost && (
            <Button 
              size="icon"
              variant="ghost"
              className="absolute top-4 right-4 z-20 h-8 w-8 rounded-full text-stone-400 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-stone-800/10 hover:text-stone-700"
              onClick={() => onSavePost(post)}
            >
              <Bookmark className="h-5 w-5" />
            </Button>
         )}

          <CardContent className="relative z-10 p-0 text-stone-800">
            <p className="text-xl md:text-2xl font-serif leading-relaxed">{post.text}</p>
          </CardContent>
          <div className="relative z-10 flex items-center justify-between mt-6">
              <Badge variant="outline" className="border-stone-400/50 bg-transparent text-stone-500">{post.planet_label}</Badge>
              <PlanetIcon className={cn("h-8 w-8", `text-${details.color}`)} />
          </div>
      </Card>
    )
  }

  return (
    <div
      className={cn("h-[450px] w-full max-w-sm mx-auto", !isStatic && "cursor-pointer group")}
      onClick={handleFlip}
      style={{ perspective: 1000 }}
    >
      <motion.div
        className="relative h-full w-full"
        style={{ transformStyle: 'preserve-3d' }}
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 100, damping: 15 }}
      >
        {/* Card Front */}
        <div className="absolute h-full w-full" style={{ backfaceVisibility: 'hidden' }}>
          <Card className={cn(
            "relative h-full w-full flex flex-col justify-between p-6 overflow-hidden rounded-3xl border-2 bg-background/50 backdrop-blur-sm shadow-lg",
            details.style
          )}>
            <div className="absolute -inset-2 opacity-20" style={{background: `radial-gradient(circle at 70% 20%, hsl(var(--${details.color})) 0%, transparent 40%)`}}></div>

            <CardContent className="relative z-10 p-0 text-foreground">
              <p className="text-xl md:text-2xl font-body leading-relaxed">{post.text}</p>
            </CardContent>
            
            <div className="relative z-10 flex items-center justify-between">
                <Badge variant="outline" className="border-current/50 bg-transparent">{post.planet_label}</Badge>
                <PlanetIcon className="h-8 w-8" />
            </div>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">Click to see why</div>
          </Card>
        </div>

        {/* Card Back */}
        <div className="absolute h-full w-full" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            <Card className={cn(
                "relative h-full w-full flex flex-col items-center justify-center text-center p-6 rounded-3xl border-2 bg-background/80 backdrop-blur-sm",
                details.style
            )}>
                 <div className="absolute -inset-2 opacity-20" style={{background: `radial-gradient(circle at 30% 80%, hsl(var(--${details.color})) 0%, transparent 40%)`}}></div>
                 <PlanetIcon className="h-16 w-16 mb-6" />
                 <p className="relative z-10 text-lg leading-loose font-headline">This was selected for its <span className="text-current font-bold">{details.planet_label}</span> energy.</p>
                 <p className="relative z-10 mt-4 text-muted-foreground">{details.explanation}</p>
                 <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-muted-foreground">Click to flip back</div>
            </Card>
        </div>
      </motion.div>
    </div>
  );
}
