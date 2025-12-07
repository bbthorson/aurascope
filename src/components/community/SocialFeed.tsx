
import { MessageCircle, Repeat, Heart } from 'lucide-react';
import { Card } from '@/components/ui/card';

// Simple Render Component for the Feed
export default function SocialFeed({ posts }: { posts: any[] }) {
    return (
        <div className="space-y-4 w-full max-w-sm mx-auto h-[70vh] overflow-y-auto pr-4">
            {posts.map(post => (
                <Card key={post.id} className="bg-white/30 backdrop-blur-sm p-4 border-stone-200 shadow-sm">
                    <div className="flex items-start gap-3">
                        <img src={post.author.avatar} alt="avatar" className="w-10 h-10 rounded-full bg-stone-200" />
                        <div className="flex-1">
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-stone-800 text-sm">{post.author.displayName}</span>
                                <span className="text-stone-400 text-xs">{post.author.handle}</span>
                            </div>
                            <p className="mt-1 text-stone-700 text-sm leading-relaxed whitespace-pre-wrap">{post.content.text}</p>
                            
                            {post.content.image && (
                                <div className="mt-3 rounded-lg overflow-hidden border border-stone-200">
                                    <img src={post.content.image} alt="content" className="w-full h-auto opacity-90" />
                                </div>
                            )}

                            <div className="mt-3 flex gap-6 text-stone-400">
                                <div className="flex items-center gap-1 text-xs hover:text-stone-600 cursor-pointer">
                                    <MessageCircle size={12} /> {post.metrics.replies}
                                </div>
                                <div className="flex items-center gap-1 text-xs hover:text-stone-600 cursor-pointer">
                                    <Repeat size={12} /> {post.metrics.reposts}
                                </div>
                                <div className="flex items-center gap-1 text-xs hover:text-stone-600 cursor-pointer">
                                    <Heart size={12} /> {post.metrics.likes}
                                </div>
                            </div>
                        </div>
                    </div>
                </Card>
            ))}
        </div>
    );
}
