
'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowDown, Star, Activity, Fingerprint, ArrowRight } from 'lucide-react';

export default function AurascopesLanding() {
  const [scrollY, setScrollY] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans overflow-x-hidden selection:bg-accent/40 selection:text-white">

      {/* --- NAVIGATION --- */}
      <nav className="fixed top-0 w-full p-8 flex justify-between items-center z-50">
        <div className="text-xl font-serif tracking-tighter italic font-bold text-glow-gold">Aurascopes.</div>
        <button
          onClick={() => router.push('/login')}
          className="text-xs font-bold tracking-[0.2em] uppercase border-b border-accent/50 pb-1 hover:opacity-50 transition-opacity text-accent">
          Sign In
        </button>
      </nav>

      {/* --- HERO SECTION --- */}
      <section className="relative h-screen flex flex-col items-center justify-center p-6">
        {/* Background Aura Effect */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vw] h-[80vw] bg-gradient-to-r from-accent/10 via-primary/5 to-transparent rounded-full blur-[100px] opacity-60 animate-pulse-slow"></div>

        <div className="relative z-10 text-center space-y-8 max-w-2xl" style={{ transform: `translateY(${scrollY * 0.2}px)` }}>
          <div className="inline-block px-3 py-1 border border-accent/30 rounded-full text-[10px] tracking-[0.3em] uppercase text-muted-foreground mb-4">
            Beta Access Open
          </div>
          <h1 className="text-5xl md:text-7xl font-serif leading-[1.1] italic text-glow-gold">
            The stars know the time.<br/>
            <span className="not-italic text-muted-foreground">You know the rhythm.</span>
          </h1>
          <p className="text-lg md:text-xl font-light text-muted-foreground max-w-md mx-auto leading-relaxed">
            Stop letting algorithms guess who you are. Aurascopes fuses ancient astrology with modern psychographics to filter your social feeds, showing you only the content that truly resonates with your unique energy.
          </p>

          <div className="pt-8">
            <button
              onClick={() => router.push('/calibration')}
              className="group relative px-8 py-4 bg-accent text-accent-foreground text-xs font-bold tracking-[0.2em] uppercase rounded-sm overflow-hidden transition-all hover:pr-12 hover:bg-accent/80">
              <span className="relative z-10">Begin Alignment</span>
              <span className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <ArrowRight size={16} />
              </span>
            </button>
          </div>
        </div>

        <div className="absolute bottom-12 animate-bounce opacity-30">
          <ArrowDown size={24} />
        </div>
      </section>

      {/* --- THE RITUAL (FEATURES) --- */}
      <section className="py-32 px-6 md:px-20 bg-white/5 backdrop-blur-sm relative">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-20 items-center">

          <div className="space-y-16">
            <div className="space-y-4">
              <h2 className="text-4xl font-serif italic text-foreground">The Ritual</h2>
              <div className="h-px w-20 bg-accent/50"></div>
            </div>

            <div className="space-y-8">
              <div className="group flex gap-6 opacity-50 hover:opacity-100 transition-opacity">
                <div className="mt-1"><Star className="text-accent" /></div>
                <div>
                  <h3 className="font-serif text-xl mb-2"><span className="select-none">1. </span>The Origin</h3>
                  <p className="text-sm font-light leading-relaxed text-muted-foreground">
                    We calculate your natal chart based on the precise moment and coordinate of your arrival.
                  </p>
                </div>
              </div>

              <div className="group flex gap-6 opacity-100 transition-opacity">
                <div className="mt-1"><Activity className="text-accent/70" /></div>
                <div>
                  <h3 className="font-serif text-xl mb-2"><span className="select-none">2. </span>The Resonance</h3>
                  <p className="text-sm font-light leading-relaxed text-muted-foreground">
                    You adjust the harmonic sliders. If you are a Scorpio, do you seek silence or intensity? You tell us.
                  </p>
                </div>
              </div>

              <div className="group flex gap-6 opacity-50 hover:opacity-100 transition-opacity">
                <div className="mt-1"><Fingerprint className="text-accent" /></div>
                <div>
                  <h3 className="font-serif text-xl mb-2"><span className="select-none">3. </span>The Pattern</h3>
                  <p className="text-sm font-light leading-relaxed text-muted-foreground">
                    We generate a visual Aurascope—a map of your interests, tailored to your specific energy signature. This Aurascope is then used to filter your social feeds, curating a feed of content that is truly aligned with you.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* VISUAL MOCKUP OF THE APP */}
          <div className="relative h-[600px] w-full bg-card/80 rounded-t-[100px] rounded-b-[100px] border border-border shadow-2xl shadow-black/30 overflow-hidden flex items-center justify-center p-8 card-glow">
             {/* Simulated Radar Chart */}
             <div className="relative w-64 h-64">
                <svg viewBox="0 0 100 100" className="w-full h-full animate-spin-slow-reverse">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="hsl(224 10% 25%)" strokeWidth="0.5" />
                    <circle cx="50" cy="50" r="30" fill="none" stroke="hsl(224 10% 25%)" strokeWidth="0.5" />
                    <line x1="50" y1="5" x2="50" y2="95" stroke="hsl(224 10% 25%)" strokeWidth="0.5" />
                    <line x1="5" y1="50" x2="95" y2="50" stroke="hsl(224 10% 25%)" strokeWidth="0.5" />
                </svg>
                <svg viewBox="0 0 100 100" className="absolute top-0 left-0 w-full h-full drop-shadow-xl">
                    <polygon
                    points="50,20 80,60 20,80"
                    fill="hsl(40 60% 80% / 0.2)"
                    stroke="hsl(40 60% 80% / 0.6)"
                    strokeWidth="1"
                    className="animate-pulse"
                    />
                </svg>
             </div>
             <div className="absolute bottom-10 text-center">
                <p className="font-serif italic text-muted-foreground">Your shape is unique.</p>
             </div>
          </div>

        </div>
      </section>

      {/* --- QUOTE / SOCIAL PROOF --- */}
      <section className="py-24 bg-white/5 text-center px-6">
        <div className="max-w-2xl mx-auto space-y-6">
          <p className="text-2xl md:text-3xl font-serif italic leading-relaxed text-foreground">
            &quot;Finally, technology that feels like magic. Aurascopes didn&apos;t just tell me who I was; it asked me who I wanted to be.&quot;
          </p>
          <p className="text-xs font-bold tracking-[0.2em] uppercase text-muted-foreground">
            — Elena R., The Architect
          </p>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="py-12 px-6 border-t border-border flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="text-lg font-serif italic font-bold text-glow-gold">Aurascopes.</div>
        <div className="flex gap-8 text-[10px] tracking-[0.2em] uppercase text-muted-foreground">
          <Link href="/manifesto" className="hover:text-accent transition-colors">Manifesto</Link>
          <Link href="/privacy" className="hover:text-accent transition-colors">Privacy</Link>
          <Link href="/contact" className="hover:text-accent transition-colors">Contact</Link>
        </div>
        <div className="text-[10px] text-muted-foreground/50">
          © 2025 Bird Candy
        </div>
      </footer>
      
    </div>
  );
}
