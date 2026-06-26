import { config } from 'dotenv';
config();

import '@/ai/flows/match-user-profiles-with-posts.ts';
import '@/ai/flows/classify-bluesky-posts.ts';
import '@/ai/flows/generate-initial-vocabulary.ts';
import '@/ai/flows/generate-calibration-sliders.ts';
import '@/ai/flows/generate-binary-questions.ts';
import '@/ai/flows/generate-horoscope.ts';