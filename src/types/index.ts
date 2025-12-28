import type { AtpSessionData } from '@atproto/api';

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

export type Session = AtpSessionData;
