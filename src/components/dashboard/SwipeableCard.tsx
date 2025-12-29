'use client';

import { useState } from 'react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { getPlanetDetails } from '@/lib/planet-utils';
import type { Post } from '@/types';
import Image from 'next/image';
import ParticleExplosion from '@/components/ui/particle-explosion';

interface SwipeableCardProps {
    post: Post;
    onKeep: () => void;
    onRelease: () => void;
}

const cardFlipVariants = {
    front: { rotateY: 0 },
    back: { rotateY: 180 },
};

const triggerHaptic = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(10);
    }
};

export default function SwipeableCard({ post, onKeep, onRelease }: SwipeableCardProps) {
    const [isFlipped, setIsFlipped] = useState(false);
    const [isKeeping, setIsKeeping] = useState(false);
    const [exitX, setExitX] = useState<number | null>(null);

    const x = useMotionValue(0);
    const rotate = useTransform(x, [-200, 200], [-25, 25]);
    const opacity = useTransform(x, [-200, -150, 0, 150, 200], [0.5, 1, 1, 1, 0.5]);

    const details = getPlanetDetails(post.planet_label);
    const PlanetIcon = details.icon;
    const planetVar = `--${post.planet_label.toLowerCase()}`;

    const handleFlip = () => {
        if (!isKeeping && !exitX) {
            setIsFlipped(!isFlipped);
        }
    };

    const handleDragEnd = (e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        const threshold = 100;
        if (info.offset.x > threshold) {
            // Swipe Right (Keep)
            triggerHaptic();
            setIsKeeping(true);
            setExitX(500);
        } else if (info.offset.x < -threshold) {
            // Swipe Left (Release)
            triggerHaptic();
            setExitX(-500);
            setTimeout(onRelease, 200); // Wait for animation
        }
    };

    const handleExplosionComplete = () => {
        onKeep();
    }

    // Determine target direction based on screen width (simple heuristic)
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (isKeeping || exitX) return;

        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleFlip();
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            triggerHaptic();
            setIsKeeping(true);
            setExitX(500);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            triggerHaptic();
            setExitX(-500);
            setTimeout(onRelease, 200);
        }
    };

    return (
        <div className="absolute inset-0 w-full h-full z-50">
             {isKeeping && (
                <ParticleExplosion
                    color={`hsl(var(${planetVar}))`}
                    onComplete={handleExplosionComplete}
                    targetDirection={isDesktop ? 'left' : 'bottom'}
                />
            )}
            <motion.div
                style={{ x, rotate, opacity }}
                drag={isKeeping || exitX ? false : "x"}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.7}
                onDragEnd={handleDragEnd}
                animate={exitX ? { x: exitX, opacity: 0 } : { x: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="w-full h-full perspective-1000 cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-900 rounded-xl"
                tabIndex={0}
                role="button"
                aria-label={`${isFlipped ? 'Revealed' : 'Hidden'} card for ${post.planet_label}. Press Enter to flip. Right Arrow to keep, Left Arrow to release.`}
                onKeyDown={handleKeyDown}
            >
                 <motion.div
                    className="w-full h-full transition-transform duration-700 transform-style-preserve-3d"
                    initial={false}
                    animate={isFlipped ? 'back' : 'front'}
                    variants={cardFlipVariants}
                >
                     {/* Front (Face Down) */}
                    <Card
                        className="absolute w-full h-full backface-hidden overflow-hidden bg-stone-900 border-stone-800 flex flex-col items-center justify-center"
                        onClick={handleFlip}
                        style={{
                            borderColor: `hsl(var(${planetVar}) / 0.5)`,
                            boxShadow: `0 0 30px hsl(var(${planetVar}) / 0.2)`
                        }}
                        // @ts-expect-error - React 19 'inert' support
                        inert={isFlipped ? true : undefined}
                        aria-hidden={isFlipped}
                    >
                         <div className="absolute inset-0 bg-grid-slate-900/[0.05] pointer-events-none"></div>
                         <div className="absolute inset-4 border-2 border-stone-800 opacity-50 rounded-lg pointer-events-none"></div>
                         <PlanetIcon
                            className="w-32 h-32 animate-pulse"
                            style={{ color: `hsl(var(${planetVar}))` }}
                        />
                        <div className="md:hidden flex flex-col items-center">
                            <p className="mt-8 font-serif italic text-stone-400">Tap to Flip</p>
                            <p className="absolute bottom-8 text-xs text-stone-500">Swipe Right to Keep, Left to Release</p>
                        </div>
                        <div className="hidden md:flex flex-col items-center">
                            <p className="mt-8 font-serif italic text-stone-400">Click or Space to Flip</p>
                            <div className="absolute bottom-8 flex gap-4 text-xs text-stone-500 items-center">
                                <span className="flex items-center gap-1"><span className="px-1.5 py-0.5 bg-stone-800/50 rounded border border-stone-700/50 text-[10px] font-sans">←</span> Release</span>
                                <span className="w-1 h-1 rounded-full bg-stone-700"></span>
                                <span className="flex items-center gap-1">Keep <span className="px-1.5 py-0.5 bg-stone-800/50 rounded border border-stone-700/50 text-[10px] font-sans">→</span></span>
                            </div>
                        </div>
                    </Card>

                    {/* Back (Face Up / Revealed) */}
                    <Card
                         className="absolute w-full h-full backface-hidden overflow-hidden bg-stone-950/90 border-stone-800 flex flex-col rotate-y-180"
                         onClick={handleFlip} // Allow flipping back
                         // @ts-expect-error - React 19 'inert' support
                         inert={!isFlipped ? true : undefined}
                         aria-hidden={!isFlipped}
                    >
                         {/* Header Image / Planet Context */}
                        <div className="relative h-32 w-full flex items-center justify-center overflow-hidden shrink-0">
                             <div
                                className="absolute inset-0 opacity-20"
                                style={{ background: `radial-gradient(circle at 50% 50%, hsl(var(${planetVar})), transparent 70%)` }}
                             ></div>
                             <PlanetIcon className="w-16 h-16 relative z-10" style={{ color: `hsl(var(${planetVar}))` }} />
                             <div className="absolute bottom-2 left-4 z-10">
                                <p className="text-xs uppercase tracking-widest text-stone-500">Omen</p>
                                <p className="font-bold text-white shadow-black drop-shadow-md">{post.planet_label}</p>
                             </div>
                        </div>

                        {/* Content */}
                         <div className="flex-grow p-6 overflow-y-auto flex flex-col gap-4 no-scrollbar">
                             <div className="flex items-center gap-3 shrink-0">
                                {post.author.avatar && (
                                    <Image
                                        src={post.author.avatar}
                                        alt={post.author.handle}
                                        width={40}
                                        height={40}
                                        className="rounded-full border border-stone-700"
                                    />
                                )}
                                <div>
                                    <p className="font-semibold text-stone-200">{post.author.displayName || post.author.handle}</p>
                                    <p className="text-xs text-stone-500">@{post.author.handle}</p>
                                </div>
                             </div>

                             <p className="text-lg leading-relaxed font-serif text-stone-300">
                                {post.text}
                             </p>

                              {/* Omen / Explanation */}
                             <div className="mt-auto pt-4 border-t border-stone-800/50 shrink-0">
                                <p className="text-xs text-stone-500 mb-2 uppercase tracking-wider">The Inspiration</p>
                                <p className="text-sm text-stone-400 italic">
                                    {post.resonance_explanation}
                                </p>
                             </div>
                        </div>
                    </Card>

                </motion.div>
            </motion.div>
        </div>
    );
}
