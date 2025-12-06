'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, ArrowRight, Moon, Sun, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import zodiacReference from '@/lib/zodiac_reference.json';
import onboardingFlow from '@/lib/onboarding_flow.json';

// --- DATA ---
// Kept for Phase 3 as it's not in the new JSON files
const MC_QUESTIONS = [
  {
    id: 'q1',
    text: "It's Friday night. The world is yours. Where do we find you?",
    options: [
      { val: 'A', text: 'A dimly lit jazz cellar (Complexity)' },
      { val: 'B', text: 'A crowded rooftop party (Energy)' },
      { val: 'C', text: 'In a sensory deprivation tank (Reset)' },
      { val: 'D', text: 'Building a prototype (Creation)' },
    ],
  },
  {
    id: 'q2',
    text: 'Pick the object that feels heavy in your hand.',
    options: [
      { val: 'A', text: "A chef's knife (Process)" },
      { val: 'B', text: 'A vintage camera (Observation)' },
      { val: 'C', text: 'A game controller (Strategy)' },
      { val: 'D', text: 'A passport (Exploration)' },
    ],
  },
  {
    id: 'q3',
    text: 'What is the ultimate currency?',
    options: [
      { val: 'A', text: 'Truth' },
      { val: 'B', text: 'Influence' },
      { val: 'C', text: 'Peace' },
      { val: 'D', text: 'Legacy' },
    ],
  },
];

// --- HELPER FUNCTIONS ---

const getZodiacDetails = (birthDate) => {
  if (!birthDate) return null;
  const date = new Date(birthDate);
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const dateStr = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  for (const signData of zodiacReference) {
    const { start, end } = signData.date_range;
    // Handle Capricorn's year-spanning range
    if (signData.sign === 'Capricorn') {
      if (dateStr >= start || dateStr <= end) {
        return signData;
      }
    } else if (dateStr >= start && dateStr <= end) {
      return signData;
    }
  }
  return null; // Should not happen with valid dates
};

// --- MAIN COMPONENT ---

export default function CosmicApp() {
  const [step, setStep] = useState(0);
  const [user, setUser] = useState({
    birth_date: '',
    birth_time: '',
    birth_zip: '',
    signData: null,
    sliders: {},
    mc: { q1: '', q2: '', q3: '' },
  });
  const router = useRouter();

  useEffect(() => {
    if (user.birth_date) {
      const signDetails = getZodiacDetails(user.birth_date);
      if (signDetails) {
        const initialSliders = onboardingFlow.phase_2.questions_by_element[
          signDetails.element
        ].reduce((acc, slider) => {
          acc[slider.id] = slider.default_val;
          return acc;
        }, {});
        setUser((u) => ({ ...u, signData: signDetails, sliders: initialSliders }));
      }
    }
  }, [user.birth_date]);

  const handleInputChange = (id, value) => {
    setUser((u) => ({ ...u, [id]: value }));
  };

  const handleSliderChange = (id, val) => {
    setUser((u) => ({ ...u, sliders: { ...u.sliders, [id]: parseInt(val) } }));
  };
  
  const calculateVibeVectorFromArchetype = (sign, sliders, mc) => {
    if (!user.signData) return {};
    const vector = { mars: 0.1, venus: 0.1, mercury: 0.1, moon: 0.1, saturn: 0.1 };
    const element = user.signData.element;

    if (element === 'fire') vector.mars += 0.3;
    if (element === 'earth') vector.saturn += 0.3;
    if (element === 'air') vector.mercury += 0.3;
    if (element === 'water') vector.moon += 0.3;

    const sliderValues = Object.values(sliders);
    const avgScore = sliderValues.reduce((sum, val: number) => sum + val, 0) / (sliderValues.length || 1);
    
    if (avgScore > 70) vector.mars += 0.2; // Catalyst
    if (avgScore < 30) vector.saturn += 0.2; // Architect
    else vector.venus += 0.1; // Observer

    if (mc.q1 === 'B') vector.mars += 0.15; // Energy
    if (mc.q1 === 'D') vector.saturn += 0.15; // Creation
    if (mc.q2 === 'A') { vector.mars += 0.1; vector.saturn += 0.1; } // Process
    if (mc.q2 === 'C') vector.mercury += 0.1; // Strategy
    if (mc.q3 === 'B') vector.mercury += 0.1; // Influence
    if (mc.q3 === 'D') vector.saturn += 0.1; // Legacy
    
    const total = Object.values(vector).reduce((sum, val) => sum + val, 0);
    if (total > 0) {
      for (const key in vector) {
        const planetKey = key as keyof typeof vector;
        vector[planetKey] = Math.max(0, Math.min(1, vector[planetKey] / total));
        vector[planetKey] = Math.round(vector[planetKey] * 100) / 100;
      }
    }
    return vector;
  }

  const handleNext = () => setStep((s) => s + 1);

  const handleReveal = () => {
    if (!user.signData) return;
    const vibeVector = calculateVibeVectorFromArchetype(user.signData.sign, user.sliders, user.mc);
    const vectorString = encodeURIComponent(JSON.stringify(vibeVector));
    handleNext(); // Go to results view
    setTimeout(() => {
      router.push(`/dashboard?vector=${vectorString}`);
    }, 4000);
  };
  
  const getIconForInput = (type) => {
    switch(type) {
      case 'date': return <Sun className="text-amber-400" />;
      case 'time': return <Moon className="text-blue-300" />;
      default: return <MapPin className="text-emerald-400" />;
    }
  }

  // --- RENDERERS ---

  const renderPhase1 = () => (
    <>
      <div className="space-y-4">
        {onboardingFlow.phase_1.inputs.map(input => (
           <div key={input.id} className="bg-white/10 p-4 rounded-lg border border-white/10 flex items-center gap-4">
            {getIconForInput(input.type)}
            <input 
              type={input.type}
              placeholder={input.placeholder}
              className="bg-transparent w-full text-white outline-none placeholder:text-white/30"
              onChange={(e) => handleInputChange(input.id, e.target.value)}
              value={user[input.id]}
              required={input.required}
            />
          </div>
        ))}
      </div>
      <button
        disabled={!user.birth_date || !user.birth_time || !user.birth_zip}
        onClick={handleNext}
        className="w-full py-4 bg-white text-black font-bold tracking-widest rounded hover:bg-white/90 disabled:opacity-50 transition-all flex justify-center items-center gap-2"
      >
        CALCULATE CHART <ArrowRight size={16} />
      </button>
    </>
  );

  const renderPhase2 = () => {
    if (!user.signData) return null;
    const questions = onboardingFlow.phase_2.questions_by_element[user.signData.element];
    return (
    <>
      <div className="space-y-8">
        {questions.map((q) => (
          <div key={q.id} className="space-y-3">
            <div className="flex justify-between text-xs font-bold tracking-widest text-white/80">
              <span>{q.min_label.toUpperCase()}</span>
              <span className="text-white">{q.label}</span>
              <span>{q.max_label.toUpperCase()}</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={user.sliders[q.id] || q.default_val}
              onChange={(e) => handleSliderChange(q.id, e.target.value)}
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white"
            />
          </div>
        ))}
      </div>
      <button onClick={handleNext} className="w-full py-4 bg-white/10 border border-white/20 text-white font-bold tracking-widest rounded hover:bg-white/20 transition-all">
        CONFIRM RESONANCE
      </button>
    </>
  )};

  const renderPhase3 = () => (
    <>
      <div className="space-y-6">
        {MC_QUESTIONS.map((q) => (
          <div key={q.id} className="space-y-3">
            <p className="text-white text-sm font-medium">{q.text}</p>
            <div className="grid grid-cols-2 gap-2">
              {q.options.map((opt) => (
                <button
                  key={opt.val}
                  onClick={() => setUser((u) => ({ ...u, mc: { ...u.mc, [q.id]: opt.val } }))}
                  className={`p-3 text-xs text-left rounded border transition-all ${
                    user.mc[q.id] === opt.val
                      ? 'bg-white text-black border-white'
                      : 'bg-transparent text-white/70 border-white/10 hover:border-white/40'
                  }`}
                >
                  {opt.text}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button
        onClick={handleReveal}
        disabled={!user.mc.q1 || !user.mc.q2 || !user.mc.q3}
        className="w-full py-4 bg-white text-black font-bold tracking-widest rounded hover:bg-white/90 disabled:opacity-50 transition-all mt-4"
      >
        REVEAL MY GRAPH
      </button>
    </>
  );

  const renderResult = () => {
    if (!user.signData) return null;
    const sliderValues = Object.values(user.sliders);
    const avgScore = sliderValues.reduce((sum: number, val: number) => sum + val, 0) / sliderValues.length;
    let archetype = "THE OBSERVER";
    if (avgScore > 70) archetype = "THE CATALYST";
    if (avgScore < 30) archetype = "THE ARCHITECT";
    
    return (
      <div className="space-y-8 text-center">
        <div>
          <h2 className="text-4xl font-black text-white tracking-tighter mb-1">{archetype}</h2>
          <p className="text-white/50 text-xs tracking-[0.3em] uppercase">{user.signData.sign} • {user.signData.element}</p>
        </div>

        <div className="relative w-64 h-64 mx-auto">
          <svg viewBox="0 0 100 100" className="w-full h-full opacity-30">
            <circle cx="50" cy="50" r="45" fill="none" stroke="white" strokeWidth="0.5" />
            <circle cx="50" cy="50" r="30" fill="none" stroke="white" strokeWidth="0.5" />
            <circle cx="50" cy="50" r="15" fill="none" stroke="white" strokeWidth="0.5" />
            <line x1="50" y1="5" x2="50" y2="95" stroke="white" strokeWidth="0.5" />
            <line x1="5" y1="50" x2="95" y2="50" stroke="white" strokeWidth="0.5" />
          </svg>
          <svg viewBox="0 0 100 100" className="absolute top-0 left-0 w-full h-full drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
            <motion.polygon
              points={`50,${100 - (user.sliders[Object.keys(user.sliders)[0]] || 50)} ${user.sliders[Object.keys(user.sliders)[1]] || 50},90 90,${user.sliders[Object.keys(user.sliders)[2]] || 50}`}
              fill="rgba(255,255,255,0.2)"
              stroke="white"
              strokeWidth="2"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1, ease: 'easeInOut' }}
            />
          </svg>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -mt-4 text-[10px] text-white font-bold">INTENSITY</div>
          <div className="absolute bottom-0 right-0 -mb-4 text-[10px] text-white font-bold">CREATION</div>
          <div className="absolute bottom-0 left-0 -mb-4 text-[10px] text-white font-bold">LOGIC</div>
        </div>

        <div className="bg-black/20 p-6 rounded-xl border border-white/10 text-center space-y-4">
          <h3 className="font-headline italic text-lg text-primary">"The Cosmic Read"</h3>
          <p className="text-white/80 text-sm leading-relaxed">
            Your {user.signData.sign} sun pulls you toward {user.signData.element === 'fire' ? 'action' : 'depth'}, but your calibration suggests you are seeking
            {avgScore > 50 ? ' external validation and high-energy environments.' : ' internal mastery and quiet control.'}
            <br /><br />
            Based on your choice of <strong>{MC_QUESTIONS[0].options.find(o => o.val === user.mc.q1)?.text.split('(')[0]}</strong>,
            we recommend looking into:
          </p>
          <div className="flex flex-wrap gap-2 justify-center pt-2">
            {['Strategy Games', 'Mixology', 'Industrial Design'].map(tag => (
              <span key={tag} className="px-3 py-1 bg-white text-black text-xs font-bold rounded-full">{tag}</span>
            ))}
          </div>
        </div>
      </div>
    );
  };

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
    if (!user.signData) return "from-slate-900 to-black";
    switch(user.signData.element) {
      case 'fire': return "from-red-900 to-orange-800";
      case 'earth': return "from-emerald-900 to-green-800";
      case 'air': return "from-indigo-900 to-blue-800";
      case 'water': return "from-blue-950 to-purple-900";
      default: return "from-slate-900 to-black";
    }
  }
  
  const getTitle = () => {
    if (step === 0) return onboardingFlow.phase_1.title;
    if (step === 1 && user.signData) return onboardingFlow.phase_2.title_template.replace('{sign}', user.signData.sign);
    if (step === 2) return "THE MANIFESTATION"; // From old implementation
    return "";
  }

  const getSubtitle = () => {
    if (step === 0) return onboardingFlow.phase_1.subtitle;
    if (step === 1 && user.signData) return onboardingFlow.phase_2.subtitle_template.replace('{element}', user.signData.element);
    if (step === 2) return "Finalizing interest vectors."; // From old implementation
    return "";
  }

  return (
    <div className={`min-h-screen w-full bg-gradient-to-br ${getElementColor()} flex items-center justify-center p-6 font-body transition-colors duration-1000`}>
      <div className="max-w-md w-full bg-black/20 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-white/10">
          <motion.div
            className="h-full bg-white"
            initial={{ width: '0%' }}
            animate={{ width: `${(step / 3) * 100}%` }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
          />
        </div>
        
        <div className="flex justify-between items-center mb-8 opacity-50">
          <Sparkles className="text-white w-5 h-5" />
          <span className="text-white/60 text-xs tracking-widest">PHASE {step + 1} / 4</span>
        </div>
        
        <AnimatePresence mode="wait">
           <motion.div
            key={step}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col gap-6"
           >
              {step < 3 && (
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-light tracking-widest text-white uppercase">{getTitle()}</h2>
                  <p className="text-white/60 text-sm">{getSubtitle()}</p>
                </div>
              )}
              {renderContent()}
           </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
