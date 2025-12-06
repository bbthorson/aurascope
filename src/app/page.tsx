
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Fingerprint, Loader, Moon, Sun, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import zodiacReference from '@/lib/zodiac_reference.json';
import onboardingFlow from '@/lib/onboarding_flow.json';

// --- DATA ---
const MC_QUESTIONS = onboardingFlow.phase_3.questions;

// --- HELPER FUNCTIONS ---

const getZodiacDetails = (birthDate: string) => {
  if (!birthDate) return null;
  const date = new Date(birthDate);
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const dateStr = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  for (const signData of zodiacReference) {
    const { start, end } = signData.date_range;
    if (signData.sign === 'Capricorn') {
      if (dateStr >= start || dateStr <= end) return signData;
    } else if (dateStr >= start && dateStr <= end) {
      return signData;
    }
  }
  return null;
};

// --- MAIN COMPONENT ---

export default function CosmicApp() {
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState({
    birth_date: '',
    birth_time: '',
    birth_zip: '',
    signData: null as any,
    sliders: {} as { [key: string]: number },
    mc: {} as { [key: string]: string },
  });
  const router = useRouter();

  useEffect(() => {
    if (user.birth_date) {
      const signDetails = getZodiacDetails(user.birth_date);
      if (signDetails) {
        const initialSliders = onboardingFlow.phase_2.questions_by_element[
          signDetails.element as keyof typeof onboardingFlow.phase_2.questions_by_element
        ].reduce((acc: any, slider: any) => {
          acc[slider.id] = 50; // Default center
          return acc;
        }, {});
        setUser((u) => ({ ...u, signData: signDetails, sliders: initialSliders }));
      }
    }
  }, [user.birth_date]);

  const handleInputChange = (id: string, value: string) => {
    setUser((u) => ({ ...u, [id]: value }));
  };

  const handleSliderChange = (id: string, val: string) => {
    setUser((u) => ({ ...u, sliders: { ...u.sliders, [id]: parseInt(val) } }));
  };

  const calculateVibeVectorFromArchetype = (sign: any, sliders: any, mc: any) => {
    if (!user.signData) return {};
    const vector = { mars: 0.1, venus: 0.1, mercury: 0.1, moon: 0.1, saturn: 0.1 };
    const element = user.signData.element;

    if (element === 'fire') vector.mars += 0.3;
    if (element === 'earth') vector.saturn += 0.3;
    if (element === 'air') vector.mercury += 0.3;
    if (element === 'water') vector.moon += 0.3;
    
    if (mc.q1 === 'B') vector.mars += 0.2;
    if (mc.q1 === 'D') vector.saturn += 0.2;
    if (mc.q1 === 'A') vector.venus += 0.2;
    
    const total = Object.values(vector).reduce((sum, val) => sum + val, 0);
    if (total > 0) {
      for (const key in vector) {
        const planetKey = key as keyof typeof vector;
        vector[planetKey] = Math.max(0, Math.min(1, vector[planetKey] / total));
        vector[planetKey] = Math.round(vector[planetKey] * 100) / 100;
      }
    }
    return vector;
  };
  
  const handleNext = () => {
    setIsLoading(true);
    setTimeout(() => {
        setStep((s) => s + 1);
        setIsLoading(false);
    }, onboardingFlow.loading_screen.duration_ms);
  }

  const handleReveal = () => {
    if (!user.signData) return;
    const vibeVector = calculateVibeVectorFromArchetype(user.signData.sign, user.sliders, user.mc);
    const vectorString = encodeURIComponent(JSON.stringify(vibeVector));
    
    // Ensure we are on the correct step before advancing
    if (step === 2) {
      setStep((s) => s + 1); // Go to a final "calculating" view before redirect
      setTimeout(() => {
        router.push(`/login?vector=${vectorString}`);
      }, 2000);
    }
  };
  
  const getIconForInput = (type: string) => {
    switch(type) {
      case 'date': return <Sun className="text-primary/70" />;
      case 'time': return <Moon className="text-primary/70" />;
      default: return <MapPin className="text-primary/70" />;
    }
  };

  if (isLoading) {
    return (
        <div className="min-h-screen w-full bg-background flex flex-col items-center justify-center p-6 font-body transition-colors duration-1000">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center space-y-4"
            >
              <Loader className="w-8 h-8 mx-auto text-primary/80 animate-spin" />
              <p className="font-headline text-lg text-primary/80 italic">{onboardingFlow.loading_screen.text}</p>
            </motion.div>
        </div>
    )
  }

  // --- RENDERERS ---

  const renderPhase1 = () => (
    <>
      <div className="space-y-4">
        {onboardingFlow.phase_1.inputs.map(input => (
           <div key={input.id} className="bg-white/5 p-3 rounded-lg border border-white/10 flex items-center gap-4">
            {getIconForInput(input.type as string)}
            <input 
              type={input.type}
              placeholder={input.label}
              className="bg-transparent w-full text-foreground/80 outline-none placeholder:text-foreground/30 font-body text-lg"
              onChange={(e) => handleInputChange(input.id, e.target.value)}
              value={(user as any)[input.id]}
              required
            />
          </div>
        ))}
      </div>
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        disabled={!user.birth_date || !user.birth_time || !user.birth_zip}
        onClick={handleNext}
        className="w-full py-4 bg-primary text-primary-foreground font-headline font-semibold text-lg tracking-wider rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-all flex justify-center items-center gap-2"
      >
        {onboardingFlow.phase_1.button_text}
      </motion.button>
    </>
  );

  const renderPhase2 = () => {
    if (!user.signData) return null;
    const questions = onboardingFlow.phase_2.questions_by_element[user.signData.element as keyof typeof onboardingFlow.phase_2.questions_by_element];
    return (
    <>
      <div className="space-y-10">
        {questions.map((q) => (
          <div key={q.id} className="space-y-4">
             <label className="text-center block font-headline text-lg italic text-primary/90">{q.label}</label>
            <input
              type="range"
              min="0"
              max="100"
              value={user.sliders[q.id] || 50}
              onChange={(e) => handleSliderChange(q.id, e.target.value)}
              className="w-full h-1 bg-foreground/20 rounded-lg appearance-none cursor-pointer accent-primary"
            />
             <div className="flex justify-between text-xs font-body tracking-wide text-foreground/60 px-1">
              <span>{q.min_label}</span>
              <span>{q.max_label}</span>
            </div>
          </div>
        ))}
      </div>
      <motion.div className="flex flex-col items-center gap-4 text-center mt-6">
        <p className="font-headline text-sm text-primary/80">Hold to seal your intention</p>
        <motion.button
            onTapStart={() => setIsLoading(true)}
            onTap={() => setTimeout(() => { setIsLoading(false); setStep(s => s + 1); }, 1500)}
            onTapCancel={() => setIsLoading(false)}
            className="w-20 h-20 bg-primary/10 border-2 border-primary/30 rounded-full flex items-center justify-center text-primary/70"
            whileTap={{ scale: 1.1, background: "hsl(var(--primary) / 0.3)" }}
            transition={{ duration: 1.5, ease: "easeOut" }}
        >
          <Fingerprint className="w-10 h-10" />
        </motion.button>
      </motion.div>
    </>
  )};

  const renderPhase3 = () => (
    <>
      <div className="space-y-8">
        {MC_QUESTIONS.map((q) => (
          <div key={q.id} className="space-y-4">
            <p className="font-headline text-lg italic text-primary/90 text-center">{q.text}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {q.options.map((opt) => (
                <button
                  key={opt.val}
                  onClick={() => {
                    const newMc = { ...user.mc, [q.id]: opt.val };
                    setUser((u) => ({ ...u, mc: newMc }));
                    
                    if (Object.keys(newMc).length === MC_QUESTIONS.length) {
                       // Trigger handleReveal slightly after state update
                       setTimeout(() => handleReveal(), 100);
                    }
                  }}
                  className={`p-4 font-body text-sm text-left rounded-lg border transition-all ${
                    user.mc[q.id] === opt.val
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-transparent text-foreground/70 border-foreground/20 hover:border-primary/50 hover:bg-primary/10'
                  }`}
                >
                  {opt.text}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );

  const renderResult = () => (
    <div className="text-center space-y-4">
        <Loader className="w-8 h-8 mx-auto text-primary/80 animate-spin" />
        <p className="font-headline text-lg text-primary/80 italic">Reading the threads...</p>
    </div>
  )


  const renderContent = () => {
    switch (step) {
      case 0: return renderPhase1();
      case 1: return renderPhase2();
      case 2: return renderPhase3();
      case 3: return renderResult();
      default: return null;
    }
  };

  const getElementColor = () => {
    if (!user.signData) return "from-secondary to-background";
    // Using warmer, more subtle gradients
    switch(user.signData.element) {
      case 'fire': return "from-red-900/40 to-orange-800/20";
      case 'earth': return "from-emerald-900/40 to-green-800/20";
      case 'air': return "from-indigo-900/40 to-blue-800/20";
      case 'water': return "from-blue-950/40 to-purple-900/20";
      default: return "from-secondary to-background";
    }
  }
  
  const getTitle = () => {
    if (step === 0) return onboardingFlow.phase_1.title;
    if (step === 1 && user.signData) return onboardingFlow.phase_2.title_template.replace('{sign}', user.signData.sign);
    if (step === 2) return onboardingFlow.phase_3.title;
    return "";
  }

  const getSubtitle = () => {
    if (step === 0) return onboardingFlow.phase_1.subtitle;
    if (step === 1 && user.signData) return onboardingFlow.phase_2.subtitle_template.replace('{element}', user.signData.element);
    if (step === 2) return onboardingFlow.phase_3.subtitle;
    return "";
  }

  return (
    <div className={`min-h-screen w-full bg-gradient-to-br from-background via-background ${getElementColor()} flex items-center justify-center p-6 font-body transition-colors duration-1000`}>
      <div className="w-full max-w-lg bg-background/30 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-primary/10">
          <motion.div
            className="h-full bg-primary"
            initial={{ width: '0%' }}
            animate={{ width: `${(step / 3) * 100}%` }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
          />
        </div>
        
        <div className="flex justify-center items-center mb-8 opacity-70">
          <span className="text-primary/80 font-headline text-sm tracking-widest">PHASE {step + 1} / 4</span>
        </div>
        
        <AnimatePresence mode="wait">
           <motion.div
            key={step}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-8"
           >
              {step < 3 && (
                <div className="text-center space-y-2">
                  <h2 className="text-3xl lg:text-4xl font-headline font-medium tracking-tight text-foreground">{getTitle()}</h2>
                  <p className="text-foreground/60 text-base font-light">{getSubtitle()}</p>
                </div>
              )}
              {renderContent()}
           </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
