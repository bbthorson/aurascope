
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Feather, Fingerprint, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// ==========================================
// 1. THE DATA CANVAS (Expanded Logic)
// ==========================================

const ZODIAC_DATA = {
  fire: { 
    element: "Fire", 
    signs: ["Aries", "Leo", "Sagittarius"], 
    theme: "from-[#FDFBF7] via-[#FFF7ED] to-[#F5E6D3]", 
    accent: "text-amber-700",
    bgAccent: "bg-amber-700",
    sliders: [
      { id: "s1", label: "Where does your spirit recharge?", left: "In Silence", right: "In The Spotlight" }, 
      { id: "s2", label: "When the path is blocked...", left: "I Wait", right: "I Burn Through" }, 
      { id: "s3", label: "How do you seek truth?", left: "Through Study", right: "Through Experience" }
    ] 
  },
  earth: { 
    element: "Earth", 
    signs: ["Taurus", "Virgo", "Capricorn"], 
    theme: "from-[#FDFBF7] via-[#F0FDF4] to-[#E2E8E4]", 
    accent: "text-emerald-800", 
    bgAccent: "bg-emerald-800",
    sliders: [
      { id: "s1", label: "How do you view the unknown?", left: "With Caution", right: "With Hunger" }, 
      { id: "s2", label: "Your ideal connection is...", left: "Deep & Private", right: "Wide & Open" }, 
      { id: "s3", label: "Your gift to the world is...", left: "Structure", right: "Action" }
    ] 
  },
  air: { 
    element: "Air", 
    signs: ["Gemini", "Libra", "Aquarius"], 
    theme: "from-[#FDFBF7] via-[#F5F3FF] to-[#E0E7FF]", 
    accent: "text-indigo-800", 
    bgAccent: "bg-indigo-800",
    sliders: [
      { id: "s1", label: "Your mind prefers...", left: "One Deep Truth", right: "Infinite Possibilities" }, 
      { id: "s2", label: "You respect...", left: "The Ancestors", right: "The Rebels" }, 
      { id: "s3", label: "In conflict, you are...", left: "The Peacekeeper", right: "The Provocateur" }
    ] 
  },
  water: { 
    element: "Water", 
    signs: ["Cancer", "Scorpio", "Pisces"], 
    theme: "from-[#FDFBF7] via-[#FAF5FF] to-[#EADDFF]", 
    accent: "text-violet-900", 
    bgAccent: "bg-violet-900",
    sliders: [
      { id: "s1", label: "How do you carry emotion?", left: "I Hold It", right: "I Release It" }, 
      { id: "s2", label: "Your sanctuary is...", left: "Quiet", right: "Alive" }, 
      { id: "s3", label: "You navigate by...", left: "Logic", right: "Intuition" }
    ] 
  }
};

const MC_QUESTIONS = [
  { id: "q1", text: "The week ends. The noise fades. Where do your feet take you?", options: [{ val: "A", text: "To a place of deep listening." }, { val: "B", text: "To a place of shared energy." }, { val: "C", text: "To a place of silence." }, { val: "D", text: "To a place of invention." }] },
  { id: "q2", text: "Which of these feels heavy with meaning in your hand?", options: [{ val: "A", text: "The knife (Transformation)" }, { val: "B", text: "The lens (Observation)" }, { val: "C", text: "The map (Discovery)" }, { val: "D", text: "The key (Access)" }] },
  { id: "q3", text: "What do you wish to leave behind?", options: [{ val: "A", text: "Understanding" }, { val: "B", "text": "Beauty" }, { val: "C", text: "Healing" }, { val: "D", text: "Victory" }] }
];

// The Combinatorial Logic Dictionary
const ARCHETYPE_DICTIONARY = {
  adjectives: {
    Fire: { inward: "Smoldering", balanced: "Glowing", outward: "Blazing" },
    Earth: { inward: "Rooted", balanced: "Grounded", outward: "Unshakable" },
    Air:   { inward: "Whispering", balanced: "Breezy", outward: "Tempestuous" },
    Water: { inward: "Abyssal", balanced: "Flowing", outward: "Tidal" }
  },
  nouns: {
    A: "Sage",       // Wisdom focused
    B: "Weaver",     // Connection focused
    C: "Alchemist",  // Transformation focused
    D: "Sovereign"   // Authority focused
  },
  descriptions: {
    A: "You seek truth above all else. Your path is one of observation and deep synthesis.",
    B: "You exist in the spaces between people. Your power lies in binding things together.",
    C: "You are never static. You turn the lead of daily life into the gold of experience.",
    D: "You bring order to chaos. You do not wait for permission to build your world."
  }
};

// ==========================================
// 2. HELPER FUNCTIONS
// ==========================================

const getZodiacSign = (day: number, month: number) => {
  const days = [21, 20, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22];
  const signs = ["Aquarius", "Pisces", "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn"];
  if (month === 0 && day <= 20) return "Capricorn";
  if (day < days[month]) return signs[month];
  return signs[(month + 1) % 12];
};

const getElement = (sign: string) => {
  if (["Aries", "Leo", "Sagittarius"].includes(sign)) return ZODIAC_DATA.fire;
  if (["Taurus", "Virgo", "Capricorn"].includes(sign)) return ZODIAC_DATA.earth;
  if (["Gemini", "Libra", "Aquarius"].includes(sign)) return ZODIAC_DATA.air;
  return ZODIAC_DATA.water;
};

// ==========================================
// 3. MAIN COMPONENT
// ==========================================

export default function CalibrationPage() {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  
  // User State
  const [user, setUser] = useState({
    birthDate: "", birthTime: "",
    sign: "", elementConfig: ZODIAC_DATA.air,
    sliders: { s1: 50, s2: 50, s3: 50 },
    mc: { q1: "", q2: "", q3: "" }
  });

  // Derived Result State
  const [archetype, setArchetype] = useState({ title: "", desc: "" });

  // Animation Refs
  const [holdProgress, setHoldProgress] = useState(0);
  const holdInterval = useRef<NodeJS.Timeout | null>(null);
  
  const calculateVibeVector = () => {
    const vector = { mars: 0.1, venus: 0.1, mercury: 0.1, moon: 0.1, saturn: 0.1 };
    
    // Layer 1: Essence (Element)
    const element = user.elementConfig.element;
    if (element === 'Fire') vector.mars += 0.3;
    if (element === 'Earth') vector.saturn += 0.3;
    if (element === 'Air') vector.mercury += 0.3;
    if (element === 'Water') vector.moon += 0.3;

    // Layer 2: Polarity (Sliders)
    const avg = (user.sliders.s1 + user.sliders.s2 + user.sliders.s3) / 300; // Average as 0-1
    if (avg < 0.4) { // Inward
        vector.moon += 0.1;
        vector.saturn += 0.1;
    } else if (avg > 0.6) { // Outward
        vector.mars += 0.1;
        vector.mercury += 0.1;
    } else { // Balanced
        vector.venus += 0.1;
    }

    // Layer 3: Role (MCQs)
    Object.values(user.mc).forEach(val => {
        if (val === 'A') vector.mercury += 0.1; // Wisdom/Sage
        if (val === 'B') vector.venus += 0.1;   // Connection/Weaver
        if (val === 'C') vector.moon += 0.1;     // Change/Alchemist
        if (val === 'D') vector.saturn += 0.1;   // Authority/Sovereign
    });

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


  // --- LOGIC: Calculate Result ---
  const calculateResult = () => {
    // 1. Determine Polarity (Slider Avg)
    const avg = (user.sliders.s1 + user.sliders.s2 + user.sliders.s3) / 3;
    let polarity = "balanced";
    if (avg < 40) polarity = "inward";
    if (avg > 60) polarity = "outward";

    // 2. Determine Role (Mode of MC answers)
    const counts: { [key: string]: number } = { A: 0, B: 0, C: 0, D: 0 };
    Object.values(user.mc).forEach(val => { if(val) counts[val]++ });
    // Find key with max value. If tie, default to priority order A>B>C>D
    const roleKey = Object.keys(counts).reduce((a, b) => counts[a] >= counts[b] ? a : b);

    // 3. Construct Title
    const element = user.elementConfig.element as keyof typeof ARCHETYPE_DICTIONARY.adjectives;
    const adj = ARCHETYPE_DICTIONARY.adjectives[element][polarity as keyof typeof ARCHETYPE_DICTIONARY.adjectives[typeof element]];
    const noun = ARCHETYPE_DICTIONARY.nouns[roleKey as keyof typeof ARCHETYPE_DICTIONARY.nouns];
    
    // 4. Construct Description
    const desc = ARCHETYPE_DICTIONARY.descriptions[roleKey as keyof typeof ARCHETYPE_DICTIONARY.descriptions];

    setArchetype({ 
      title: `The ${adj} ${noun}`,
      desc: desc
    });
  };

  // --- LOGIC: Event Handlers ---
  const startHold = () => {
    if (holdInterval.current) return;
    holdInterval.current = setInterval(() => {
      setHoldProgress(prev => {
        if (prev >= 100) {
          clearInterval(holdInterval.current as NodeJS.Timeout);
          handleNext();
          return 0;
        }
        return prev + 1.5; // Slightly slower for "Friction"
      });
    }, 20);
  };

  const endHold = () => {
    if (holdInterval.current) {
        clearInterval(holdInterval.current);
    }
    holdInterval.current = null;
    setHoldProgress(0);
  };

  useEffect(() => {
    if (user.birthDate) {
      const date = new Date(user.birthDate);
      const sign = getZodiacSign(date.getUTCDate(), date.getUTCMonth());
      const config = getElement(sign);
      setUser(u => ({ ...u, sign, elementConfig: config }));
    }
  }, [user.birthDate]);
  
  useEffect(() => {
    // Automatically advance from MCQs once all are answered
    if (step === 2 && user.mc.q1 && user.mc.q2 && user.mc.q3) {
      const timer = setTimeout(() => handleNext(), 1200);
      return () => clearTimeout(timer);
    }
  }, [user.mc, step]);


  const handleNext = () => {
    if (step === 2) {
      calculateResult();
    }
    
    if (step === 0) {
      setLoading(true);
      setTimeout(() => { setLoading(false); setStep(s => s + 1); }, 2500);
    } else {
      setStep(s => s + 1);
    }
  };

  const enterTheEther = () => {
    const vibeVector = calculateVibeVector();
    const vectorString = encodeURIComponent(JSON.stringify(vibeVector));
    const archetypeTitle = encodeURIComponent(archetype.title);
    router.push(`/login?vector=${vectorString}&archetype=${archetypeTitle}`);
  };

  const reset = () => {
    setStep(0);
    setUser({
      birthDate: "", birthTime: "",
      sign: "", elementConfig: ZODIAC_DATA.air,
      sliders: { s1: 50, s2: 50, s3: 50 },
      mc: { q1: "", q2: "", q3: "" }
    });
  };
  
  if (loading) {
    return (
        <div className={`min-h-screen w-full bg-gradient-to-br ${user.elementConfig.theme} flex flex-col items-center justify-center p-6 transition-colors duration-1000`}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center space-y-4"
            >
              <Sparkles className={`w-8 h-8 mx-auto ${user.elementConfig.accent} animate-pulse`} />
              <p className={`font-serif text-lg ${user.elementConfig.accent} italic`}>Listening to the sky...</p>
            </motion.div>
        </div>
    )
  }

  // ==========================================
  // 4. RENDER PHASES
  // ==========================================

  const renderPhase1 = () => (
    <motion.div key="p1" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} transition={{duration: 1}} className="space-y-12">
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-serif text-stone-800 tracking-tight">The Alignment</h2>
        <p className="text-stone-500 font-serif italic text-sm">To know the stars, we must first know you.</p>
      </div>
      
      <div className="space-y-8 px-4 max-w-xs mx-auto">
        <div className="group relative">
            <label className="text-[10px] font-bold tracking-[0.2em] text-stone-400 absolute -top-4 left-0 uppercase">Date of Arrival</label>
            <input type="date" className="w-full bg-transparent border-b border-stone-300 py-2 text-stone-800 font-serif text-xl focus:outline-none focus:border-stone-500 transition-colors text-center" 
              onChange={(e) => setUser({...user, birthDate: e.target.value})} 
            />
        </div>
        
        <div className="grid grid-cols-2 gap-8">
            <div className="group relative">
                <label className="text-[10px] font-bold tracking-[0.2em] text-stone-400 absolute -top-4 left-0 uppercase">Moment</label>
                <input type="time" className="w-full bg-transparent border-b border-stone-300 py-2 text-stone-800 font-serif text-lg focus:outline-none focus:border-stone-500 transition-colors text-center" 
                   onChange={(e) => setUser({...user, birthTime: e.target.value})} 
                />
            </div>
            <div className="group relative">
                <label className="text-[10px] font-bold tracking-[0.2em] text-stone-400 absolute -top-4 left-0 uppercase">Origin</label>
                <div className="flex items-center justify-center">
                  <input type="text" placeholder="City or Zip" maxLength={5} className="w-full bg-transparent border-b border-stone-300 py-2 text-stone-800 font-serif text-lg focus:outline-none focus:border-stone-500 transition-colors placeholder:text-stone-300 text-center" />
                </div>
            </div>
        </div>
      </div>

      <div className="pt-8 flex justify-center">
        <button disabled={!user.birthDate} onClick={handleNext} className="group flex flex-col items-center gap-3 text-stone-400 hover:text-stone-800 transition-colors disabled:opacity-30 disabled:cursor-not-allowed">
            <span className="text-[10px] tracking-[0.3em] uppercase font-medium">Begin Alignment</span>
            <Feather size={20} className="group-hover:-translate-y-1 transition-transform duration-700 ease-out" />
        </button>
      </div>
    </motion.div>
  );

  const renderPhase2 = () => (
    <motion.div key="p2" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} transition={{duration: 1}} className="space-y-12">
      <div className="text-center space-y-3">
        <h2 className="text-2xl font-serif text-stone-800">Reflecting your {user.sign} nature.</h2>
        <p className="text-stone-500 text-xs leading-relaxed max-w-xs mx-auto">
          The stars gave you <span className={`font-semibold ${user.elementConfig.accent}`}>{user.elementConfig.element}</span> energy. <br/>Now, show us how you wield it.
        </p>
      </div>

      <div className="space-y-12 px-2">
        {user.elementConfig.sliders.map((s) => (
          <div key={s.id} className="space-y-5">
            <p className="text-center font-serif text-lg text-stone-700">{s.label}</p>
            <div className="flex items-center gap-4 text-[9px] tracking-[0.15em] text-stone-400 uppercase font-bold">
                <span className="flex-1 text-right transition-colors duration-300" style={{color: user.sliders[s.id as keyof typeof user.sliders] < 40 ? '#44403C' : ''}}>{s.left}</span>
                
                <input 
                  type="range" min="0" max="100" defaultValue="50" 
                  onChange={(e) => setUser(u => ({...u, sliders: {...u.sliders, [s.id]: parseInt(e.target.value)}}))} 
                  className="w-32 h-0.5 bg-stone-300 rounded-lg appearance-none cursor-pointer accent-stone-700 hover:accent-stone-900" 
                />
                
                <span className="flex-1 text-left transition-colors duration-300" style={{color: user.sliders[s.id as keyof typeof user.sliders] > 60 ? '#44403C' : ''}}>{s.right}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-6 flex flex-col items-center gap-6">
        <div 
          className="relative cursor-pointer touch-none select-none" 
          onMouseDown={startHold} onMouseUp={endHold} onMouseLeave={endHold} 
          onTouchStart={startHold} onTouchEnd={endHold}
        >
            <svg className="w-20 h-20 transform -rotate-90">
                <circle cx="40" cy="40" r="38" stroke="#E7E5E4" strokeWidth="1" fill="none" />
                <circle cx="40" cy="40" r="38" stroke="#44403C" strokeWidth="2" fill="none" 
                  strokeDasharray="238" 
                  strokeDashoffset={238 - (238 * holdProgress) / 100} 
                  className="transition-all duration-75" 
                />
            </svg>
            <Fingerprint size={28} strokeWidth={1} className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${holdProgress > 0 ? 'text-stone-800 scale-110' : 'text-stone-300'} transition-all duration-500`} />
        </div>
        <p className="text-[10px] tracking-[0.25em] text-stone-400 uppercase animate-pulse">Hold to Seal Intention</p>
      </div>
    </motion.div>
  );

  const renderPhase3 = () => (
    <motion.div key="p3" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} transition={{duration: 1}} className="space-y-10">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-serif text-stone-800">The Final Threads.</h2>
        <p className="text-stone-400 text-xs tracking-widest uppercase">Select what calls to you</p>
      </div>

      <div className="space-y-8">
        {MC_QUESTIONS.map((q) => (
          <div key={q.id} className="space-y-4">
            <p className="text-stone-800 font-serif text-lg text-center leading-tight">{q.text}</p>
            <div className="grid grid-cols-1 gap-3">
              {q.options.map((opt) => (
                <button key={opt.val} 
                  onClick={() => setUser(u => ({...u, mc: {...u.mc, [q.id]: opt.val}}))} 
                  className={`
                    group flex items-center w-full py-3 px-4 text-sm font-sans tracking-wide transition-all border-l-2 
                    ${user.mc[q.id as keyof typeof user.mc] === opt.val 
                      ? "border-stone-800 text-stone-900 bg-white/40 shadow-sm translate-x-1" 
                      : "border-stone-200 text-stone-400 hover:border-stone-400 hover:text-stone-600 hover:bg-white/20"} 
                    text-left relative overflow-hidden`}
                >
                  <span className={`text-[10px] font-bold mr-3 w-4 ${user.mc[q.id as keyof typeof user.mc] === opt.val ? 'text-stone-800' : 'text-stone-300'}`}>{opt.val}</span>
                  {opt.text}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="pt-8 flex justify-center h-16">
         {(!user.mc.q1 || !user.mc.q2 || !user.mc.q3) && 
            <button disabled className="text-[10px] tracking-[0.3em] uppercase text-stone-400">
                Reveal The Pattern
            </button>
         }
      </div>
    </motion.div>
  );

  const renderResult = () => (
    <motion.div key="p4" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} transition={{duration: 1}} className="space-y-8 w-full">
        <div className="text-center space-y-4">
            <div className="inline-block px-4 py-1 border border-stone-800/20 rounded-full text-[9px] tracking-[0.25em] uppercase text-stone-600 mb-2 bg-white/20 backdrop-blur-sm">
              Analysis Complete
            </div>
            <h2 className="text-4xl md:text-5xl font-serif text-stone-800 leading-tight">{archetype.title}</h2>
            <div className="flex justify-center items-center gap-2 text-stone-500 text-[10px] tracking-[0.2em] uppercase">
               <span>{user.sign}</span>
               <span className="text-stone-300">•</span>
               <span>{user.elementConfig.element}</span>
            </div>
        </div>

        {/* Dynamic Generative Visual */}
        <div className="relative w-64 h-64 mx-auto my-8 group">
            <div className="absolute inset-0 border border-stone-400/30 rounded-full scale-90 animate-pulse-slow"></div>
            <div className="absolute inset-0 border border-stone-400/10 rounded-full scale-110"></div>
            
            <svg viewBox="0 0 100 100" className="absolute top-0 left-0 w-full h-full drop-shadow-xl transition-all duration-1000 ease-out">
                {/* Background Element Triangle */}
                <polygon points="50,15 85,80 15,80" fill="none" stroke="#A8A29E" strokeWidth="0.5" opacity="0.3" />
                
                {/* User Data Shape */}
                <polygon 
                  points={`50,${100 - user.sliders.s1} ${user.sliders.s2},90 90,${user.sliders.s3}`} 
                  fill="currentColor" 
                  className={`${user.elementConfig.accent} opacity-20`}
                />
                <polygon 
                  points={`50,${100 - user.sliders.s1} ${user.sliders.s2},90 90,${user.sliders.s3}`} 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="1"
                  className={user.elementConfig.accent}
                />
                
                {/* Vertices */}
                <circle cx="50" cy={100 - user.sliders.s1} r="2" className={`${user.elementConfig.accent} fill-current`} />
                <circle cx={user.sliders.s2} cy="90" r="2" className={`${user.elementConfig.accent} fill-current`} />
                <circle cx="90" cy={user.sliders.s3} r="2" className={`${user.elementConfig.accent} fill-current`} />
            </svg>
        </div>

        <div className="text-center max-w-sm mx-auto space-y-8">
            <p className="font-serif text-lg leading-relaxed text-stone-700 italic">
              "Now, let us use this key to unlock your personal corner of the cosmos."
            </p>
            <button onClick={enterTheEther} className="border border-stone-800 text-stone-800 rounded-full px-6 py-2 text-sm font-bold tracking-widest hover:bg-stone-800 hover:text-white transition-colors">
              [ Enter the Ether ]
            </button>
            <div className="h-px w-12 bg-stone-300 mx-auto"></div>
            <button onClick={reset} className="flex items-center justify-center gap-2 mx-auto text-stone-400 hover:text-stone-600 transition-colors">
              <RefreshCw size={14} />
              <span className="text-xs">Start Over</span>
            </button>
        </div>
    </motion.div>
  );

  const renderContent = () => {
    switch(step) {
      case 0: return renderPhase1();
      case 1: return renderPhase2();
      case 2: return renderPhase3();
      case 3: return renderResult();
      default: return null;
    }
  }

  return (
    <main className={`min-h-screen w-full bg-gradient-to-br ${user.elementConfig.theme} flex items-center justify-center p-6 font-sans transition-colors duration-1000`}>
      <div className="w-full max-w-lg bg-white/30 backdrop-blur-2xl border border-white/40 rounded-3xl p-4 md:p-8 shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1">
          <motion.div 
            className={`h-full ${user.elementConfig.bgAccent}`}
            initial={{ width: '0%' }}
            animate={{ width: `${(step / 3) * 100}%` }}
            transition={{ duration: 0.7, ease: "easeInOut" }}
          />
        </div>
        
        <AnimatePresence mode="wait">
            {renderContent()}
        </AnimatePresence>
      </div>
    </main>
  );
}
