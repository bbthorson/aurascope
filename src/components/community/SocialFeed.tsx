
import { MessageCircle, Repeat, Heart } from 'lucide-react';

// Simple Render Component for the Feed
export default function SocialFeed({ posts }: { posts: any[] }) {
    return (
        <div className="space-y-6 w-full max-w-sm mx-auto h-[500px] overflow-y-auto pr-2 scrollbar-hide bg-black/10 p-4 rounded-2xl border border-white/10 backdrop-blur-sm">
            {posts.map(post => (
                <div key={post.id} className="bg-card/50 p-4 rounded-xl border border-white/20 shadow-sm">
                    <div className="flex items-start gap-3">
                        <img src={post.author.avatar} alt="avatar" className="w-10 h-10 rounded-full bg-muted" />
                        <div className="flex-1">
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-foreground text-sm">{post.author.displayName}</span>
                                <span className="text-muted-foreground text-xs">{post.author.handle}</span>
                            </div>
                            <p className="mt-1 text-foreground/80 text-sm leading-relaxed whitespace-pre-wrap">{post.content.text}</p>
                            
                            {/* Render Image if exists */}
                            {post.content.image && (
                                <div className="mt-3 rounded-lg overflow-hidden border border-border">
                                    <img src={post.content.image} alt="content" className="w-full h-auto opacity-90" />
                                </div>
                            )}

                            <div className="mt-3 flex gap-6 text-muted-foreground">
                                <div className="flex items-center gap-1 text-xs">
                                    <MessageCircle size={12} /> {post.metrics.replies}
                                </div>
                                <div className="flex items-center gap-1 text-xs">
                                    <Repeat size={12} /> {post.metrics.reposts}
                                </div>
                                <div className="flex items-center gap-1 text-xs">
                                    <Heart size={12} /> {post.metrics.likes}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

