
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
          <div className="space-y-4">
            {savedPosts.map((post) => {
              const details = planetDetails[post.planet_label] || planetDetails.Mercury;
              const PlanetIcon = details.icon;
              return (
                 <Card key={post.uri} className="p-4 bg-secondary/30">
                  <p className="mb-4">{post.text}</p>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">{post.planet_label}</Badge>
                    <PlanetIcon className="h-5 w-5 text-muted-foreground" />
                  </div>
                 </Card>
              );
            })}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-center text-muted-foreground">
            Your Grimoire is empty.
            <br />
            Swipe right on cards to save them.
          </div>
        )}
      </ScrollArea>
    </DialogContent>
  );
}
