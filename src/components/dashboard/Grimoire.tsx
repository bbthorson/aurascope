
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Post } from '@/types';
import { Mars, Venus, Mercury, Moon, Saturn, PlanetIconProps } from '@/components/icons/PlanetIcons';
import { Badge } from '@/components/ui/badge';
import { Card } from '../ui/card';
import Image from 'next/image';
import { Ghost } from 'lucide-react';

const planetDetails: { [key: string]: { icon: React.FC<PlanetIconProps>; } } = {
  Mars: { icon: Mars },
  Venus: { icon: Venus },
  Mercury: { icon: Mercury },
  Moon: { icon: Moon },
  Saturn: { icon: Saturn },
};

export default function Grimoire({ savedPosts }: { savedPosts: Post[] }) {
  return (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle className="font-headline text-3xl text-glow">Grimoire</DialogTitle>
        <DialogDescription>
          A collection of the energies you&apos;ve chosen to keep.
        </DialogDescription>
      </DialogHeader>
      <ScrollArea className="h-[60vh] pr-4">
        {savedPosts.length > 0 ? (
          <ul className="space-y-4" role="list">
            {savedPosts.map((post) => {
              const details = planetDetails[post.planet_label] || planetDetails.Mercury;
              const PlanetIcon = details.icon;
              return (
                 <li key={post.uri}>
                   <Card className="p-4 bg-secondary/30">
                      <div className="flex items-center gap-2 mb-3">
                          {post.author.avatar && (
                               <Image
                                  src={post.author.avatar}
                                  alt={post.author.displayName || post.author.handle}
                                  width={24}
                                  height={24}
                                  className="rounded-full"
                              />
                          )}
                          <span className="text-xs text-muted-foreground font-semibold">
                              {post.author.displayName || post.author.handle}
                          </span>
                      </div>
                    <p className="mb-4 text-sm">{post.text}</p>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">{post.planet_label}</Badge>
                      <PlanetIcon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                    </div>
                   </Card>
                 </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col h-full items-center justify-center text-center gap-3 text-muted-foreground p-6">
            <div className="p-4 rounded-full bg-secondary/50 mb-2">
                <Ghost className="w-8 h-8 opacity-50" aria-hidden="true" />
            </div>
            <p className="font-serif italic text-lg">Your Grimoire awaits.</p>
            <p className="text-sm max-w-[200px]">
              The pages are blank. Flip a Tarot card to capture its energy here.
            </p>
          </div>
        )}
      </ScrollArea>
    </DialogContent>
  );
}
