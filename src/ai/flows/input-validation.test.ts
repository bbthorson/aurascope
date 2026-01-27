
import { describe, it, expect } from 'vitest';
import { MatchUserProfilesWithPostsInputSchema } from './match-user-profiles-with-posts';
import { GenerateHoroscopeInputSchema } from './generate-horoscope';

describe('Input Validation Security', () => {
    describe('MatchUserProfilesWithPostsInputSchema', () => {
        const validVibe = { mars: 0.2, venus: 0.2, mercury: 0.2, moon: 0.2, saturn: 0.2 };
        const validPost = {
            uri: 'at://test',
            text: 'test',
            planet_label: 'Mars',
            vibe_score: 0.5,
            created_at: '2025-01-01',
            author: { handle: 'test' }
        };

        it('accepts valid input', () => {
            const result = MatchUserProfilesWithPostsInputSchema.safeParse({
                userVibeVector: validVibe,
                posts: [validPost]
            });
            expect(result.success).toBe(true);
        });

        it('rejects vibe > 1', () => {
             const result = MatchUserProfilesWithPostsInputSchema.safeParse({
                userVibeVector: { ...validVibe, mars: 1.1 },
                posts: [validPost]
            });
            expect(result.success).toBe(false);
            if (!result.success) {
                 expect(result.error.issues[0].code).toBe('too_big');
            }
        });

        it('rejects vibe < 0', () => {
             const result = MatchUserProfilesWithPostsInputSchema.safeParse({
                userVibeVector: { ...validVibe, mars: -0.1 },
                posts: [validPost]
            });
            expect(result.success).toBe(false);
             if (!result.success) {
                 expect(result.error.issues[0].code).toBe('too_small');
            }
        });

        it('rejects post vibe_score > 1', () => {
             const result = MatchUserProfilesWithPostsInputSchema.safeParse({
                userVibeVector: validVibe,
                posts: [{ ...validPost, vibe_score: 1.1 }]
            });
            expect(result.success).toBe(false);
        });
    });

    describe('GenerateHoroscopeInputSchema', () => {
         const validVibe = { mars: 0.2, venus: 0.2, mercury: 0.2, moon: 0.2, saturn: 0.2 };

         it('accepts valid input', () => {
            const result = GenerateHoroscopeInputSchema.safeParse({
                posts: ['test post'],
                vibe: validVibe
            });
            expect(result.success).toBe(true);
        });

        it('rejects vibe > 1', () => {
            const result = GenerateHoroscopeInputSchema.safeParse({
                posts: ['test post'],
                vibe: { ...validVibe, saturn: 50 }
            });
            expect(result.success).toBe(false);
        });
    });
});
