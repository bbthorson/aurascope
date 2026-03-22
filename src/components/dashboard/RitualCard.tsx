'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, Ghost } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getPlanetDetails } from '@/lib/planet-utils';
import type { Post } from '@/types';
import Image from 'next/image';
import ParticleExplosion from '@/components/ui/particle-explosion';

interface RitualCardProps {
    post: Post;
    onKeep: () => void;
    onRelease: () => void;
}

const cardFlipVariants = {
    front: { rotateY: 0 },
    back: { rotateY: 180 },
};

export default function RitualCard({ post, onKeep, onRelease }: RitualCardProps) {
    const [isFlipped, setIsFlipped] = useState(false);
    const [isKeeping, setIsKeeping] = useState(false);
    const details = getPlanetDetails(post.planet_label);
    const PlanetIcon = details.icon;
    const planetVar = `--${post.planet_label.toLowerCase()}`;

    const handleFlip = () => {
        if (!isKeeping) {
            setIsFlipped(true);
        }
    };

    const handleKeep = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsKeeping(true);
    };

    const handleExplosionComplete = () => {
        setIsKeeping(false);
        onKeep();
    }

    // Determine target direction based on screen width (simple heuristic)
    // This runs on client side only effectively
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            {isKeeping && (
                <ParticleExplosion
                    color={`hsl(var(${planetVar}))`}
                    onComplete={handleExplosionComplete}
                    targetDirection={isDesktop ? 'left' : 'bottom'}
                />
            )}
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="relative w-full max-w-sm aspect-[2/3] perspective-1000"
            >
                <motion.div
                    className="w-full h-full transition-transform duration-700 transform-style-preserve-3d"
                    initial={false}
                    animate={isFlipped ? 'back' : 'front'}
                    variants={cardFlipVariants}
                >
                    {/* Front (Face Down) */}
                    <Card
                        className="absolute w-full h-full backface-hidden overflow-hidden bg-card border-border flex flex-col items-center justify-center cursor-pointer"
                        onClick={handleFlip}
                        style={{
                            borderColor: `hsl(var(${planetVar}) / 0.5)`,
                            boxShadow: `0 0 30px hsl(var(${planetVar}) / 0.2)`
                        }}
                    >
                        <div className="absolute inset-0 bg-grid-slate-900/[0.05] pointer-events-none"></div>
                        <div className="absolute inset-4 border-2 border-border opacity-50 rounded-lg pointer-events-none"></div>
                        <PlanetIcon
                            className="w-32 h-32 animate-pulse"
                            style={{ color: `hsl(var(${planetVar}))` }}
                        />
                        <p className="mt-8 font-serif italic text-muted-foreground">Tap to Reveal</p>
                    </Card>

                    {/* Back (Face Up / Revealed) */}
                    <Card
                        className="absolute w-full h-full backface-hidden overflow-hidden bg-card/90 border-border flex flex-col rotate-y-180"
                    >
                        {/* Header Image / Planet Context */}
                        <div className="relative h-32 w-full flex items-center justify-center overflow-hidden">
                             <div
                                className="absolute inset-0 opacity-20"
                                style={{ background: `radial-gradient(circle at 50% 50%, hsl(var(${planetVar})), transparent 70%)` }}
                             ></div>
                             <PlanetIcon className="w-16 h-16 relative z-10" style={{ color: `hsl(var(${planetVar}))` }} />
                             <div className="absolute bottom-2 left-4 z-10">
                                <p className="text-xs uppercase tracking-widest text-muted-foreground">Omen</p>
                                <p className="font-bold text-white shadow-black drop-shadow-md">{post.planet_label}</p>
                             </div>
                        </div>

                        {/* Content */}
                        <div className="flex-grow p-6 overflow-y-auto flex flex-col gap-4">
                             <div className="flex items-center gap-3">
                                {post.author.avatar && (
                                    <Image
                                        src={post.author.avatar}
                                        alt={post.author.handle}
                                        width={40}
                                        height={40}
                                        className="rounded-full border border-border"
                                    />
                                )}
                                <div>
                                    <p className="font-semibold text-foreground">{post.author.displayName || post.author.handle}</p>
                                    <p className="text-xs text-muted-foreground">@{post.author.handle}</p>
                                </div>
                             </div>

                             <p className="text-lg leading-relaxed font-serif text-foreground/80">
                                {post.text}
                             </p>

                             {/* Omen / Explanation */}
                             <div className="mt-auto pt-4 border-t border-border/50">
                                <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider">Why this vibe?</p>
                                <p className="text-sm text-muted-foreground italic">
                                    {details.explanation}
                                </p>
                             </div>
                        </div>

                        {/* Actions */}
                        <div className="flex p-4 gap-4 bg-black/30 backdrop-blur-md border-t border-border">
                            <Button
                                variant="outline"
                                className="flex-1 bg-transparent border-border text-muted-foreground hover:bg-white/10 hover:text-foreground"
                                onClick={(e) => { e.stopPropagation(); onRelease(); }}
                            >
                                <Ghost className="mr-2 h-4 w-4" />
                                Release
                            </Button>
                            <Button
                                variant="default"
                                className="flex-1 bg-accent text-accent-foreground hover:bg-accent/80"
                                onClick={handleKeep}
                            >
                                <Star className="mr-2 h-4 w-4" />
                                Keep
                            </Button>
                        </div>
                    </Card>
                </motion.div>
            </motion.div>
        </div>
    );
}
