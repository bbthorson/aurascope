
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, ArrowRight, Moon, Sun, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- CONFIGURATION & DATA ---

const ZODIAC_DATA = {
  fire: {
    element: "Fire",
    signs: ["Aries", "Leo", "Sagittarius"],
    color: "from-red-900 to-orange-800",
    sliders: [
      { id: "s1", label: "Energy Source", left: "Solitude", right: "The Spotlight" },
      { id: "s2", label: "Impulse Control", left: "Wait & See", right: "Act Now" },
      { id: "s3", label: "Learning Style", left: "By the Book", right: "Trial by Fire" }
    ]
  },
  earth: {
    element: "Earth",
    signs: ["Taurus", "Virgo", "Capricorn"],
    color: "from-emerald-900 to-green-800",
    sliders: [
      { id: "s1", label: "Risk Tolerance", left: "Guaranteed Return", right: "High Stakes" },
      { id: "s2", label: "Social Battery", left: "Small Circle", right: "Open Network" },
      { id: "s3", label: "Project Style", left: "Architecting", right: "Executing" }
    ]
  },
  air: {
    element: "Air",
    signs: ["Gemini", "Libra", "Aquarius"],
    color: "from-indigo-900 to-blue-800",
    sliders: [
      { id: "s1", label: "Focus Depth", left: "Deep Dive", right: "Rabbit Holes" },
      { id: "s2", label: "Tradition vs. Novelty", left: "Tried & True", right: "Avant-Garde" },
      { id: "s3", label: "Communication", left: "Diplomatic", right: "Provocative" }
    ]
  },
  water: {
    element: "Water",
    signs: ["Cancer", "Scorpio", "Pisces"],
    color: "from-blue-950 to-purple-900",
    sliders: [
      { id: "s1", label: "Emotional Processing", left: "Internalize", right: "Express" },
      { id: "s2", label: "Environment", left: "Sanctuary", right: "Chaos" },
      { id: "s3", label: "Decision Making", left: "Data-Driven", right: "Gut Feeling" }
    ]
  }
};

const MC_QUESTIONS = [
  {
    id: "q1",
    text: "It's Friday night. The world is yours. Where do we find you?",
    options: [
      { val: "A", text: "A dimly lit jazz cellar (Complexity)" },
      { val: "B", text: "A crowded rooftop party (Energy)" },
      { val: "C", text: "In a sensory deprivation tank (Reset)" },
      { val: "D", text: "Building a prototype (Creation)" }
    ]
  },
  {
    id: "q2",
    text: "Pick the object that feels heavy in your hand.",
    options: [
      { val: "A", text: "A chef's knife (Process)" },
      { val: "B", text: "A vintage camera (Observation)" },
      { val: "C", text: "A game controller (Strategy)" },
      { val: "D", text: "A passport (Exploration)" }
    ]
  },
  {
    id: "q3",
    text: "What is the ultimate currency?",
    options: [
      { val: "A", text: "Truth" },
      { val: "B", text: "Influence" },
      { val: "C", text: "Peace" },
      { val: "D", text: "Legacy" }
    ]
  }
];

// --- HELPER FUNCTIONS ---

const getZodiacSign = (day, month) => {
  const days = [21, 20, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22];
  const signs = ["Aquarius", "Pisces", "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn"];
  let sign = "";
  // Adjust for month being 0-indexed and day being 1-indexed
  const correctedMonth = month;
  if (correctedMonth === 0 && day <= 20) { // January Capricorn
    sign = "Capricorn";
  } else if (day < days[correctedMonth]) {
    sign = signs[correctedMonth];
  } else {
    sign = signs[(correctedMonth + 1) % 12];
  }
  return sign;
};

const getElement = (sign) => {
  if (["Aries", "Leo", "Sagittarius"].includes(sign)) return ZODIAC_DATA.fire;
  if (["Taurus", "Virgo", "Capricorn"].includes(sign)) return ZODIAC_DATA.earth;
  if (["Gemini", "Libra", "Aquarius"].includes(sign)) return ZODIAC_DATA.air;
  return ZODIAC_DATA.water;
};

// --- MAIN COMPONENT ---

export default function CosmicApp() {
  const [step, setStep] = useState(0);
  const [user, setUser] = useState({
    name: "",
    birthDate: "",
    birthTime: "",
    location: "",
    sign: "",
    elementConfig: null,
    sliders: { s1: 50, s2: 50, s3: 50 },
    mc: { q1: "", q2: "", q3: "" }
  });
  const router = useRouter();

  useEffect(() => {
    if (user.birthDate) {
      const date = new Date(user.birthDate);
      const sign = getZodiacSign(date.getUTCDate(), date.getUTCMonth());
      const config = getElement(sign);
      setUser(u => ({ ...u, sign, elementConfig: config }));
    }
  }, [user.birthDate]);
  
  const calculateVibeVectorFromArchetype = (sign, sliders, mc) => {
    const vector = { mars: 0.1, venus: 0.1, mercury: 0.1, moon: 0.1, saturn: 0.1 };
    const element = getElement(sign).element;

    // Element contribution
    if (element === 'Fire') vector.mars += 0.3;
    if (element === 'Earth') vector.saturn += 0.3;
    if (element === 'Air') vector.mercury += 0.3;
    if (element === 'Water') vector.moon += 0.3;

    // Slider contribution
    const avgScore = (sliders.s1 + sliders.s2 + sliders.s3) / 3;
    if (avgScore > 70) vector.mars += 0.2; // Catalyst
    if (avgScore < 30) vector.saturn += 0.2; // Architect
    else vector.venus += 0.1; // Observer

    // MC contribution
    if (mc.q1 === 'B') vector.mars += 0.15; // Energy
    if (mc.q1 === 'D') vector.saturn += 0.15; // Creation
    if (mc.q2 === 'A') vector.mars += 0.1; vector.saturn += 0.1; // Process
    if (mc.q2 === 'C') vector.mercury += 0.1; // Strategy
    if (mc.q3 === 'B') vector.mercury += 0.1; // Influence
    if (mc.q3 === 'D') vector.saturn += 0.1; // Legacy
    
    // Normalize
    const total = Object.values(vector).reduce((sum, val) => sum + val, 0);
    if (total > 0) {
      for (const key in vector) {
        vector[key as keyof typeof vector] = Math.max(0, Math.min(1, vector[key as keyof typeof vector] / total));
        vector[key as keyof typeof vector] = Math.round(vector[key as keyof typeof vector] * 100) / 100;
      }
    }
    return vector;
  }

  const handleSliderChange = (id, val) => {
    setUser(u => ({ ...u, sliders: { ...u.sliders, [id]: parseInt(val) } }));
  };

  const handleNext = () => setStep(s => s + 1);

  const handleReveal = () => {
    const vibeVector = calculateVibeVectorFromArchetype(user.sign, user.sliders, user.mc);
    const vectorString = encodeURIComponent(JSON.stringify(vibeVector));
    handleNext(); // Go to results view
    // Navigate to dashboard after a delay to show results
    setTimeout(() => {
        router.push(`/dashboard?vector=${vectorString}`);
    }, 4000);
  };
  
  const currentStepData = {
    title: "",
    subtitle: ""
  };
  
  if (step === 0) {
    currentStepData.title = "THE ORIGIN";
    currentStepData.subtitle = "To know where you are going, we must know when you arrived.";
  } else if (step === 1 && user.elementConfig) {
    currentStepData.title = `${user.sign} CALIBRATION`;
    currentStepData.subtitle = `Your chart indicates ${user.elementConfig.element} energy. Adjust the frequencies to match your reality.`;
  } else if (step === 2) {
    currentStepData.title = "THE MANIFESTATION";
    currentStepData.subtitle = "Finalizing interest vectors.";
  }


  // --- RENDERERS ---

  const renderPhase1 = () => (
    <>
      <div className="space-y-4">
        <div className="bg-white/10 p-4 rounded-lg border border-white/10 flex items-center gap-4">
          <Sun className="text-amber-400" />
          <input 
            type="date" 
            className="bg-transparent w-full text-white outline-none"
            onChange={(e) => setUser({...user, birthDate: e.target.value})}
            value={user.birthDate}
          />
        </div>
        <div className="bg-white/10 p-4 rounded-lg border border-white/10 flex items-center gap-4">
          <Moon className="text-blue-300" />
          <input 
            type="time" 
            className="bg-transparent w-full text-white outline-none"
            onChange={(e) => setUser({...user, birthTime: e.target.value})}
            value={user.birthTime}
          />
        </div>
        <div className="bg-white/10 p-4 rounded-lg border border-white/10 flex items-center gap-4">
          <MapPin className="text-emerald-400" />
          <input 
            type="text" 
            placeholder="City of Birth"
            className="bg-transparent w-full text-white outline-none placeholder:text-white/30"
            onChange={(e) => setUser({...user, location: e.target.value})}
            value={user.location}
          />
        </div>
      </div>
      <button 
        disabled={!user.birthDate}
        onClick={handleNext}
        className="w-full py-4 bg-white text-black font-bold tracking-widest rounded hover:bg-white/90 disabled:opacity-50 transition-all flex justify-center items-center gap-2"
      >
        CALCULATE CHART <ArrowRight size={16} />
      </button>
    </>
  );

  const renderPhase2 = () => (
    <>
      <div className="space-y-8">
        {user.elementConfig.sliders.map((s) => (
          <div key={s.id} className="space-y-3">
            <div className="flex justify-between text-xs font-bold tracking-widest text-white/80">
              <span>{s.left.toUpperCase()}</span>
              <span className="text-white">{s.label}</span>
              <span>{s.right.toUpperCase()}</span>
            </div>
            <input 
              type="range" 
              min="0" max="100" 
              value={user.sliders[s.id]}
              onChange={(e) => handleSliderChange(s.id, e.target.value)}
              className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white"
            />
          </div>
        ))}
      </div>
      <button onClick={handleNext} className="w-full py-4 bg-white/10 border border-white/20 text-white font-bold tracking-widest rounded hover:bg-white/20 transition-all">
        CONFIRM RESONANCE
      </button>
    </>
  );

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
                  onClick={() => setUser(u => ({...u, mc: {...u.mc, [q.id]: opt.val}}))}
                  className={`p-3 text-xs text-left rounded border transition-all ${
                    user.mc[q.id] === opt.val 
                    ? "bg-white text-black border-white" 
                    : "bg-transparent text-white/70 border-white/10 hover:border-white/40"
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
    const avgScore = (user.sliders.s1 + user.sliders.s2 + user.sliders.s3) / 3;
    let archetype = "THE OBSERVER";
    if (avgScore > 70) archetype = "THE CATALYST";
    if (avgScore < 30) archetype = "THE ARCHITECT";
    
    return (
      <div className="space-y-8 text-center">
        <div>
          <h2 className="text-4xl font-black text-white tracking-tighter mb-1">{archetype}</h2>
          <p className="text-white/50 text-xs tracking-[0.3em] uppercase">{user.sign} • {user.elementConfig.element}</p>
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
              points={`50,${100 - user.sliders.s1} ${user.sliders.s2},90 90,${user.sliders.s3}`}
              fill="rgba(255,255,255,0.2)"
              stroke="white"
              strokeWidth="2"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1, ease: "easeInOut" }}
            />
          </svg>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -mt-4 text-[10px] text-white font-bold">INTENSITY</div>
          <div className="absolute bottom-0 right-0 -mb-4 text-[10px] text-white font-bold">CREATION</div>
          <div className="absolute bottom-0 left-0 -mb-4 text-[10px] text-white font-bold">LOGIC</div>
        </div>

        <div className="bg-black/20 p-6 rounded-xl border border-white/10 text-center space-y-4">
          <h3 className="font-headline italic text-lg text-primary">"The Cosmic Read"</h3>
          <p className="text-white/80 text-sm leading-relaxed">
            Your {user.sign} sun pulls you toward {user.elementConfig.element === "Fire" ? "action" : "depth"}, but your calibration suggests you are seeking 
            {avgScore > 50 ? " external validation and high-energy environments." : " internal mastery and quiet control."} 
            <br/><br/>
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
  }

  return (
    <div className={`min-h-screen w-full bg-gradient-to-br ${user.elementConfig ? user.elementConfig.color : "from-slate-900 to-black"} flex items-center justify-center p-6 font-body transition-colors duration-1000`}>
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
                  <h2 className="text-2xl font-light tracking-widest text-white uppercase">{currentStepData.title}</h2>
                  <p className="text-white/60 text-sm">{currentStepData.subtitle}</p>
                </div>
              )}
              {renderContent()}
           </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
