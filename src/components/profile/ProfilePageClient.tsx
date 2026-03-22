'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogOut, RefreshCw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useSession } from '@/lib/session-context';
import { useToast } from '@/hooks/use-toast';
import { readVibeVector } from '@/lib/lexicon-client';
import AuraBackground from '@/components/dashboard/AuraBackground';
import AuraProfile from '@/components/dashboard/AuraProfile';
import AuraHistory from '@/components/profile/AuraHistory';
import {
  Mars,
  Venus,
  Mercury,
  Moon,
  Saturn,
  type PlanetIconProps,
} from '@/components/icons/PlanetIcons';
import type { VibeVector, PlanetKey } from '@/types';
import Image from 'next/image';

const PLANET_META: Record<PlanetKey, {
  icon: React.FC<PlanetIconProps>;
  name: string;
  domain: string;
  insight: string;
}> = {
  mars: {
    icon: Mars,
    name: 'Mars',
    domain: 'Action & Drive',
    insight: 'You lead with courage. Your aura burns brightest when you take bold action.',
  },
  venus: {
    icon: Venus,
    name: 'Venus',
    domain: 'Beauty & Connection',
    insight: 'You lead with heart. Your aura resonates strongest through relationships and aesthetics.',
  },
  mercury: {
    icon: Mercury,
    name: 'Mercury',
    domain: 'Mind & Expression',
    insight: 'You lead with thought. Your aura sharpens through ideas, wit, and communication.',
  },
  moon: {
    icon: Moon,
    name: 'Moon',
    domain: 'Intuition & Emotion',
    insight: 'You lead with feeling. Your aura deepens through introspection and empathy.',
  },
  saturn: {
    icon: Saturn,
    name: 'Saturn',
    domain: 'Structure & Wisdom',
    insight: 'You lead with discipline. Your aura strengthens through patience and mastery.',
  },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function ProfilePageClient() {
  const router = useRouter();
  const { session, agent, logout } = useSession();
  const { toast } = useToast();
  const [vibeVector, setVibeVector] = useState<VibeVector | null>(null);
  const [archetype, setArchetype] = useState('Cosmic Wanderer');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (session === undefined) return;
    if (!session) { router.replace('/login'); return; }

    async function loadProfile() {
      let loadedVibe: VibeVector | null = null;

      try {
        // Load vibe vector from PDS
        if (agent && session) {
          const pdsVibe = await readVibeVector(agent, session.did);
          if (pdsVibe) {
            loadedVibe = pdsVibe;
            setVibeVector(pdsVibe);
          }

          // Load avatar from public API
          try {
            const { Agent } = await import('@atproto/api');
            const publicAgent = new Agent({ service: 'https://public.api.bsky.app' });
            const { data } = await publicAgent.getProfile({ actor: session.did });
            if (data.avatar) setAvatar(data.avatar);
          } catch { /* avatar is optional */ }
        }

        // Fallback to sessionStorage
        if (!loadedVibe) {
          const stored = sessionStorage.getItem('vibeVector');
          if (stored) {
            try {
              loadedVibe = JSON.parse(stored);
              setVibeVector(loadedVibe);
            } catch { /* ignore */ }
          }
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
        toast({
          title: 'Profile load issue',
          description: 'Some data couldn\u2019t be loaded. Showing what we have.',
        });
      }

      setArchetype(sessionStorage.getItem('archetype') || 'Cosmic Wanderer');
      setLoading(false);
    }
    loadProfile();
  }, [session, agent, router, toast]);

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  const handleRecalibrate = () => {
    sessionStorage.removeItem('vibeVector');
    sessionStorage.removeItem('archetype');
    router.push('/calibration');
  };

  if (!session || loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Sparkles className="w-12 h-12 text-accent animate-spin-slow" />
        <p className="text-muted-foreground text-sm font-serif italic">Loading your aura...</p>
      </div>
    );
  }

  const dominant = vibeVector
    ? (Object.entries(vibeVector) as [PlanetKey, number][]).sort((a, b) => b[1] - a[1])[0]
    : null;
  const dominantMeta = dominant ? PLANET_META[dominant[0]] : null;
  const DominantIcon = dominantMeta?.icon;

  return (
    <div className="relative min-h-screen">
      {vibeVector && <AuraBackground vibe={vibeVector} />}

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 w-full max-w-sm mx-auto space-y-6 py-4"
      >
        {/* Identity header */}
        <motion.div variants={itemVariants}>
          <Card className="bg-card/80 backdrop-blur-sm border-border p-6 text-center space-y-4">
            {avatar ? (
              <Image
                src={avatar}
                alt={session.handle}
                width={80}
                height={80}
                className="rounded-full mx-auto border-2 border-accent/20"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-accent/10 mx-auto flex items-center justify-center text-accent text-2xl font-serif">
                {session.handle.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="space-y-1">
              <p className="text-foreground font-serif text-xl">@{session.handle}</p>
              <p className="text-[10px] tracking-[0.2em] uppercase text-accent/70">{archetype}</p>
            </div>
          </Card>
        </motion.div>

        {/* Dominant planet insight */}
        {dominant && dominantMeta && DominantIcon && (
          <motion.div variants={itemVariants}>
            <Card className="bg-card/80 backdrop-blur-sm border-border p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                  <DominantIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs tracking-widest uppercase text-muted-foreground">Dominant Energy</p>
                  <p className="text-foreground font-serif text-lg">{dominantMeta.name} &middot; {dominantMeta.domain}</p>
                </div>
              </div>
              <p className="text-sm text-foreground/70 font-serif italic leading-relaxed">
                {dominantMeta.insight}
              </p>
              <div className="flex items-center gap-2 pt-1">
                <div className={`h-1 rounded-full bg-${dominant[0]} flex-1`} />
                <span className="text-[10px] text-muted-foreground font-mono">
                  {(dominant[1] * 100).toFixed(0)}%
                </span>
              </div>
            </Card>
          </motion.div>
        )}

        {/* Vibe vector breakdown */}
        {vibeVector && (
          <motion.div variants={itemVariants}>
            <AuraProfile archetype={archetype} vibeVector={vibeVector} />
          </motion.div>
        )}

        {/* Aura history */}
        <motion.div variants={itemVariants}>
          <AuraHistory />
        </motion.div>

        {/* Actions */}
        <motion.div variants={itemVariants} className="space-y-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                className="w-full border-border text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Recalibrate Your Aura
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Recalibrate?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will reset your aura to zero and recalibrate from scratch.
                  Your feed will be unfiltered until calibration is complete.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleRecalibrate}>
                  Reset & Recalibrate
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full text-muted-foreground hover:text-foreground"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Disconnect
          </Button>
        </motion.div>

        {/* Footer links */}
        <motion.div variants={itemVariants} className="flex justify-center gap-6 pt-4 text-[10px] tracking-[0.15em] uppercase text-muted-foreground/50">
          <a href="/manifesto" className="hover:text-foreground transition-colors">Manifesto</a>
          <a href="/privacy" className="hover:text-foreground transition-colors">Privacy</a>
          <a href="/contact" className="hover:text-foreground transition-colors">Contact</a>
        </motion.div>
      </motion.div>
    </div>
  );
}
