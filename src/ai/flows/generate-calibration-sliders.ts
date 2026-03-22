'use server';

/**
 * @fileOverview Generates personalized slider questions for Phase 2 calibration
 * based on the user's zodiac sign, element, and archetype.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { calibrationRateLimiter } from '@/lib/rate-limit';
import { headers } from 'next/headers';
import { getClientIp } from '@/lib/ip-utils';

const PLANET_KEYS = ['mars', 'venus', 'mercury', 'moon', 'saturn'] as const;

const GenerateCalibrationSlidersInputSchema = z.object({
  sign: z.string().max(20).describe('The zodiac sign (e.g., "Aries").'),
  element: z.string().max(10).describe('The element (Fire, Earth, Air, Water).'),
  archetype: z.string().max(50).describe('The sign archetype (e.g., "The Initiator").'),
});
export type GenerateCalibrationSlidersInput = z.infer<typeof GenerateCalibrationSlidersInputSchema>;

const SliderSchema = z.object({
  label: z.string().describe('A poetic question or statement for the slider (max 60 chars).'),
  left: z.string().describe('The left end label — a short phrase (2-4 words).'),
  right: z.string().describe('The right end label — a short phrase (2-4 words).'),
  leftPlanet: z.enum(PLANET_KEYS).describe('The planet associated with the left end.'),
  rightPlanet: z.enum(PLANET_KEYS).describe('The planet associated with the right end.'),
});

const GenerateCalibrationSlidersOutputSchema = z.object({
  sliders: z.array(SliderSchema).length(3).describe('Exactly 3 slider questions.'),
});
export type GenerateCalibrationSlidersOutput = z.infer<typeof GenerateCalibrationSlidersOutputSchema>;

export async function generateCalibrationSliders(
  input: GenerateCalibrationSlidersInput
): Promise<GenerateCalibrationSlidersOutput> {
  const headersList = await headers();
  const ip = getClientIp(headersList);
  const rateLimitKey = `calibration_sliders_${ip}`;

  if (calibrationRateLimiter.isRateLimited(rateLimitKey)) {
    console.warn(`Rate limit exceeded for generateCalibrationSliders (IP: ${ip})`);
    throw new Error('Rate limit exceeded');
  }
  return generateCalibrationSlidersFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateCalibrationSlidersPrompt',
  input: { schema: GenerateCalibrationSlidersInputSchema },
  output: { schema: GenerateCalibrationSlidersOutputSchema },
  prompt: `You are a mystical astrologer crafting a personality calibration ritual.

The user is a {{sign}} ({{element}} element), known as {{archetype}}.

Generate exactly 3 slider questions that probe how this person wields their elemental energy. Each slider is a spectrum between two contrasting modes of being.

Rules:
- Use abstract, poetic language. No clinical or corporate tone.
- Each slider's label should be a evocative question or statement (under 60 characters).
- Left and right labels should be 2-4 words each — opposites on a spectrum.
- Each end must map to a different planet from: mars, venus, mercury, moon, saturn.
  - mars = action, drive, courage, conflict
  - venus = beauty, connection, harmony, pleasure
  - mercury = intellect, communication, chaos, humor
  - moon = emotion, intuition, memory, nurturing
  - saturn = discipline, structure, responsibility, endurance
- The 3 sliders together should cover at least 4 different planets.
- Do NOT repeat the same planet pairing across sliders.

Respond with exactly 3 sliders.`,
});

const generateCalibrationSlidersFlow = ai.defineFlow(
  {
    name: 'generateCalibrationSlidersFlow',
    inputSchema: GenerateCalibrationSlidersInputSchema,
    outputSchema: GenerateCalibrationSlidersOutputSchema,
  },
  async (input): Promise<GenerateCalibrationSlidersOutput> => {
    try {
      const { output } = await prompt(input);
      return output!;
    } catch (error) {
      console.error('Error in generateCalibrationSlidersFlow:', error);
      // Fallback: return generic sliders that work for any element
      return {
        sliders: [
          {
            label: 'Where does your spirit recharge?',
            left: 'In Stillness',
            right: 'In Motion',
            leftPlanet: 'moon',
            rightPlanet: 'mars',
          },
          {
            label: 'How do you seek understanding?',
            left: 'Through Feeling',
            right: 'Through Knowing',
            leftPlanet: 'venus',
            rightPlanet: 'mercury',
          },
          {
            label: 'What anchors you?',
            left: 'The Familiar',
            right: 'The Horizon',
            leftPlanet: 'saturn',
            rightPlanet: 'mercury',
          },
        ],
      };
    }
  }
);
