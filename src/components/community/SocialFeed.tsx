'use client';

import { MessageCircle, Repeat, Heart, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { FeedViewPost } from '@atproto/api/dist/client/types/app/bsky/feed/defs';
import Image from 'next/image';
import { AppBskyFeedPost, AppBskyEmbedImages, AppBskyFeedDefs } from '@atproto/api';
import { formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { memo, useCallback, useState, useEffect, useRef, useLayoutEffect } from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// Extracted and Memoized Item Component
const SocialFeedItem = memo(function SocialFeedItem({
    post,
    onInteraction
}: {
    post: FeedViewPost,
    onInteraction?: (post: AppBskyFeedDefs.PostView, type: 'like' | 'repost' | 'reply') => void
}) {
    const record = post.post.record as AppBskyFeedPost.Record;

    // Removed useMemo for timeAgo to ensure it updates on re-render
    const timeAgo = formatDistanceToNow(new Date(record.createdAt), { addSuffix: true });

    const displayName = post.post.author.displayName?.trim() || post.post.author.handle;

    // Stable handlers to avoid creating new functions on render (if onInteraction is stable)
    const handleReply = useCallback(() => onInteraction?.(post.post, 'reply'), [post.post, onInteraction]);
    const handleRepost = useCallback(() => onInteraction?.(post.post, 'repost'), [post.post, onInteraction]);
    const handleLike = useCallback(() => onInteraction?.(post.post, 'like'), [post.post, onInteraction]);

    // Optimization: Calculate aspect ratio from embed data to prevent layout shift (CLS)
    // and ensure correct space reservation.
    let imageWidth = 400;
    let imageHeight = 300;
    let hasImage = false;
    let imageUrl = '';
    let imageAlt = 'Post content';

    if (AppBskyEmbedImages.isView(post.post.embed) && post.post.embed.images.length > 0) {
        hasImage = true;
        const img = post.post.embed.images[0];
        imageUrl = img.thumb;
        if (img.alt) {
            imageAlt = img.alt;
        }
        if (img.aspectRatio) {
            imageWidth = img.aspectRatio.width;
            imageHeight = img.aspectRatio.height;
        }
    }

    return (
        <motion.div
            // Optimized: Removed `layout` prop to prevent expensive layout thrashing/measurements
            // during infinite scroll updates. Items are appended, so reordering animation is unnecessary.
            // Also removed `scale` animation to reduce compositor load during list updates.
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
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

                        {hasImage && (
                            <div className="mt-3 rounded-lg overflow-hidden border border-stone-200">
                                <Image
                                    src={imageUrl}
                                    alt={imageAlt}
                                    className="w-full h-auto opacity-90"
                                    width={imageWidth}
                                    height={imageHeight}
                                    // Optimization: Help browser choose appropriate image size
                                    // Mobile: 100vw, Desktop (max-w-sm container): ~384px
                                    sizes="(max-width: 640px) 100vw, 384px"
                                />
                            </div>
                        )}

                        <div className="mt-3 flex gap-4 text-stone-400">
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <motion.button
                                        whileTap={{ scale: 0.9 }}
                                        onClick={handleReply}
                                        className="flex items-center gap-1 text-xs hover:text-stone-600 cursor-pointer transition-colors p-2 -ml-2 rounded-md hover:bg-stone-100/50"
                                        aria-label={`Reply to ${displayName}, ${post.post.replyCount || 0} replies`}
                                    >
                                        <MessageCircle size={14} /> {post.post.replyCount || 0}
                                    </motion.button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Reply</p>
                                </TooltipContent>
                            </Tooltip>

                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <motion.button
                                        whileTap={{ scale: 0.9 }}
                                        onClick={handleRepost}
                                        className="flex items-center gap-1 text-xs hover:text-stone-600 cursor-pointer transition-colors p-2 rounded-md hover:bg-stone-100/50"
                                        aria-label={`Repost by ${displayName}, ${post.post.repostCount || 0} reposts`}
                                    >
                                        <Repeat size={14} /> {post.post.repostCount || 0}
                                    </motion.button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Repost</p>
                                </TooltipContent>
                            </Tooltip>

                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <motion.button
                                        whileTap={{ scale: 0.9 }}
                                        onClick={handleLike}
                                        className="flex items-center gap-1 text-xs hover:text-stone-600 cursor-pointer transition-colors p-2 rounded-md hover:bg-stone-100/50"
                                        aria-label={`Like post by ${displayName}, ${post.post.likeCount || 0} likes`}
                                    >
                                        <Heart size={14} /> {post.post.likeCount || 0}
                                    </motion.button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Like</p>
                                </TooltipContent>
                            </Tooltip>
                        </div>
                    </div>
                </div>
            </Card>
        </motion.div>
    );
});

// Simple Render Component for the Feed with Infinite Scroll
const SocialFeed = memo(function SocialFeed({ posts, onInteraction }: { posts: FeedViewPost[], onInteraction?: (post: AppBskyFeedDefs.PostView, type: 'like' | 'repost' | 'reply') => void }) {
    // Optimization: Render items in chunks using Intersection Observer (Infinite Scroll)
    // This reduces the initial render cost (DOM nodes + Framer Motion init) significantly
    const [visibleCount, setVisibleCount] = useState(15);
    const prevPostsRef = useRef(posts);
    const latestPostsRef = useRef(posts);

    // We use a ref to hold the observer so we can disconnect it when the sentinel unmounts
    const observerRef = useRef<IntersectionObserver | null>(null);

    // Keep latestPostsRef up to date synchronously (or close to it) for the observer callback
    useLayoutEffect(() => {
        latestPostsRef.current = posts;
    }, [posts]);

    // Reset visible count ONLY when the source posts change entirely (new reading), not when appending
    useEffect(() => {
        if (posts !== prevPostsRef.current) {
            const isAppend = posts.length > prevPostsRef.current.length &&
                             posts[0]?.post?.uri === prevPostsRef.current[0]?.post?.uri;

            if (!isAppend) {
                setVisibleCount(15);
            }
            prevPostsRef.current = posts;
        }
    }, [posts]);

    // Optimization: Use a callback ref for the sentinel to manage the observer.
    // This avoids recreating the observer every time 'posts' changes (on append),
    // which was happening because 'posts' was in the useEffect dependency array.
    // Instead, we rely on latestPostsRef.current to access the latest data inside the callback.
    const onSentinelRefChange = useCallback((node: HTMLDivElement | null) => {
        if (observerRef.current) {
            observerRef.current.disconnect();
            observerRef.current = null;
        }

        if (node) {
            observerRef.current = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting) {
                    // Use latestPostsRef.current to get the latest posts array without needing it in a closure dependency
                    setVisibleCount((prev) => Math.min(prev + 15, latestPostsRef.current.length));
                }
            }, {
                rootMargin: '200px', // Load more before the user hits the bottom
                threshold: 0
            });

            observerRef.current.observe(node);
        }
    }, []);

    if (!posts || posts.length === 0) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="w-full h-48 flex flex-col gap-3 items-center justify-center text-stone-400 border border-dashed border-stone-200 rounded-lg bg-white/10 backdrop-blur-sm"
                role="status"
                aria-live="polite"
            >
                <Sparkles className="w-8 h-8 opacity-40 animate-pulse" aria-hidden="true" />
                <p className="text-sm italic font-serif">No signals from the ether yet.</p>
            </motion.div>
        );
    }

    const visiblePosts = posts.slice(0, visibleCount);

    return (
        <TooltipProvider>
            <div
                className="space-y-4 w-full max-w-sm mx-auto h-[70vh] overflow-y-auto pr-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-900 rounded-lg"
                tabIndex={0}
                aria-label="Social Feed"
            >
                <AnimatePresence>
                    {visiblePosts.map(post => (
                        <SocialFeedItem
                            key={post.post.uri}
                            post={post}
                            onInteraction={onInteraction}
                        />
                    ))}
                </AnimatePresence>
                {/* Sentinel for IntersectionObserver */}
                {visibleCount < posts.length && (
                    <div ref={onSentinelRefChange} className="h-4 w-full bg-transparent" aria-hidden="true" />
                )}
            </div>
        </TooltipProvider>
    );
});

export default SocialFeed;
