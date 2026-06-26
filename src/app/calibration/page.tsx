'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Feather, Fingerprint, RefreshCw, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import zodiacReference from '@/lib/zodiac_reference.json';
import { useTranslation } from '@/hooks/use-translation';
import { generateCalibrationSliders } from '@/ai/flows/generate-calibration-sliders';
import { generateBinaryQuestions } from '@/ai/flows/generate-binary-questions';
import { generateInitialVocabulary } from '@/ai/flows/generate-initial-vocabulary';
import { getCoordinates, calculateNatalChart, type NatalChart } from '@/lib/astrology-utils';
import { useSession } from '@/lib/session-context';
import { writeVibeVector, writeVocabulary } from '@/lib/lexicon-client';
import type { VibeVector, PlanetKey, CalibrationSlider, BinaryQuestion, BinaryAnswer } from '@/types';

// ==========================================
// 1. TYPE DEFINITIONS
// ==========================================

type ZodiacData = {
  [key: string]: {
    element: string;
    theme: string;
    accent: string;
    bgAccent: string;
    sliders: Array<{ id: string; label: string; left: string; right: string; leftPlanet: PlanetKey; rightPlanet: PlanetKey }>;
  };
};

type ArchetypeDictionary = {
  adjectives: { [key: string]: { inward: string; balanced: string; outward: string } };
  nouns: { [key: string]: string };
  descriptions: { [key: string]: string };
};

type FallbackBinaryQuestions = {
  [key: string]: Array<{
    question: string;
    optionA: { text: string; planet: PlanetKey; weight: number };
    optionB: { text: string; planet: PlanetKey; weight: number };
  }>;
};

// ==========================================
// 2. HELPER FUNCTIONS
// ==========================================

const getZodiacSign = (birthDate: string) => {
  const date = new Date(birthDate);
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const formattedDate = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  for (const sign of zodiacReference) {
    const { start, end } = sign.date_range;
    if (start > end) {
      if (formattedDate >= start || formattedDate <= end) return sign;
    } else {
      if (formattedDate >= start && formattedDate <= end) return sign;
    }
  }
  return null;
};

const getElementKey = (sign: string): string => {
  if (['Aries', 'Leo', 'Sagittarius'].includes(sign)) return 'fire';
  if (['Taurus', 'Virgo', 'Capricorn'].includes(sign)) return 'earth';
  if (['Gemini', 'Libra', 'Aquarius'].includes(sign)) return 'air';
  return 'water';
};

const CONVERGENCE_THRESHOLD = 0.08;
const MIN_QUESTIONS = 3;
const MAX_QUESTIONS = 8;
const BATCH_SIZE = 4;

function computeVibeVector(
  element: string,
  sliders: CalibrationSlider[],
  sliderValues: Record<string, number>,
  answers: BinaryAnswer[],
  questions: BinaryQuestion[],
  chart?: NatalChart | null
): VibeVector {
  const vector: VibeVector = { mars: 0.1, venus: 0.1, mercury: 0.1, moon: 0.1, saturn: 0.1 };

  // Layer 1: Astrological Chart Elements & Dignities
  if (chart) {
    // Sun (Core Self)
    const sunEl = chart.sun.element;
    if (sunEl === 'Fire') vector.mars += 0.15;
    else if (sunEl === 'Earth') vector.saturn += 0.15;
    else if (sunEl === 'Air') vector.mercury += 0.15;
    else vector.moon += 0.15;

    // Moon (Emotional Body)
    const moonEl = chart.moon.element;
    if (moonEl === 'Water') vector.moon += 0.1;
    else if (moonEl === 'Fire') vector.mars += 0.05;
    else if (moonEl === 'Air') vector.mercury += 0.05;
    else vector.saturn += 0.05;

    // Mercury (Mental Body)
    const mercEl = chart.mercury.element;
    if (mercEl === 'Air') vector.mercury += 0.1;
    else if (mercEl === 'Fire') vector.mars += 0.05;
    else if (mercEl === 'Water') vector.moon += 0.05;
    else vector.saturn += 0.05;

    // Venus (Aesthetic Body)
    const venEl = chart.venus.element;
    if (venEl === 'Water' || venEl === 'Air') vector.venus += 0.1;
    else if (venEl === 'Fire') vector.mars += 0.05;
    else vector.saturn += 0.05;

    // Mars (Action Body)
    const marsEl = chart.mars.element;
    if (marsEl === 'Fire') vector.mars += 0.1;
    else if (marsEl === 'Air') vector.mercury += 0.05;
    else if (marsEl === 'Earth') vector.saturn += 0.05;
    else vector.moon += 0.05;

    // Saturn (Structural Body)
    const satEl = chart.saturn.element;
    if (satEl === 'Earth') vector.saturn += 0.1;
    else if (satEl === 'Air') vector.mercury += 0.05;
    else if (satEl === 'Fire') vector.mars += 0.05;
    else vector.moon += 0.05;

    // Essential Dignities (Home Sign Bonus)
    if (['Aries', 'Scorpio'].includes(chart.mars.sign)) vector.mars += 0.05;
    if (['Taurus', 'Libra'].includes(chart.venus.sign)) vector.venus += 0.05;
    if (['Gemini', 'Virgo'].includes(chart.mercury.sign)) vector.mercury += 0.05;
    if (chart.moon.sign === 'Cancer') vector.moon += 0.05;
    if (['Capricorn', 'Aquarius'].includes(chart.saturn.sign)) vector.saturn += 0.05;
  } else {
    // Fallback: simplified element-only layer
    if (element === 'Fire') vector.mars += 0.3;
    else if (element === 'Earth') vector.saturn += 0.3;
    else if (element === 'Air') vector.mercury += 0.3;
    else vector.moon += 0.3;
  }

  // Layer 2: Sliders
  for (const slider of sliders) {
    const val = (sliderValues[slider.id] ?? 50) / 100;
    vector[slider.rightPlanet] += val * 0.1;
    vector[slider.leftPlanet] += (1 - val) * 0.1;
  }

  // Layer 3: Binary questions
  for (const answer of answers) {
    const q = questions[answer.questionIndex];
    if (!q) continue;
    const chosen = answer.chosen === 'A' ? q.optionA : q.optionB;
    vector[chosen.planet] += chosen.weight;
  }

  // Normalize
  const total = Object.values(vector).reduce((sum, v) => sum + v, 0);
  if (total > 0) {
    for (const key of Object.keys(vector) as PlanetKey[]) {
      vector[key] = Math.round(Math.max(0, Math.min(1, vector[key] / total)) * 100) / 100;
    }
  }
  return vector;
}

function vibeVectorStdDev(v: VibeVector): number {
  const values = Object.values(v);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, val) => sum + (val - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function getDominantPlanet(v: VibeVector): PlanetKey {
  return (Object.entries(v) as [PlanetKey, number][]).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

// ==========================================
// 3. MAIN COMPONENT
// ==========================================

export default function CalibrationPage() {
  const { t } = useTranslation();
  const ZODIAC_DATA = t('zodiac') as unknown as ZodiacData;
  const ARCHETYPE_DICTIONARY = t('archetypeDictionary') as unknown as ArchetypeDictionary;
  const FALLBACK_BINARY = t('binaryQuestions') as unknown as FallbackBinaryQuestions;

  const router = useRouter();
  const { agent } = useSession();
  const [step, setStep] = useState(0);
  const [aiAvailable, setAiAvailable] = useState(true);

  // Phase 1: Birth chart
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [birthLocation, setBirthLocation] = useState('');
  const [natalChart, setNatalChart] = useState<any>(null);
  const [isCalculatingChart, setIsCalculatingChart] = useState(false);
  const [sign, setSign] = useState('');
  const [signArchetype, setSignArchetype] = useState('');
  const [elementKey, setElementKey] = useState('air');
  const elementConfig = ZODIAC_DATA[elementKey] || ZODIAC_DATA.air;

  // Phase 2: Sliders
  const [sliders, setSliders] = useState<CalibrationSlider[]>([]);
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({});
  const [slidersLoading, setSlidersLoading] = useState(false);

  // Phase 2: Hold interaction
  const [holdProgress, setHoldProgress] = useState(0);
  const holdInterval = useRef<NodeJS.Timeout | null>(null);

  // Phase 3: Binary questions
  const [binaryQuestions, setBinaryQuestions] = useState<BinaryQuestion[]>([]);
  const [binaryAnswers, setBinaryAnswers] = useState<BinaryAnswer[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questionsLoading, setQuestionsLoading] = useState(false);

  // Result
  const [archetype, setArchetype] = useState({ title: '', desc: '' });

  // ==========================================
  // EFFECTS
  // ==========================================

  useEffect(() => {
    if (birthDate) {
      const zodiac = getZodiacSign(birthDate);
      if (zodiac) {
        setSign(zodiac.sign);
        setSignArchetype(zodiac.archetype);
        setElementKey(getElementKey(zodiac.sign));
      }
    }
  }, [birthDate]);

  // ==========================================
  // PHASE TRANSITIONS
  // ==========================================

  const transitionToPhase2 = useCallback(async () => {
    setIsCalculatingChart(true);
    setSlidersLoading(true);

    try {
      // 1. Geocode location
      const coords = await getCoordinates(birthLocation);

      // 2. Calculate true natal chart
      const chart = calculateNatalChart(birthDate, birthTime, coords.lat, coords.lon);
      setNatalChart(chart);

      // 3. Update the sign, element and archetype config based on the true Sun position
      const sunSign = chart.sun.sign;
      const sunElement = chart.sun.element;

      // Find sign archetype from zodiacReference
      const zodiacRefEntry = zodiacReference.find((z) => z.sign === sunSign) || zodiacReference[0];
      const sunArchetype = zodiacRefEntry.archetype;

      setSign(sunSign);
      setSignArchetype(sunArchetype);
      setElementKey(sunElement.toLowerCase()); // e.g. 'fire', 'earth', etc.

      setStep(1);

      // 4. Generate sliders
      if (aiAvailable) {
        const result = await generateCalibrationSliders({
          sign: sunSign,
          element: sunElement,
          archetype: sunArchetype,
        });
        const aiSliders: CalibrationSlider[] = result.sliders.map((s, i) => ({
          id: `s${i}`,
          ...s,
        }));
        setSliders(aiSliders);
        setSliderValues(Object.fromEntries(aiSliders.map((s) => [s.id, 50])));
        setSlidersLoading(false);
        setIsCalculatingChart(false);
        return;
      }
    } catch (err) {
      console.warn('Astrological calculations or AI slider generation failed:', err);
      setAiAvailable(false);
    }

    // Fallback using approx calculations
    const currentElementKey = elementKey || 'air';
    const fallbackConfig = ZODIAC_DATA[currentElementKey] || ZODIAC_DATA.air;
    const fallback = fallbackConfig.sliders;
    const fallbackSliders: CalibrationSlider[] = fallback.map((s) => ({
      id: s.id,
      label: s.label,
      left: s.left,
      right: s.right,
      leftPlanet: s.leftPlanet,
      rightPlanet: s.rightPlanet,
    }));
    setSliders(fallbackSliders);
    setSliderValues(Object.fromEntries(fallbackSliders.map((s) => [s.id, 50])));
    setSlidersLoading(false);
    setIsCalculatingChart(false);
  }, [aiAvailable, birthDate, birthTime, birthLocation, elementKey, ZODIAC_DATA, zodiacReference]);

  const transitionToPhase3 = useCallback(async () => {
    setQuestionsLoading(true);
    setStep(2);

    const currentVector = computeVibeVector(elementConfig.element, sliders, sliderValues, [], [], natalChart);

    try {
      if (aiAvailable) {
        const result = await generateBinaryQuestions({
          sign,
          element: elementConfig.element,
          archetype: signArchetype,
          currentVibeVector: currentVector,
          previousQuestions: [],
          batchSize: BATCH_SIZE,
        });
        setBinaryQuestions(result.questions);
        setCurrentQuestionIndex(0);
        setQuestionsLoading(false);
        return;
      }
    } catch (err) {
      console.warn('AI binary question generation failed, using fallbacks:', err);
      setAiAvailable(false);
    }

    // Fallback
    const fallback = FALLBACK_BINARY[elementKey] || FALLBACK_BINARY.air;
    setBinaryQuestions(fallback);
    setCurrentQuestionIndex(0);
    setQuestionsLoading(false);
  }, [aiAvailable, sign, elementConfig, signArchetype, sliders, sliderValues, elementKey, FALLBACK_BINARY]);

  const fetchMoreQuestions = useCallback(async () => {
    const currentVector = computeVibeVector(elementConfig.element, sliders, sliderValues, binaryAnswers, binaryQuestions, natalChart);
    const previousTexts = binaryQuestions.map((q) => q.question);

    setQuestionsLoading(true);
    try {
      if (aiAvailable) {
        const result = await generateBinaryQuestions({
          sign,
          element: elementConfig.element,
          archetype: signArchetype,
          currentVibeVector: currentVector,
          previousQuestions: previousTexts,
          batchSize: BATCH_SIZE,
        });
        setBinaryQuestions((prev) => [...prev, ...result.questions]);
        setQuestionsLoading(false);
        return;
      }
    } catch (err) {
      console.warn('AI follow-up questions failed:', err);
      setAiAvailable(false);
    }

    // If we can't get more, force convergence
    setQuestionsLoading(false);
    finalize();
  }, [aiAvailable, sign, elementConfig, signArchetype, sliders, sliderValues, binaryAnswers, binaryQuestions]);

  // ==========================================
  // CONVERGENCE & FINALIZATION
  // ==========================================

  const finalize = useCallback(() => {
    const vector = computeVibeVector(elementConfig.element, sliders, sliderValues, binaryAnswers, binaryQuestions, natalChart);
    const dominant = getDominantPlanet(vector);

    // Determine polarity from dominant planet type
    const introspective: PlanetKey[] = ['moon', 'saturn'];
    const expressive: PlanetKey[] = ['mars', 'mercury', 'venus'];
    let polarity = 'balanced';
    if (introspective.includes(dominant)) polarity = 'inward';
    if (expressive.includes(dominant) && vector[dominant] > 0.25) polarity = 'outward';

    const element = elementConfig.element as keyof typeof ARCHETYPE_DICTIONARY.adjectives;
    const adj = ARCHETYPE_DICTIONARY.adjectives[element]?.[polarity as 'inward' | 'balanced' | 'outward'] || 'Luminous';
    const noun = ARCHETYPE_DICTIONARY.nouns[dominant] || 'Seeker';
    const desc = ARCHETYPE_DICTIONARY.descriptions[dominant] || 'Your path unfolds uniquely.';

    setArchetype({ title: `The ${adj} ${noun}`, desc });

    // Store results
    sessionStorage.setItem('vibeVector', JSON.stringify(vector));
    sessionStorage.setItem('archetype', `The ${adj} ${noun}`);

    // Persist to PDS
    if (agent) {
      writeVibeVector(agent, vector).catch((err) =>
        console.warn('Could not persist vibe vector to PDS:', err)
      );

      const archetypeTitle = `The ${adj} ${noun}`;
      generateInitialVocabulary({
        archetype: archetypeTitle,
        element: elementConfig.element,
        vibeVector: vector,
      })
        .then((vocab) => {
          writeVocabulary(agent, vocab.terms).catch((err) =>
            console.warn('Could not write vocabulary to PDS:', err)
          );
        })
        .catch((err) =>
          console.warn('Could not generate initial vocabulary:', err)
        );
    }

    setStep(3);
  }, [elementConfig, sliders, sliderValues, binaryAnswers, binaryQuestions, ARCHETYPE_DICTIONARY, agent, natalChart]);

  const handleBinaryAnswer = useCallback(
    (chosen: 'A' | 'B') => {
      const newAnswer: BinaryAnswer = { questionIndex: currentQuestionIndex, chosen };
      const updatedAnswers = [...binaryAnswers, newAnswer];
      setBinaryAnswers(updatedAnswers);

      const totalAnswered = updatedAnswers.length;
      const vector = computeVibeVector(elementConfig.element, sliders, sliderValues, updatedAnswers, binaryQuestions, natalChart);
      const stddev = vibeVectorStdDev(vector);

      // Check convergence
      if (totalAnswered >= MIN_QUESTIONS && stddev >= CONVERGENCE_THRESHOLD) {
        setTimeout(() => finalize(), 600);
        return;
      }

      // Hit max questions
      if (totalAnswered >= MAX_QUESTIONS) {
        setTimeout(() => finalize(), 600);
        return;
      }

      // More questions in current batch
      const nextIndex = currentQuestionIndex + 1;
      if (nextIndex < binaryQuestions.length) {
        setTimeout(() => setCurrentQuestionIndex(nextIndex), 600);
        return;
      }

      // Need another batch
      setTimeout(() => {
        setCurrentQuestionIndex(nextIndex);
        fetchMoreQuestions();
      }, 600);
    },
    [currentQuestionIndex, binaryAnswers, binaryQuestions, elementConfig, sliders, sliderValues, finalize, fetchMoreQuestions, natalChart]
  );

  // ==========================================
  // HOLD INTERACTION (Phase 2)
  // ==========================================

  const startHold = () => {
    if (holdInterval.current) return;
    holdInterval.current = setInterval(() => {
      setHoldProgress((prev) => {
        if (prev >= 100) {
          clearInterval(holdInterval.current as NodeJS.Timeout);
          transitionToPhase3();
          return 0;
        }
        return prev + 1.5;
      });
    }, 20);
  };

  const endHold = () => {
    if (holdInterval.current) clearInterval(holdInterval.current);
    holdInterval.current = null;
    setHoldProgress(0);
  };

  const reset = () => {
    setStep(0);
    setBirthDate('');
    setBirthTime('');
    setSign('');
    setSignArchetype('');
    setElementKey('air');
    setSliders([]);
    setSliderValues({});
    setBinaryQuestions([]);
    setBinaryAnswers([]);
    setCurrentQuestionIndex(0);
    setAiAvailable(true);
    setArchetype({ title: '', desc: '' });
  };

  // ==========================================
  // 4. RENDER PHASES
  // ==========================================

  const renderLoading = (message: string) => (
    <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center gap-4 py-16">
      <Sparkles className="w-8 h-8 text-muted-foreground animate-pulse" />
      <p className="text-muted-foreground font-serif italic text-sm">{message}</p>
    </motion.div>
  );

  const renderPhase1 = () => (
    <motion.div key="p1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1 }} className="space-y-12">
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-serif text-foreground tracking-tight">{t('calibration.phase1.title') as string}</h2>
        <p className="text-muted-foreground font-serif italic text-sm">{t('calibration.phase1.subtitle') as string}</p>
      </div>

      <div className="space-y-8 px-4 max-w-xs mx-auto">
        <div className="group relative">
          <label className="text-[10px] font-bold tracking-[0.2em] text-muted-foreground absolute -top-4 left-0 uppercase">{t('calibration.phase1.dateOfArrival') as string}</label>
          <input
            type="date"
            value={birthDate}
            className="w-full bg-transparent border-b border-border py-2 text-foreground font-serif text-xl focus:outline-none focus:border-muted-foreground transition-colors text-center"
            onChange={(e) => setBirthDate(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-8">
          <div className="group relative">
            <label className="text-[10px] font-bold tracking-[0.2em] text-muted-foreground absolute -top-4 left-0 uppercase">{t('calibration.phase1.moment') as string}</label>
            <input
              type="time"
              value={birthTime}
              className="w-full bg-transparent border-b border-border py-2 text-foreground font-serif text-lg focus:outline-none focus:border-muted-foreground transition-colors text-center"
              onChange={(e) => setBirthTime(e.target.value)}
            />
          </div>
          <div className="group relative">
            <label className="text-[10px] font-bold tracking-[0.2em] text-muted-foreground absolute -top-4 left-0 uppercase">{t('calibration.phase1.origin') as string}</label>
            <div className="flex items-center justify-center">
              <input
                type="text"
                placeholder={t('calibration.phase1.cityOrZip') as string}
                value={birthLocation}
                onChange={(e) => setBirthLocation(e.target.value)}
                className="w-full bg-transparent border-b border-border py-2 text-foreground font-serif text-lg focus:outline-none focus:border-muted-foreground transition-colors placeholder:text-muted-foreground/50 text-center"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="pt-8 flex justify-center">
        <button
          disabled={!birthDate || !birthLocation || isCalculatingChart}
          onClick={transitionToPhase2}
          className="group flex flex-col items-center gap-3 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <span className="text-[10px] tracking-[0.3em] uppercase font-medium">
            {isCalculatingChart ? 'Calculating Charts...' : (t('calibration.phase1.beginAlignment') as string)}
          </span>
          <Feather size={20} className="group-hover:-translate-y-1 transition-transform duration-700 ease-out" />
        </button>
      </div>
    </motion.div>
  );

  const renderPhase2 = () => (
    <motion.div key="p2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1 }} className="space-y-12">
      <div className="text-center space-y-3">
        <h2 className="text-2xl font-serif text-foreground">{t('calibration.phase2.reflectingNature', { sign }) as string}</h2>
        <p className="text-muted-foreground text-xs leading-relaxed max-w-xs mx-auto">
          {t('calibration.phase2.elementEnergyPre') as string}
          <span className={`font-semibold ${elementConfig.accent}`}>{elementConfig.element}</span>
          {t('calibration.phase2.elementEnergyPost') as string}
          <br />
          {t('calibration.phase2.elementEnergyFinal') as string}
        </p>
      </div>

      {slidersLoading ? (
        renderLoading('Consulting the stars...')
      ) : (
        <>
          <div className="space-y-12 px-2">
            {sliders.map((s) => (
              <div key={s.id} className="space-y-5">
                <p className="text-center font-serif text-lg text-foreground/80">{s.label}</p>
                <div className="flex items-center gap-4 text-[9px] tracking-[0.15em] text-muted-foreground uppercase font-bold">
                  <span className="flex-1 text-right transition-colors duration-300" style={{ color: (sliderValues[s.id] ?? 50) < 40 ? 'hsl(260 20% 98%)' : '' }}>
                    {s.left}
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={sliderValues[s.id] ?? 50}
                    onChange={(e) => setSliderValues((prev) => ({ ...prev, [s.id]: parseInt(e.target.value) }))}
                    className="w-32 h-0.5 bg-border rounded-lg appearance-none cursor-pointer accent-accent"
                  />
                  <span className="flex-1 text-left transition-colors duration-300" style={{ color: (sliderValues[s.id] ?? 50) > 60 ? 'hsl(260 20% 98%)' : '' }}>
                    {s.right}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-6 flex flex-col items-center gap-6">
            <div
              className="relative cursor-pointer touch-none select-none"
              onMouseDown={startHold}
              onMouseUp={endHold}
              onMouseLeave={endHold}
              onTouchStart={startHold}
              onTouchEnd={endHold}
            >
              <svg className="w-20 h-20 transform -rotate-90">
                <circle cx="40" cy="40" r="38" stroke="hsl(224 10% 25%)" strokeWidth="1" fill="none" />
                <circle cx="40" cy="40" r="38" stroke="hsl(40 60% 80%)" strokeWidth="2" fill="none" strokeDasharray="238" strokeDashoffset={238 - (238 * holdProgress) / 100} className="transition-all duration-75" />
              </svg>
              <Fingerprint size={28} strokeWidth={1} className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${holdProgress > 0 ? 'text-foreground scale-110' : 'text-muted-foreground/50'} transition-all duration-500`} />
            </div>
            <p className="text-[10px] tracking-[0.25em] text-muted-foreground uppercase animate-pulse">{t('calibration.phase2.holdToSeal') as string}</p>
          </div>
        </>
      )}
    </motion.div>
  );

  const renderPhase3 = () => {
    const currentQ = binaryQuestions[currentQuestionIndex];
    const answeredCount = binaryAnswers.length;

    return (
      <motion.div key="p3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1 }} className="space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-serif text-foreground">{t('calibration.phase3.title') as string}</h2>
          <p className="text-muted-foreground text-xs tracking-widest uppercase">{t('calibration.phase3.subtitle') as string}</p>
        </div>

        {questionsLoading || !currentQ ? (
          renderLoading(t('calibration.phase3.loading') as string)
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`q-${currentQuestionIndex}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="space-y-8"
            >
              <p className="text-foreground font-serif text-xl text-center leading-relaxed px-4">{currentQ.question}</p>

              <div className="grid grid-cols-1 gap-4 px-2">
                <button
                  onClick={() => handleBinaryAnswer('A')}
                  className="group w-full py-5 px-6 text-left font-serif text-base text-foreground/70 border border-border rounded-2xl transition-all hover:border-accent/50 hover:text-foreground hover:bg-white/5 hover:shadow-sm hover:translate-x-1 active:scale-[0.98]"
                >
                  {currentQ.optionA.text}
                </button>
                <button
                  onClick={() => handleBinaryAnswer('B')}
                  className="group w-full py-5 px-6 text-left font-serif text-base text-foreground/70 border border-border rounded-2xl transition-all hover:border-accent/50 hover:text-foreground hover:bg-white/5 hover:shadow-sm hover:translate-x-1 active:scale-[0.98]"
                >
                  {currentQ.optionB.text}
                </button>
              </div>

              {/* Subtle progress dots */}
              <div className="flex justify-center gap-1.5 pt-4">
                {Array.from({ length: Math.min(answeredCount + 1, MAX_QUESTIONS) }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-1.5 h-1.5 rounded-full transition-all duration-500 ${i < answeredCount ? 'bg-accent' : 'bg-border'}`}
                  />
                ))}
              </div>
              {answeredCount >= MIN_QUESTIONS && (
                <p className="text-center text-[10px] tracking-[0.2em] text-muted-foreground uppercase animate-pulse">
                  {t('calibration.phase3.convergingMessage') as string}
                </p>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </motion.div>
    );
  };

  const PLANET_COLORS: Record<PlanetKey, string> = {
    mars: 'bg-mars',
    venus: 'bg-venus',
    mercury: 'bg-mercury',
    moon: 'bg-moon',
    saturn: 'bg-saturn',
  };

  const PLANET_LABELS: Record<PlanetKey, string> = {
    mars: 'Mars',
    venus: 'Venus',
    mercury: 'Mercury',
    moon: 'Moon',
    saturn: 'Saturn',
  };

  const renderResult = () => {
    const vector = computeVibeVector(elementConfig.element, sliders, sliderValues, binaryAnswers, binaryQuestions, natalChart);
    const planets = (Object.entries(vector) as [PlanetKey, number][]).sort((a, b) => b[1] - a[1]);
    const dominant = planets[0];

    return (
      <motion.div key="p4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }} className="space-y-10 w-full">
        <div className="text-center space-y-5">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="inline-block px-5 py-1.5 border border-accent/30 rounded-full text-[9px] tracking-[0.25em] uppercase text-accent/80 bg-accent/5 backdrop-blur-sm"
          >
            {t('calibration.result.analysisComplete') as string}
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="text-4xl md:text-5xl font-serif text-foreground leading-tight text-glow-gold"
          >
            {archetype.title}
          </motion.h2>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9, duration: 0.6 }}
            className="flex justify-center items-center gap-3 text-muted-foreground text-[10px] tracking-[0.2em] uppercase"
          >
            <span>{sign}</span>
            <span className="text-accent/40">&bull;</span>
            <span>{elementConfig.element}</span>
          </motion.div>
        </div>

        {/* Vibe vector visualization */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1, duration: 0.8 }}
          className="space-y-3 px-4 max-w-xs mx-auto"
        >
          {planets.map(([planet, val], i) => (
            <div key={planet} className="flex items-center gap-3">
              <span className={`text-[9px] tracking-[0.15em] uppercase font-bold w-20 text-right ${planet === dominant[0] ? 'text-foreground' : 'text-muted-foreground'}`}>
                {PLANET_LABELS[planet]}
              </span>
              <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${PLANET_COLORS[planet]}`}
                  initial={{ width: '0%' }}
                  animate={{ width: `${val * 100}%` }}
                  transition={{ duration: 1, delay: 1.3 + i * 0.15, ease: 'easeOut' }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground font-mono w-8 text-right">
                {(val * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.2, duration: 0.8 }}
          className="text-center max-w-sm mx-auto space-y-8"
        >
          <p className="font-serif text-lg leading-relaxed text-foreground/80 italic">{archetype.desc}</p>
          <button onClick={() => router.push('/aurascope')} className="border border-accent text-accent rounded-full px-8 py-3 text-sm font-bold tracking-[0.2em] uppercase hover:bg-accent hover:text-accent-foreground transition-all duration-300">
            {t('calibration.result.enterTheEther') as string}
          </button>
          <div className="h-px w-12 bg-border mx-auto" />
          <button onClick={reset} className="flex items-center justify-center gap-2 mx-auto text-muted-foreground hover:text-foreground transition-colors">
            <RefreshCw size={14} />
            <span className="text-xs">{t('calibration.result.startOver') as string}</span>
          </button>
        </motion.div>
      </motion.div>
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

  return (
    <main className={`min-h-screen w-full bg-gradient-to-br ${elementConfig.theme} flex items-center justify-center p-6 font-sans transition-colors duration-1000`}>
      <div className="w-full max-w-lg bg-white/30 backdrop-blur-2xl border border-white/40 rounded-3xl p-4 md:p-8 shadow-2xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1">
          <motion.div
            className={`h-full ${elementConfig.bgAccent}`}
            initial={{ width: '0%' }}
            animate={{ width: `${(step / 3) * 100}%` }}
            transition={{ duration: 0.7, ease: 'easeInOut' }}
          />
        </div>

        <AnimatePresence mode="wait">{renderContent()}</AnimatePresence>
      </div>
    </main>
  );
}
