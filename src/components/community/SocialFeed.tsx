'use client';

import { MessageCircle, Repeat, Heart } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { FeedViewPost } from '@atproto/api/dist/client/types/app/bsky/feed/defs';
import Image from 'next/image';
import { AppBskyFeedPost, AppBskyEmbedImages, AppBskyFeedDefs } from '@atproto/api';
import { formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { memo } from 'react';

// Simple Render Component for the Feed
const SocialFeed = memo(function SocialFeed({ posts, onInteraction }: { posts: FeedViewPost[], onInteraction?: (post: AppBskyFeedDefs.PostView, type: 'like' | 'repost' | 'reply') => void }) {
    if (!posts || posts.length === 0) {
        return (
            <div className="w-full h-48 flex items-center justify-center text-stone-400 text-sm italic border border-dashed border-stone-200 rounded-lg">
                No signals from the ether yet.
            </div>
        );
    }

    return (
        <div className="space-y-4 w-full max-w-sm mx-auto h-[70vh] overflow-y-auto pr-4">
            <AnimatePresence mode='popLayout'>
                {posts.map(post => {
                    const record = post.post.record as AppBskyFeedPost.Record;
                    const createdAt = new Date(record.createdAt);
                    const timeAgo = formatDistanceToNow(createdAt, { addSuffix: true });
                    const displayName = post.post.author.displayName?.trim() || post.post.author.handle;

                    return (
                        <motion.div
                            key={post.post.uri}
                            layout
                            initial={{ opacity: 0, y: 20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                            transition={{ duration: 0.3 }}
                        >
                            <Card className="bg-white/30 backdrop-blur-sm p-4 border-stone-200 shadow-sm">
                                <div className="flex items-start gap-3">
                                    {post.post.author.avatar ? (
                                        <Image src={post.post.author.avatar} alt={`Avatar of ${displayName}`} className="w-10 h-10 rounded-full bg-stone-200" width={40} height={40} />
                                    ) : (
                                        <div className="w-10 h-10 rounded-full bg-stone-200 flex items-center justify-center text-stone-400 font-bold text-xs" aria-hidden="true">
                                            {post.post.author.handle.charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-bold text-stone-800 text-sm">{displayName}</span>
                                            <span className="text-stone-400 text-xs">@{post.post.author.handle}</span>
                                            <span className="text-stone-300 text-xs">• {timeAgo}</span>
                                        </div>
                                        <p className="mt-1 text-stone-700 text-sm leading-relaxed whitespace-pre-wrap">{record.text}</p>

                                        {AppBskyEmbedImages.isView(post.post.embed) && post.post.embed.images.length > 0 && (
                                            <div className="mt-3 rounded-lg overflow-hidden border border-stone-200">
                                                <Image src={post.post.embed.images[0].thumb} alt="Post content" className="w-full h-auto opacity-90" width={400} height={300} />
                                            </div>
                                        )}

                                        <div className="mt-3 flex gap-4 text-stone-400">
                                            <button
                                                onClick={() => onInteraction?.(post.post, 'reply')}
                                                className="flex items-center gap-1 text-xs hover:text-stone-600 cursor-pointer transition-colors p-2 -ml-2 rounded-md hover:bg-stone-100/50"
                                                aria-label={`Reply to ${displayName}`}
                                            >
                                                <MessageCircle size={14} /> {post.post.replyCount || 0}
                                            </button>
                                            <button
                                                onClick={() => onInteraction?.(post.post, 'repost')}
                                                className="flex items-center gap-1 text-xs hover:text-stone-600 cursor-pointer transition-colors p-2 rounded-md hover:bg-stone-100/50"
                                                aria-label={`Repost by ${displayName}`}
                                            >
                                                <Repeat size={14} /> {post.post.repostCount || 0}
                                            </button>
                                            <button
                                                onClick={() => onInteraction?.(post.post, 'like')}
                                                className="flex items-center gap-1 text-xs hover:text-stone-600 cursor-pointer transition-colors p-2 rounded-md hover:bg-stone-100/50"
                                                aria-label={`Like post by ${displayName}`}
                                            >
                                                <Heart size={14} /> {post.post.likeCount || 0}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        </motion.div>
                    );
                })}
            </AnimatePresence>
        </div>
    );
});

export default SocialFeed;
