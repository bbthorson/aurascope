export type VibeVector = {
  mars: number;
  venus: number;
  mercury: number;
  moon: number;
  saturn: number;
};

export type CalibrationForm = {
  birthDate?: Date;
  birthTime?: string;
  birthLocation?: string;
  instinct?: 'Withdraw' | 'Fight' | 'Meme';
  socialBattery?: number[];
  toxicTrait?: 'Obsessive' | 'Distant' | 'Loud' | 'Delusional';
  desire?: 'Love' | 'Money' | 'Chaos' | 'Truth';
  blocker?: 'Fear' | 'Exes' | 'Burnout' | 'Bad Timing';
  request?: 'A Sign' | 'A Check' | 'A Miracle' | 'A Nap';
};

export type Post = {
  uri: string;
  text: string;
  planet_label: 'Mars' | 'Venus' | 'Mercury' | 'Moon' | 'Saturn';
  vibe_score: number;
  resonance_explanation: string;
  created_at: string;
  author: {
    handle: string;
    displayName?: string;
    avatar?: string;
  };
};

export type PlanetKey = keyof VibeVector;

export type CalibrationSlider = {
  id: string;
  label: string;
  left: string;
  right: string;
  leftPlanet: PlanetKey;
  rightPlanet: PlanetKey;
};

export type BinaryOption = {
  text: string;
  planet: PlanetKey;
  weight: number;
};

export type BinaryQuestion = {
  question: string;
  optionA: BinaryOption;
  optionB: BinaryOption;
};

export type BinaryAnswer = {
  questionIndex: number;
  chosen: 'A' | 'B';
};

export type VocabularyTerm = {
  term: string;
  weight: number;
  planet?: 'Mars' | 'Venus' | 'Mercury' | 'Moon' | 'Saturn';
};

export type Vocabulary = {
  terms: VocabularyTerm[];
  updatedAt: string;
};

export type { SessionInfo as Session } from '@/lib/session-context';
