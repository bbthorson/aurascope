import { z } from 'zod';

// Sentinel: Enhanced input validation to prevent invalid/malicious handles
export const loginSchema = z.object({
  identifier: z.string()
    .min(1, { message: 'Bluesky handle is required' })
    // Allow optional leading @, then alphanumeric/dashes/dots.
    // This prevents special characters often used in injection attacks.
    .regex(/^@?[a-zA-Z0-9.-]+$/, {
      message: 'Handle can only contain letters, numbers, periods, and hyphens'
    })
    .refine(val => {
       const clean = val.replace(/^@/, '');
       return clean.includes('.') &&
              clean.length >= 3 &&
              !clean.includes('..') &&
              !clean.startsWith('.') &&
              !clean.endsWith('.');
    }, {
      message: 'Please enter a valid handle (e.g. alice.bsky.social)'
    })
});

export type LoginFormValues = z.infer<typeof loginSchema>;
