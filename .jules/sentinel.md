## 2025-05-24 - Secure IP Extraction for Rate Limiting

**Vulnerability:** Rate limiting based on `X-Forwarded-For` by blindly taking the first IP (`split(',')[0]`) allows attackers to spoof their IP address. If the infrastructure (Load Balancer) appends the real IP to the end of the header, the client-supplied "first" IP is untrusted.
**Learning:** In standard proxy chains (e.g., GCP, AWS, Vercel), the Load Balancer appends the connecting IP to the end of the `X-Forwarded-For` list. Therefore, the *last* IP is the most trustworthy one we know (the one that connected to our edge).
**Prevention:** Always use a robust utility to extract client IP. Prefer the *last* IP in the `X-Forwarded-For` list unless you have a specific reason to trust the upstream chain. Avoid `next/dist` imports for headers as they are internal; use standard `Headers` interface or structural typing.

## 2025-05-25 - Insecure Session Termination

**Vulnerability:** The `logout` function merely cleared the local React state (`setSession(undefined)`), failing to invalidate the session on the backend or remove the persisted session data from the OAuth client's storage (IndexedDB) or legacy `sessionStorage`. This allowed "zombie sessions" where a simple page refresh would automatically log the user back in.
**Learning:** Client-side "logout" must explicitly invoke the authentication provider's revocation method (e.g., `client.revoke()`) and aggressively clear all potential local storage locations (`sessionStorage`, `localStorage`) to prevent session resurrection. Simply nulling the UI state is insufficient when underlying libraries persist tokens.
**Prevention:** Always implement `signOut` or `revoke` calls that communicate with the Identity Provider. Audit all storage mechanisms (Cookies, localStorage, sessionStorage, IndexedDB) used by auth libraries and manually clear them if the library does not guarantee complete cleanup.

## 2025-05-26 - Strict Build Validation Re-enabled

**Vulnerability:** `next.config.ts` was configured with `ignoreBuildErrors: true` and `ignoreDuringBuilds: true`, effectively bypassing TypeScript and ESLint checks during the build process. This could allow code with type errors (potentially masking bugs) or linting violations (security best practices) to be deployed to production.
**Learning:** The actual codebase configuration can silently drift from the expected security standards (as noted in Memory) if not enforced by CI/CD. Relaxing build checks is often a temporary fix that becomes a permanent security gap.
**Prevention:** Enforce strict build checks by default. Regularly audit build configurations (`next.config.ts`, `tsconfig.json`, `eslint.config.mjs`) to ensure safety flags are not disabled.
