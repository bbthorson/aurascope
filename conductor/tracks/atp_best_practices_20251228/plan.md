# Track Plan: AT Protocol & Bluesky Best Practices Refactor

## Phase 1: OAuth Infrastructure & Setup [checkpoint: 0526ee0]
- [x] Task: Install `@atproto/oauth-client` and related dependencies. [e694192]
- [x] Task: Create `src/lib/atp-oauth.ts` with basic OAuth configuration (Client ID, Redirect URIs). [b14ea47]
- [x] Task: Write Tests for `atp-oauth.ts` configuration logic. [a32e79d]
- [x] Task: Implement OAuth Client initialization in `atp-oauth.ts`. [f5d0cba]
- [x] Task: Conductor - User Manual Verification 'Phase 1: OAuth Infrastructure & Setup' (Protocol in workflow.md) [0526ee0]

## Phase 2: OAuth Login Flow [checkpoint: 5b47ac2]
- [x] Task: Write Tests for handle resolution and redirect URL generation. [20759b5]
- [x] Task: Update `src/lib/session-context.tsx` to handle OAuth initiation (resolving handle, creating login URL). [4eabe87]
- [x] Task: Update `src/app/login/page.tsx` UI to use handle-based login and trigger OAuth. [9ec606b]
- [x] Task: Create `src/app/oauth/callback/page.tsx` to handle the redirect from Bluesky. [32f7f80]
- [x] Task: Implement session finalization in `session-context.tsx` after successful OAuth redirect. [32f7f80]
- [x] Task: Conductor - User Manual Verification 'Phase 2: OAuth Login Flow' (Protocol in workflow.md) [5b47ac2]

## Phase 3: Session Management & Persistence [checkpoint: a6690f0]
- [x] Task: Write Tests for OAuth session persistence and auto-refresh. [d301355]
- [x] Task: Implement token storage (using `@atproto/oauth-client` native storage). [4d27dce]
- [x] Task: Ensure session is restored on page load in `session-context.tsx`. [4d27dce]
- [x] Task: Implement automatic token refresh to keep user logged in. [198c168]
- [x] Task: Conductor - User Manual Verification 'Phase 3: Session Management & Persistence' (Protocol in workflow.md) [a6690f0]

## Phase 4: Incremental Ingestion & Cursor Management [checkpoint: ab3fdb5]
- [x] Task: Write Tests for cursor-based fetching in `FeedManager`. [826d531]
- [x] Task: Refactor `src/lib/feed-manager.ts` to support cursors and batching. [826d531]
- [x] Task: Update `DashboardClient.tsx` to support incremental Atmosphere updates. [f152f94]
- [x] Task: Conductor - User Manual Verification 'Phase 4: Incremental Ingestion & Cursor Management' (Protocol in workflow.md) [ab3fdb5]

## Phase 5: Final Polish & Audit
- [x] Task: Audit and remove legacy App Password logic. [c5b4990]
- [x] Task: Verify overall project performance and error resilience. [4919f39]
- [x] Task: Final quality gate check (80% coverage, linting, mobile). [9f18855]
- [ ] Task: Conductor - User Manual Verification 'Phase 5: Cleanup & Best Practices Audit' (Protocol in workflow.md)
