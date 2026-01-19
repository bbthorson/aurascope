import { z } from 'zod';

// Domain name regex:
// 1. One or more labels separated by dots.
// 2. Each label:
//    - Start with alphanumeric.
//    - End with alphanumeric.
//    - Can contain hyphens in between.
//    - Max 63 chars (standard DNS).
// 3. TLD must be at least 2 chars.
const DOMAIN_REGEX = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, { message: 'Bluesky handle is required' })
    .toLowerCase()
    .refine((val) => !val.includes('@'), {
      message: 'Please enter the handle without the @ symbol',
    })
    .refine((val) => DOMAIN_REGEX.test(val), {
      message: 'Invalid handle format. Expected format: handle.bsky.social',
    }),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
