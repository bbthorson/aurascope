'use client';

import { useState, useEffect } from 'react';
import SidebarComponent from '@/components/ui/sidebar';
import type { Post } from '@/types';
import { Mars, Venus, Mercury, Moon, Saturn, PlanetIconProps } from '@/components/icons/PlanetIcons';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { Trash2, MessageCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';

const PLANET_DETAILS: {
    [key: string]: {
        icon: React.FC<PlanetIconProps>;
        color: string;
        style: string;
    };
} = {
    Mars: {
        icon: Mars,
        color: 'red-500',
        style: 'shadow-lg shadow-red-500/20',
    },
    Venus: {
        icon: Venus,
        color: 'pink-400',
        style: 'shadow-lg shadow-pink-400/20',
    },
    Mercury: {
        icon: Mercury,
        color: 'yellow-500',
        style: 'shadow-lg shadow-yellow-500/20',
    },
    Moon: {
        icon: Moon,
        color: 'sky-300',
        style: 'shadow-lg shadow-sky-300/20',
    },
    Saturn: {
        icon: Saturn,
        color: 'stone-500',
        style: 'shadow-lg shadow-stone-500/20',
    },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
  },
};

export default function GrimoirePageClient() {
    const [savedPosts, setSavedPosts] = useState<Post[]>([]);
    const { toast } = useToast();

    useEffect(() => {
        const storedPosts = localStorage.getItem('aurascopes-grimoire');
        if (storedPosts) {
            try {
                setSavedPosts(JSON.parse(storedPosts));
            } catch (e) {
                console.error("Failed to parse grimoire", e);
            }
        }
    }, []);

    const handleRemovePost = (uri: string) => {
        const newSavedPosts = savedPosts.filter(p => p.uri !== uri);
        setSavedPosts(newSavedPosts);
        localStorage.setItem('aurascopes-grimoire', JSON.stringify(newSavedPosts));
        toast({
            title: "Removed from Grimoire",
            description: "The card has been removed.",
        });
    };

    return (
        <div className="relative flex min-h-screen w-full flex-col p-4 sm:p-6 md:p-8 pl-0 md:pl-28 bg-[#050505]">
            <div className="hidden md:block">
                <SidebarComponent />
            </div>

            <header className="relative z-10 w-full max-w-7xl mx-auto py-8 mb-8">
                <h1 className="font-serif text-5xl italic text-stone-200">Grimoire</h1>
                <p className="text-stone-500 mt-2">A collection of the energies you&apos;ve chosen to keep.</p>
            </header>

            <div className="relative z-10 w-full max-w-7xl mx-auto">
                {savedPosts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 text-center">
                        <p className="text-xl text-stone-500 font-serif italic">Your Grimoire is currently empty.</p>
                        <p className="text-stone-600 mt-2">Go to the dashboard to find and save readings.</p>
                    </div>
                ) : (
                    <motion.div
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                    >
                        {savedPosts.map((post) => {
                            const details = PLANET_DETAILS[post.planet_label] || PLANET_DETAILS.Mercury;
                            const PlanetIcon = details.icon;

                            return (
                                <motion.div key={post.uri} variants={itemVariants}>
                                    <Card className="flex flex-col h-full bg-white/5 backdrop-blur-xl border border-stone-800/20 overflow-hidden hover:border-stone-700/50 transition-colors">
                                        <div className="absolute inset-0 bg-grid-slate-900/[0.05]"></div>
                                        <div className={`absolute top-0 right-0 p-4 opacity-10`}>
                                             <PlanetIcon className="h-24 w-24" />
                                        </div>

                                        <div className="relative flex-grow p-6 flex flex-col gap-4">
                                            <div className="flex items-center justify-between">
                                                 <div className="flex items-center gap-3">
                                                    {post.author.avatar ? (
                                                        <Image
                                                            src={post.author.avatar}
                                                            alt={post.author.displayName || post.author.handle}
                                                            width={32}
                                                            height={32}
                                                            className="rounded-full border border-stone-800/20"
                                                        />
                                                    ) : (
                                                        <div className="w-8 h-8 rounded-full bg-stone-800" />
                                                    )}
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-semibold text-stone-200 line-clamp-1">{post.author.displayName || post.author.handle}</span>
                                                        <span className="text-xs text-stone-400">@{post.author.handle}</span>
                                                    </div>
                                                </div>
                                                <div className={`text-xs px-2 py-1 rounded-full border border-stone-800 bg-stone-900/50 text-stone-400 flex items-center gap-1`}>
                                                    <PlanetIcon className="h-3 w-3" />
                                                    {post.planet_label}
                                                </div>
                                            </div>

                                            <p className="text-lg font-serif text-stone-300 leading-relaxed">{post.text}</p>
                                        </div>

                                        <div className="relative p-4 border-t border-stone-800/20 bg-black/10 flex items-center justify-between">
                                            <Button
                                                onClick={() => handleRemovePost(post.uri)}
                                                variant="ghost"
                                                size="sm"
                                                className="text-stone-500 hover:text-red-400 hover:bg-red-950/20"
                                            >
                                                <Trash2 className="h-4 w-4 mr-2" />
                                                Remove
                                            </Button>

                                            <Button asChild variant="ghost" size="sm" className="text-stone-400 hover:bg-white/10 hover:text-white">
                                                <a href={`https://bsky.app/profile/${post.author.handle}/post/${post.uri.split('/').pop()}`} target="_blank" rel="noopener noreferrer">
                                                    <MessageCircle className="mr-2 h-4 w-4" />
                                                    View
                                                </a>
                                            </Button>
                                        </div>
                                    </Card>
                                </motion.div>
                            );
                        })}
                    </motion.div>
                )}
            </div>
        </div>
    );
}
