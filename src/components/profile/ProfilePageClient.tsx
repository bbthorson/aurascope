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
import { readVibeVector } from '@/lib/lexicon-client';
import AuraProfile from '@/components/dashboard/AuraProfile';
import AuraHistory from '@/components/profile/AuraHistory';
import type { VibeVector } from '@/types';
import Image from 'next/image';

export default function ProfilePageClient() {
  const router = useRouter();
  const { session, agent, logout } = useSession();
  const [vibeVector, setVibeVector] = useState<VibeVector | null>(null);
  const [archetype, setArchetype] = useState('Cosmic Wanderer');
  const [avatar, setAvatar] = useState<string | null>(null);

  useEffect(() => {
    if (session === undefined) return;
    if (!session) { router.replace('/login'); return; }

    async function loadProfile() {
      let loadedVibe: VibeVector | null = null;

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
        } catch { /* ignore */ }
      }

      // Fallback to sessionStorage
      if (!loadedVibe) {
        const stored = sessionStorage.getItem('vibeVector');
        if (stored) {
          try { setVibeVector(JSON.parse(stored)); } catch { /* ignore */ }
        }
      }

      setArchetype(sessionStorage.getItem('archetype') || 'Cosmic Wanderer');
    }
    loadProfile();
  }, [session, agent, router]);

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  const handleRecalibrate = () => {
    sessionStorage.removeItem('vibeVector');
    sessionStorage.removeItem('archetype');
    router.push('/calibration');
  };

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Sparkles className="w-12 h-12 text-accent animate-spin-slow" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full max-w-sm mx-auto space-y-6 py-4"
    >
      {/* Account header */}
      <Card className="bg-card/80 backdrop-blur-sm border-border p-6 text-center space-y-3">
        {avatar ? (
          <Image
            src={avatar}
            alt={session.handle}
            width={64}
            height={64}
            className="rounded-full mx-auto border-2 border-accent/20"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-accent/10 mx-auto flex items-center justify-center text-accent text-xl font-serif">
            {session.handle.charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <p className="text-foreground font-serif text-lg">@{session.handle}</p>
          <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">{archetype}</p>
        </div>
      </Card>

      {/* Vibe vector */}
      {vibeVector && (
        <AuraProfile archetype={archetype} vibeVector={vibeVector} />
      )}

      {/* Aura history */}
      <AuraHistory />

      {/* Actions */}
      <div className="space-y-3">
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
      </div>

      {/* Footer links */}
      <div className="flex justify-center gap-6 pt-4 text-[10px] tracking-[0.15em] uppercase text-muted-foreground/50">
        <a href="/manifesto" className="hover:text-foreground transition-colors">Manifesto</a>
        <a href="/privacy" className="hover:text-foreground transition-colors">Privacy</a>
        <a href="/contact" className="hover:text-foreground transition-colors">Contact</a>
      </div>
    </motion.div>
  );
}
