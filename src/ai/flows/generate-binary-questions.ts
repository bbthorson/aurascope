'use server';

/**
 * @fileOverview Generates adaptive binary (two-option) questions for Phase 3 calibration.
 * Questions are personalized based on the user's birth chart and current vibe vector,
 * targeting underrepresented planets to build a complete personality profile.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { calibrationRateLimiter } from '@/lib/rate-limit';
import { headers } from 'next/headers';
import { getClientIp } from '@/lib/ip-utils';

const PLANET_KEYS = ['mars', 'venus', 'mercury', 'moon', 'saturn'] as const;

const VibeVectorSchema = z.object({
  mars: z.number().min(0).max(1),
  venus: z.number().min(0).max(1),
  moon: z.number().min(0).max(1),
  mercury: z.number().min(0).max(1),
  saturn: z.number().min(0).max(1),
});

const GenerateBinaryQuestionsInputSchema = z.object({
  sign: z.string().max(20).describe('The zodiac sign.'),
  element: z.string().max(10).describe('The element (Fire, Earth, Air, Water).'),
  archetype: z.string().max(50).describe('The sign archetype.'),
  currentVibeVector: VibeVectorSchema.describe('The running vibe vector from previous phases.'),
  previousQuestions: z.array(z.string().max(200)).max(8).describe('Previously asked questions to avoid repetition.'),
  batchSize: z.number().min(1).max(4).describe('Number of questions to generate.'),
});
export type GenerateBinaryQuestionsInput = z.infer<typeof GenerateBinaryQuestionsInputSchema>;

const BinaryQuestionSchema = z.object({
  question: z.string().describe('A poetic question or scenario (1-2 sentences).'),
  optionA: z.object({
    text: z.string().describe('First option — a short poetic phrase (3-10 words).'),
    planet: z.enum(PLANET_KEYS).describe('The planet this choice resonates with.'),
    weight: z.number().min(0.10).max(0.20).describe('How strongly this choice affects the vibe vector.'),
  }),
  optionB: z.object({
    text: z.string().describe('Second option — a short poetic phrase (3-10 words).'),
    planet: z.enum(PLANET_KEYS).describe('The planet this choice resonates with.'),
    weight: z.number().min(0.10).max(0.20).describe('How strongly this choice affects the vibe vector.'),
  }),
});

const GenerateBinaryQuestionsOutputSchema = z.object({
  questions: z.array(BinaryQuestionSchema).min(1).max(4).describe('The generated binary questions.'),
});
export type GenerateBinaryQuestionsOutput = z.infer<typeof GenerateBinaryQuestionsOutputSchema>;

export async function generateBinaryQuestions(
  input: GenerateBinaryQuestionsInput
): Promise<GenerateBinaryQuestionsOutput> {
  const headersList = await headers();
  const ip = getClientIp(headersList);
  const rateLimitKey = `calibration_binary_${ip}`;

  if (calibrationRateLimiter.isRateLimited(rateLimitKey)) {
    console.warn(`Rate limit exceeded for generateBinaryQuestions (IP: ${ip})`);
    throw new Error('Rate limit exceeded');
  }
  return generateBinaryQuestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateBinaryQuestionsPrompt',
  input: { schema: GenerateBinaryQuestionsInputSchema },
  output: { schema: GenerateBinaryQuestionsOutputSchema },
  prompt: `You are a mystical astrologer conducting the final phase of a personality calibration ritual.

The user is a {{sign}} ({{element}} element), known as {{archetype}}.

Their current vibe vector (personality profile so far):
- Mars (action, drive, courage): {{currentVibeVector.mars}}
- Venus (beauty, connection, harmony): {{currentVibeVector.venus}}
- Mercury (intellect, chaos, humor): {{currentVibeVector.mercury}}
- Moon (emotion, intuition, memory): {{currentVibeVector.moon}}
- Saturn (discipline, structure, endurance): {{currentVibeVector.saturn}}

Generate exactly {{batchSize}} binary questions. Each question presents a poetic scenario or crossroads with exactly two choices.

Rules:
- Use abstract, evocative, mystical language. Think tarot readings, not personality quizzes.
- Each question should be 1-2 sentences — a scenario, a moment, a threshold.
- Each option should be a short phrase (3-10 words) representing a choice or instinct.
- The two options in each question MUST map to DIFFERENT planets.
- Prioritize questions that probe planets with LOWER scores in the current vibe vector — these are the dimensions we still need to understand.
- Weight each option between 0.10 and 0.20. Use higher weights (0.15-0.20) when probing underrepresented planets.
- Do NOT reuse themes from these previously asked questions: {{previousQuestions}}
- Vary the emotional register — mix introspective moments with outward-facing ones.

Examples of good questions:
- "A door appears where there was none. Do you..." → "Step through without looking back" (mars, 0.15) / "Press your ear to it first" (moon, 0.12)
- "The crowd parts for you. What draws their gaze?" → "The fire in your stride" (mars, 0.13) / "The stillness you carry" (saturn, 0.15)

Respond with exactly {{batchSize}} questions.`,
});

const generateBinaryQuestionsFlow = ai.defineFlow(
  {
    name: 'generateBinaryQuestionsFlow',
    inputSchema: GenerateBinaryQuestionsInputSchema,
    outputSchema: GenerateBinaryQuestionsOutputSchema,
  },
  async (input): Promise<GenerateBinaryQuestionsOutput> => {
    try {
      const { output } = await prompt(input);
      return output!;
    } catch (error) {
      console.error('Error in generateBinaryQuestionsFlow:', error);
      // Fallback: return generic binary questions
      const fallbackQuestions: GenerateBinaryQuestionsOutput['questions'] = [
        {
          question: 'A path splits beneath a canopy of stars. Which way calls to you?',
          optionA: { text: 'The trail lit by firelight', planet: 'mars', weight: 0.15 },
          optionB: { text: 'The path that hums with silence', planet: 'moon', weight: 0.15 },
        },
        {
          question: 'You find a letter written in a language you almost understand.',
          optionA: { text: 'Decode it, word by word', planet: 'mercury', weight: 0.15 },
          optionB: { text: 'Feel its meaning instead', planet: 'venus', weight: 0.15 },
        },
        {
          question: 'The tide recedes, revealing something buried.',
          optionA: { text: 'Dig it free with bare hands', planet: 'mars', weight: 0.12 },
          optionB: { text: 'Mark the spot and return prepared', planet: 'saturn', weight: 0.15 },
        },
        {
          question: 'A stranger offers you a gift with no explanation.',
          optionA: { text: 'Accept it with open hands', planet: 'venus', weight: 0.13 },
          optionB: { text: 'Ask what it costs', planet: 'saturn', weight: 0.13 },
        },
      ];
      return { questions: fallbackQuestions.slice(0, input.batchSize) };
    }
  }
);
