# Track Spec: The Reading Ritual

## Overview
Implement a mindful, ritualized "Reading" experience in Aurascopes. This involves using AI to curate exactly three posts from the user's BlueSky feed that resonate with their "vibe vector" and presenting them in a way that breaks the cycle of mindless scrolling.

## User Stories
- As a user, I want to receive a curated "Reading" of 3 posts that feel personally relevant to my current energetic state.
- As a user, I want to understand *why* a post was selected for me (e.g., "The Moon's emotional resonance aligned with your introspection").
- As a user, I want the experience to feel like a ritual (intentional, beautifully animated, and finite).

## Requirements

### AI & Backend
- **Enhanced Classification:** Update `classifyBlueskyPost` flow to return a `resonance_explanation` string.
- **Improved Matching:** Update `matchUserProfilesWithPosts` flow to use a weighted scoring algorithm:
    - Score = `post.vibe_score` * `userVibeVector[post.planet_label]`.
    - This ensures that if a user has 0 for a specific planet, those posts are never shown in The Reading.
- **Integration:** `FeedManager` should use the `matchUserProfilesWithPosts` flow to select the top 3 posts for The Reading.

### Frontend & UI
- **The Reading Component:**
    - Display exactly three posts.
    - Each post should be revealed one by one (Friction as a Feature).
    - Display the `resonance_explanation` for each post.
- **Animations:**
    - Use Framer Motion for "ethereal" transitions (shuffling, revealing, glowing).
    - Ensure the ritual has a clear beginning, middle, and end.
- **Anti-Doomscrolling:**
    - Once the 3 cards are revealed, provide a moment of reflection.
    - Do not automatically load more content after the ritual is complete.

## Technical Constraints
- Must maintain >80% test coverage for new logic.
- Must adhere to the "Digital Sanctuary" visual identity (dark themes, aura effects).
- Must handle BlueSky API rate limits and Genkit quota limits gracefully.

## Success Criteria
- User can complete a full ritual without errors.
- The 3 posts shown are correctly aligned with the user's vibe vector.
- The UI reflects the "Mystical & Evocative" voice and "Dynamic & Ethereal" aesthetic.
