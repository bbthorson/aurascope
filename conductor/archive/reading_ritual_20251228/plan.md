# Track Plan: The Reading Ritual

## Phase 1: AI & Logic Refinement [checkpoint: 1946e01]
- [x] Task: Update `Post` type in `src/types/index.ts` to include `resonance_explanation`. [32e1c9b]
- [x] Task: Update `classify-bluesky-posts` Genkit flow to generate `resonance_explanation`. [62b4dd4]
- [x] Task: Update `match-user-profiles-with-posts` Genkit flow to use weighted scoring algorithm. [d24948c]
- [x] Task: Update `FeedManager.curateFeed` to use `matchUserProfilesWithPosts` Genkit flow for final selection. [c7e7eeb]
- [x] Task: Conductor - User Manual Verification 'Phase 1: AI & Logic Refinement' (Protocol in workflow.md) [1946e01]

## Phase 2: Enhanced Ritual UI [checkpoint: 022b0e5]
- [x] Task: Update `TarotCard` component to display `resonance_explanation` and planetary labels. [fa6d8a7]
- [x] Task: Implement "Reveal" animation sequence in `DashboardClient` for the Reading cards. [42d1cd1]
- [x] Task: Add "Inspiration" modal or tooltip to show detailed AI reasoning for each post. [44fbe48]
- [x] Task: Refine "Ritual Complete" state with a reflection prompt and clear end-state. [b5786a0]
- [x] Task: Conductor - User Manual Verification 'Phase 2: Enhanced Ritual UI' (Protocol in workflow.md) [022b0e5]

## Phase 3: Polish & Anti-Doomscrolling [checkpoint: d99850f]
- [x] Task: Implement "Friction as a Feature" delays during the curation process. [9c7e5da]
- [x] Task: Ensure "The Atmosphere" feed doesn't distract from "The Reading" during the ritual. [89443ba]
- [x] Task: Verify mobile responsiveness for the entire reading ritual. [d400fc7]
- [x] Task: Final quality gate check (80% coverage, linting, style guides). [b06155a]
- [x] Task: Conductor - User Manual Verification 'Phase 3: Polish & Anti-Doomscrolling' (Protocol in workflow.md) [d99850f]
