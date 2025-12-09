'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { FC } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookMarked, MessageCircle } from 'lucide-react';
import type { Post } from '@/types';
import { Mars, Venus, Mercury, Moon, Saturn, PlanetIconProps } from '@/components/icons/PlanetIcons';
import Image from 'next/image';

const cardFlipVariants = {
    front: {
        rotateY: 0,
    },
    back: {
        rotateY: 180,
    },
};

const PLANET_DETAILS: {
    [key: string]: {
        icon: FC<PlanetIconProps>;
        color: string;
        style: string;
        explanation: string;
    };
} = {
    Mars: {
        icon: Mars,
        color: 'red-500',
        style: 'shadow-lg shadow-red-500/20',
        explanation: 'Energetic and assertive, Mars brings themes of action, conflict, and ambition.',
    },
    Venus: {
        icon: Venus,
        color: 'pink-400',
        style: 'shadow-lg shadow-pink-400/20',
        explanation: 'The planet of love and beauty, Venus governs harmony, relationships, and aesthetics.',
    },
    Mercury: {
        icon: Mercury,
        color: 'yellow-500',
        style: 'shadow-lg shadow-yellow-500/20',
        explanation: 'Communication is Mercury’s domain, ruling over intellect, expression, and travel.',
    },
    Moon: {
        icon: Moon,
        color: 'sky-300',
        style: 'shadow-lg shadow-sky-300/20',
        explanation: 'Representing our inner world, the Moon influences emotions, instincts, and memory.',
    },
    Saturn: {
        icon: Saturn,
        color: 'stone-500',
        style: 'shadow-lg shadow-stone-500/20',
        explanation: 'Saturn is the planet of structure and discipline, teaching lessons of responsibility and commitment.',
    },
};

export default function TarotCard({ post, isStatic = false, onSavePost }: { post: Post, isStatic?: boolean, onSavePost?: (post: Post) => void }) {
    const [isFlipped, setIsFlipped] = useState(false);
    const details = PLANET_DETAILS[post.planet_label];
    const PlanetIcon = details.icon;

    const handleCardClick = () => {
        if (!isStatic) {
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
                    className={`absolute w-full h-full backface-hidden overflow-hidden bg-white/5 backdrop-blur-xl border border-stone-800/20 flex flex-col items-center justify-center text-center p-8 ${details.style}`}
                    onClick={handleCardClick}
                >
                    <div className="absolute inset-0 bg-grid-slate-900/[0.05]"></div>
                    <div className="absolute -inset-2 opacity-20" style={{background: `radial-gradient(circle at 30% 80%, hsl(var(--${details.color})) 0%, transparent 40%)`}}></div>
                    <PlanetIcon className="h-16 w-16 mb-6" />
                    <p className="relative z-10 text-lg leading-loose font-headline">
                        This was selected for its <span className="text-current font-bold">{post.planet_label}</span> energy.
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
                     <div className="flex-grow p-8 overflow-y-auto flex flex-col">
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
                                <a href={`https://bsky.app/profile/${post.author.handle}/post/${post.uri.split('/').pop()}`} target="_blank" rel="noopener noreferrer">
                                    <MessageCircle className="mr-2 h-4 w-4" />
                                    View on Bluesky
                                </a>
                            </Button>
                        </div>
                    )}
                     <div className="absolute top-4 left-1/2 -translate-x-1/2 text-xs text-muted-foreground">Click to flip back</div>
                </Card>
            </motion.div>
        </div>
    );
}
