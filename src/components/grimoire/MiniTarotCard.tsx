'use client';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Trash2, MessageCircle } from 'lucide-react';
import type { Post } from '@/types';
import Image from 'next/image';
import { getPlanetDetails } from '@/lib/planet-utils';
import { memo } from 'react';

interface MiniTarotCardProps {
    post: Post;
    onRemove?: (post: Post) => void;
}

function MiniTarotCard({ post, onRemove }: MiniTarotCardProps) {
    const details = getPlanetDetails(post.planet_label);
    const PlanetIcon = details.icon;

    // Map tailwind color names to actual classes for text safely
    // Since we can't rely on dynamic class construction without safelisting
    const getTextClass = (label: string) => {
        switch (label) {
            case 'Mars': return 'text-red-500';
            case 'Venus': return 'text-pink-400';
            case 'Mercury': return 'text-yellow-500';
            case 'Moon': return 'text-sky-300';
            case 'Saturn': return 'text-saturn';
            default: return 'text-muted-foreground';
        }
    };

    const textColorClass = getTextClass(post.planet_label);

    return (
        <Card className="flex flex-col w-full break-inside-avoid mb-6 bg-card/80 backdrop-blur-sm border border-border overflow-hidden hover:border-accent/30 hover:shadow-md transition-all duration-300">
            {/* Header / Author */}
            <div className="p-3 flex items-center justify-between border-b border-border/50 bg-white/5">
                <div className="flex items-center gap-2 overflow-hidden">
                    {post.author.avatar ? (
                        <Image
                            src={post.author.avatar}
                            alt={post.author.displayName || post.author.handle}
                            width={24}
                            height={24}
                            className="rounded-full border border-border shrink-0"
                        />
                    ) : (
                        <div className="w-6 h-6 rounded-full bg-muted shrink-0" />
                    )}
                    <div className="flex flex-col min-w-0">
                        <span className="text-xs font-semibold text-foreground truncate">{post.author.displayName || post.author.handle}</span>
                    </div>
                </div>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <div
                            className={`flex items-center gap-1 ${textColorClass} cursor-help rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                            role="img"
                            aria-label={`${post.planet_label} Energy`}
                            tabIndex={0}
                        >
                            <PlanetIcon className="h-4 w-4" aria-hidden="true" />
                        </div>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{post.planet_label} Energy</p>
                    </TooltipContent>
                </Tooltip>
            </div>

            {/* Content */}
            <div className="p-4">
                <p className="text-sm font-serif text-foreground leading-relaxed whitespace-pre-wrap">{post.text}</p>
            </div>

            {/* Footer / Actions */}
            <div className="p-2 border-t border-border/50 bg-white/5 flex items-center justify-end gap-1">
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-white/10"
                            aria-label="View on Bluesky (opens in a new tab)"
                        >
                            <a
                                href={`https://bsky.app/profile/${post.author.handle}/post/${post.uri.split('/').pop()}`}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <MessageCircle className="h-3.5 w-3.5" />
                            </a>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>View on Bluesky</p>
                    </TooltipContent>
                </Tooltip>

                {onRemove && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                onClick={() => onRemove(post)}
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-red-400 hover:bg-red-500/10"
                                aria-label="Remove from Grimoire"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Remove from Grimoire</p>
                        </TooltipContent>
                    </Tooltip>
                )}
            </div>
        </Card>
    );
}

export default memo(MiniTarotCard);
