# Track Spec: AT Protocol & Bluesky Best Practices Refactor

## Overview
Audit the current AT Protocol integration and align it with modern client development best practices. The primary goals are to transition from App Passwords to the official Bluesky OAuth flow and to refactor data fetching to be more efficient and "mindful" using incremental ingestion.

## Functional Requirements

### 1. Authentication: Transition to OAuth
- **Implementation:** Replace the current App Password login logic with the official Bluesky OAuth flow.
- **Library Usage:** Leverage the `@atproto/oauth-client` (specifically the browser-friendly variant) to manage the OAuth state machine.
- **Session Persistence:** Implement secure storage for OAuth tokens (JWTs) ensuring they survive page refreshes and handle automatic refreshes using the Refresh Token.
- **User Experience:** Update the login UI to handle handle-based login and the external OAuth redirection.

### 2. Data Fetching: Incremental Ingestion & Cursor Management
- **Cursor-Based Pagination:** Refactor the `FeedManager` to store and use `cursors` when fetching "The Atmosphere" or "The Reading" candidates.
- **Efficient Ingestion:** Fetch content in small, intentional batches. Avoid bulk-fetching 50+ posts if the ritual only requires 3.
- **Tooling alignment:** Ensure we are using the latest `AtpAgent` patterns for data fetching, properly handling the `@atproto/api` response structures.

## Non-Functional Requirements
- **Security:** Ensure no raw passwords or sensitive internal OAuth state is logged or exposed in the client-side bundle.
- **Resilience:** Implement graceful handling of network errors or expired sessions during the "Reading" ritual.
- **Compliance:** Adhere to Bluesky's rate limiting and branding guidelines for clients.

## Acceptance Criteria
- [ ] Users can successfully log in using the official Bluesky OAuth flow via their handle.
- [ ] Authentication sessions persist after a browser refresh.
- [ ] "The Atmosphere" feed correctly paginates and loads more content only when triggered.
- [ ] `FeedManager` logic is simplified by leveraging official AT Protocol state management tools where possible.

## Out of Scope
- Full implementation of a high-level caching library (e.g., TanStack Query) - we will stick to basic state management and AT Protocol native tools for now.
- Implementation of the firehose (real-time stream).
