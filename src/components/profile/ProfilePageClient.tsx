'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogOut, RefreshCw, Sparkles, Plus, X, Tag } from 'lucide-react';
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
import { readVibeVector, readVocabulary, writeVocabulary } from '@/lib/lexicon-client';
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
import type { VibeVector, PlanetKey, VocabularyTerm } from '@/types';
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
  const [vocabulary, setVocabulary] = useState<VocabularyTerm[]>([]);
  const [newTerm, setNewTerm] = useState('');
  const [newTermPlanet, setNewTermPlanet] = useState<'Mars' | 'Venus' | 'Mercury' | 'Moon' | 'Saturn'>('Moon');
  const [newTermWeight, setNewTermWeight] = useState(0.5);
  const [ecoMode, setEcoMode] = useState(false);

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

          // Load vocabulary from PDS
          try {
            const pdsVocab = await readVocabulary(agent, session.did);
            if (pdsVocab) setVocabulary(pdsVocab);
          } catch { /* vocabulary is optional */ }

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
      if (typeof window !== 'undefined') {
        setEcoMode(localStorage.getItem('aurascope-eco-mode') === 'true');
      }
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

  const handleToggleEcoMode = (enabled: boolean) => {
    setEcoMode(enabled);
    if (typeof window !== 'undefined') {
      localStorage.setItem('aurascope-eco-mode', enabled ? 'true' : 'false');
    }
    toast({
      title: enabled ? 'Eco Curation Enabled' : 'Eco Curation Disabled',
      description: enabled
        ? 'LLM queries bypassed. Feed curation is now fast and cost-efficient.'
        : 'Deep AI curation and profiling enabled.',
    });
  };

  const handleAddTerm = async () => {
    if (!newTerm.trim() || !agent) return;
    const termCleaned = newTerm.trim().toLowerCase();
    
    if (vocabulary.some(t => t.term.toLowerCase() === termCleaned)) {
      toast({
        title: 'Already exists',
        description: `"${newTerm}" is already in your lexicon.`,
      });
      return;
    }

    const updated = [
      ...vocabulary,
      {
        term: newTerm.trim(),
        weight: newTermWeight,
        planet: newTermPlanet
      }
    ];

    try {
      await writeVocabulary(agent, updated);
      setVocabulary(updated);
      setNewTerm('');
      toast({
        title: 'Lexicon updated',
        description: `Added "${newTerm.trim()}" to your personal vocabulary.`,
      });
    } catch (error) {
      console.error(error);
      toast({
        title: 'Error updating lexicon',
        description: 'Could not sync the changes to your PDS.',
      });
    }
  };

  const handleDeleteTerm = async (termToDelete: string) => {
    if (!agent) return;
    const updated = vocabulary.filter(t => t.term !== termToDelete);

    try {
      await writeVocabulary(agent, updated);
      setVocabulary(updated);
      toast({
        title: 'Term removed',
        description: `Removed "${termToDelete}" from your personal vocabulary.`,
      });
    } catch (error) {
      console.error(error);
      toast({
        title: 'Error updating lexicon',
        description: 'Could not sync the changes to your PDS.',
      });
    }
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

        {/* Custom Lexicon Vocabulary */}
        <motion.div variants={itemVariants}>
          <Card className="bg-card/80 backdrop-blur-sm border-border p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="text-foreground font-serif text-lg flex items-center gap-2">
                <Tag className="w-4.5 h-4.5 text-accent" />
                My Cosmic Lexicon
              </h3>
              <p className="text-xs text-muted-foreground">
                Custom vocabulary terms that tune your daily readings and feed curation.
              </p>
            </div>

            {/* Grid of Chips */}
            <div className="flex flex-wrap gap-2 py-2 max-h-48 overflow-y-auto pr-1">
              {vocabulary.length === 0 ? (
                <p className="text-xs text-muted-foreground/60 italic py-2">Your lexicon is currently silent. Calibrate your aura or interact with posts to populate it.</p>
              ) : (
                vocabulary.map((vocabTerm) => {
                  const isPositive = vocabTerm.weight >= 0;
                  const planetColorClass = vocabTerm.planet 
                    ? `text-${vocabTerm.planet.toLowerCase()} border-${vocabTerm.planet.toLowerCase()}/30` 
                    : 'text-muted-foreground border-white/10';
                  
                  return (
                    <div
                      key={vocabTerm.term}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border bg-white/5 text-xs font-medium ${planetColorClass}`}
                    >
                      <span>{vocabTerm.term}</span>
                      <span className={`font-mono text-[10px] ${isPositive ? 'text-primary' : 'text-accent'}`}>
                        {isPositive ? '+' : ''}{vocabTerm.weight.toFixed(1)}
                      </span>
                      <button
                        onClick={() => handleDeleteTerm(vocabTerm.term)}
                        className="ml-1 hover:text-white transition-colors"
                        aria-label={`Delete ${vocabTerm.term}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Add New Term form */}
            <div className="pt-2 border-t border-white/5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Add Custom Term</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. mindfulness"
                  value={newTerm}
                  onChange={(e) => setNewTerm(e.target.value)}
                  className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-accent"
                />
                <select
                  value={newTermPlanet}
                  onChange={(e) => setNewTermPlanet(e.target.value as any)}
                  className="px-2 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
                >
                  <option value="Mars" className="bg-background">Mars (Action)</option>
                  <option value="Venus" className="bg-background">Venus (Art)</option>
                  <option value="Mercury" className="bg-background">Mercury (Meme)</option>
                  <option value="Moon" className="bg-background">Moon (Emotion)</option>
                  <option value="Saturn" className="bg-background">Saturn (Work)</option>
                </select>
              </div>
              <div className="flex gap-2 items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Affinity:</span>
                  <input
                    type="range"
                    min="-1.0"
                    max="1.0"
                    step="0.1"
                    value={newTermWeight}
                    onChange={(e) => setNewTermWeight(parseFloat(e.target.value))}
                    className="w-24 accent-accent"
                  />
                  <span className="text-xs font-mono w-8 text-right">{newTermWeight > 0 ? '+' : ''}{newTermWeight.toFixed(1)}</span>
                </div>
                <Button
                  onClick={handleAddTerm}
                  size="sm"
                  className="bg-accent hover:bg-accent/80 text-white font-bold px-4 py-2"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Add
                </Button>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Curation Settings */}
        <motion.div variants={itemVariants}>
          <Card className="bg-card/80 backdrop-blur-sm border-border p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="text-foreground font-serif text-lg flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-accent animate-pulse" />
                Curation Settings
              </h3>
              <p className="text-xs text-muted-foreground">
                Configure how the atmosphere filters your feed.
              </p>
            </div>

            <div className="flex items-center justify-between py-2">
              <div className="space-y-0.5 pr-4">
                <label className="text-sm font-medium text-foreground cursor-pointer" htmlFor="eco-mode-toggle">
                  Eco Curation Mode
                </label>
                <p className="text-xs text-muted-foreground">
                  Bypasses deep AI classification for feeds to conserve energy and reduce Genkit API costs. Uses local custom vocabulary heuristics.
                </p>
              </div>
              <button
                id="eco-mode-toggle"
                onClick={() => handleToggleEcoMode(!ecoMode)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 ${
                  ecoMode ? 'bg-accent' : 'bg-white/10'
                }`}
                role="switch"
                aria-checked={ecoMode}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    ecoMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </Card>
        </motion.div>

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
