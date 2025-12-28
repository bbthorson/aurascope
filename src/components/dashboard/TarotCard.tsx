'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookMarked, MessageCircle, ExternalLink, Sparkles } from 'lucide-react';
import type { Post } from '@/types';
import Image from 'next/image';
import { getPlanetDetails } from '@/lib/planet-utils';

const cardFlipVariants = {
    front: {
        rotateY: 0,
    },
    back: {
        rotateY: 180,
    },
};

export default function TarotCard({ post, isStatic = false, onSavePost }: { post: Post, isStatic?: boolean, onSavePost?: (post: Post) => void }) {
    const [isFlipped, setIsFlipped] = useState(false);

    // Use the shared utility
    const details = getPlanetDetails(post.planet_label);
    const PlanetIcon = details.icon;

    const handleCardClick = () => {
        if (!isStatic) {
            setIsFlipped(!isFlipped);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (isStatic) return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsFlipped(!isFlipped);
        }
    };

    return (
        <div className="relative w-full max-w-lg mx-auto aspect-[2/3] perspective-1000">
            <motion.div
                className="absolute w-full h-full transition-transform duration-700 transform-style-preserve-3d"
                initial={false}
                animate={isFlipped ? 'back' : 'front'}
                variants={cardFlipVariants}
            >
                {/* Front of the card */}
                <Card
                    className={`absolute w-full h-full backface-hidden overflow-hidden bg-white/5 backdrop-blur-xl border border-stone-800/20 flex flex-col items-center justify-center text-center p-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-900 ${details.style}`}
                    onClick={handleCardClick}
                    role={!isStatic ? "button" : undefined}
                    tabIndex={!isStatic ? 0 : undefined}
                    aria-label={!isStatic ? `Card for ${post.planet_label}. Press Enter to flip.` : undefined}
                    onKeyDown={handleKeyDown}
                >
                    <div className="absolute inset-0 bg-grid-slate-900/[0.05]"></div>
                    {/* Note: In previous version, details.color was used in inline style.
                        planet-utils defines color like 'red-500'.
                        We can reconstruct the gradient if we want, or rely on details.style shadow.
                        For consistency with new components, we might want to use CSS vars, but TarotCard is legacy/list view style.
                        Let's keep the gradient but use the CSS variable approach if we can,
                        OR map 'red-500' to a color.
                        The previous code was: `hsl(var(--${details.color}))`.
                        Since `details.color` is `red-500` in the new utils (same as old local const),
                        this implies `--red-500` exists.
                        Wait, `CardDeck` uses `--mars` etc.
                        If `globals.css` does NOT have `--red-500`, the old TarotCard code was broken or I misread it.

                        Old TarotCard:
                        `style={{background: radial-gradient(circle at 30% 80%, hsl(var(--${details.color})) 0%, transparent 40%)}}`

                        If `details.color` is "red-500", then `var(--red-500)`.
                        Does Tailwind create `--red-500`? No, not by default.

                        However, `planet-utils` has `color: 'red-500'`.
                        I'll try to maintain the same logic. If it was working, it stays working.
                        If not, I should probably switch to using the planet variable which I know exists (`--mars`).
                    */}
                    <div className="absolute -inset-2 opacity-20" style={{background: `radial-gradient(circle at 30% 80%, hsl(var(--${post.planet_label.toLowerCase()})) 0%, transparent 40%)`}}></div>

                    <PlanetIcon className="h-16 w-16 mb-6" style={{ color: `hsl(var(--${post.planet_label.toLowerCase()}))` }} />
                    <p className="relative z-10 text-lg leading-loose font-headline">
                        This was selected for its <span className="font-bold" style={{ color: `hsl(var(--${post.planet_label.toLowerCase()}))` }}>{post.planet_label}</span> energy.
                    </p>
                    <p className="relative z-10 mt-4 text-muted-foreground">{details.explanation}</p>
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-muted-foreground">Click to reveal reading</div>
               </Card>

                {/* Back of the card */}
                <Card 
                    className="absolute w-full h-full backface-hidden overflow-hidden bg-white/5 backdrop-blur-xl border border-stone-800/20 flex flex-col rotate-y-180"
                    onClick={handleCardClick}
                >
                     <div className="absolute inset-0 bg-grid-slate-900/[0.05]"></div>
                     <div className="flex-grow p-8 overflow-y-auto flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-inset" tabIndex={0}>
                        <div className="flex items-center gap-3 mb-4">
                            {post.author.avatar && (
                                <Image
                                    src={post.author.avatar}
                                    alt={post.author.displayName || post.author.handle}
                                    width={32}
                                    height={32}
                                    className="rounded-full border border-stone-800/20"
                                />
                            )}
                            <div className="flex flex-col">
                                <span className="text-sm font-semibold text-stone-200">{post.author.displayName || post.author.handle}</span>
                                <span className="text-xs text-stone-400">@{post.author.handle}</span>
                            </div>
                        </div>
                        <p className="text-lg leading-loose font-serif text-stone-300">{post.text}</p>
                        <div className="mt-auto pt-6">
                            <div className="p-4 rounded-xl bg-stone-900/40 border border-stone-800/50 backdrop-blur-sm">
                                <h4 className="text-[10px] uppercase tracking-widest text-stone-500 font-bold mb-2 flex items-center gap-2">
                                    <Sparkles className="w-3 h-3" />
                                    The Inspiration
                                </h4>
                                <p className="text-sm italic text-stone-400 leading-relaxed">
                                    {post.resonance_explanation}
                                </p>
                            </div>
                        </div>
                    </div>
                    {!isStatic && (
                        <div className="flex-shrink-0 flex items-center justify-center gap-2 p-4 border-t border-stone-800/20 bg-black/10">
                            {onSavePost && 
                                <Button onClick={(e) => { e.stopPropagation(); onSavePost(post); }} variant="ghost" size="sm" className="rounded-full text-stone-400 hover:bg-white/10 hover:text-white">
                                    <BookMarked className="mr-2 h-4 w-4" />
                                    Save to Grimoire
                                </Button>
                            }
                           <Button asChild variant="ghost" size="sm" className="rounded-full text-stone-400 hover:bg-white/10 hover:text-white" onClick={(e) => e.stopPropagation()}>
                                <a href={`https://bsky.app/profile/${post.author.handle}/post/${post.uri.split('/').pop()}`} target="_blank" rel="noopener noreferrer" aria-label="View on Bluesky (opens in a new tab)">
                                    <MessageCircle className="mr-2 h-4 w-4" />
                                    View on Bluesky
                                    <ExternalLink className="ml-1 h-3 w-3 opacity-50" />
                                </a>
                            </Button>
                        </div>
                    )}
                     <button
                        onClick={(e) => { e.stopPropagation(); setIsFlipped(false); }}
                        className="absolute top-0 inset-x-0 h-8 flex items-center justify-center text-xs text-muted-foreground hover:bg-white/5 focus-visible:bg-white/10 outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-inset"
                        aria-label="Flip card back"
                    >
                        Click to flip back
                    </button>
                </Card>
            </motion.div>
        </div>
    );
}
