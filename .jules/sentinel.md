## 2025-02-18 - Logic-based Credential Guard

**Vulnerability:** Use of `process.env.NEXT_PUBLIC_*` variables for credentials in client-side code, which are exposed to the browser.
**Learning:** Even if marked as 'development only', relying on manual developer discipline to not set these variables in production is risky. Variables baked in at build time can leak secrets.
**Prevention:** Explicitly wrap sensitive variable access in `process.env.NODE_ENV === 'development'` checks. This allows the bundler (e.g. SWC/Webpack) to eliminate the sensitive code path entirely in production builds, providing a robust safety net.

## 2025-05-20 - Unauthenticated AI Server Actions (DoS Risk)

**Vulnerability:** Server Actions (`use server`) were exposed as public endpoints with no authentication and virtually unlimited input size, allowing for DoS and Resource Exhaustion (AI cost) attacks.
**Learning:** Next.js Server Actions are public API endpoints by default. Without explicit authentication checks or input validation, they are vulnerable to abuse. Client-side authentication (e.g., via `sessionStorage` and `@atproto/api`) does not automatically protect server-side code.
**Prevention:**
1.  **Input Validation:** Always strictly limit input length (e.g., `.max(1000)`) for text fields, especially those processed by expensive AI models.
2.  **Fail Securely:** Ensure error handling does not leak stack traces to the client. Use `try/catch` and return safe fallbacks.
3.  **Authentication:** Ideally, pass session tokens to server actions for verification, or implement rate limiting. (Implemented Input Validation as the immediate fix).

## 2025-05-21 - Graceful Degradation via Rate Limiting

**Vulnerability:** Rate limiting AI endpoints can break functionality if the UI depends on strict success. However, NOT rate limiting them opens the door to wallet-draining attacks (LLM costs).
**Learning:** By implementing "Graceful Degradation" (e.g., falling back to heuristic scoring when the AI classifier fails or is rate-limited), we can apply STRICT rate limits (e.g., 50 req/min global) without harming the user experience. The app becomes "less smart" but stays online.
**Prevention:** Always pair Rate Limiting on expensive endpoints with a client-side or logic-based fallback mechanism. This allows you to set aggressive defensive limits.

## 2025-05-21 - IP-Based Rate Limiting (DoS Protection)

**Vulnerability:** Global rate limits (e.g., 50 req/min for the whole server) allowed a single malicious user to exhaust resources, causing a Denial of Service for all other users.
**Learning:** Global state in server actions is shared across all requests. `headers()` allows accessing request context for more granular control, such as IP-based throttling, which ensures fairness.
**Prevention:** Use `headers().get('x-forwarded-for')` to key rate limiters by IP address. Implement probabilistic cleanup (e.g., `Math.random() < 0.05`) in in-memory limiters to prevent memory leaks from accumulating too many IP keys.

## 2025-05-22 - In-Memory Rate Limiter DoS

**Vulnerability:** Unbounded growth of in-memory rate limiter Map allowed attackers to exhaust server memory by spoofing millions of IP addresses.
**Learning:** In-memory storage without a hard cap is a DoS vector. Probabilistic cleanup (`Math.random()`) is insufficient if the attack velocity exceeds the cleanup rate or if the cleanup itself becomes too expensive (O(N)).
**Prevention:** Always enforce a hard `size` limit on in-memory caches/maps. If the limit is reached, fail safely (e.g., clear the cache or reject requests).

## 2025-05-23 - Deterministic Resource Cleanup

**Vulnerability:** Probabilistic resource cleanup (e.g., `Math.random() < 0.05` to clear a cache) is non-deterministic. Under high load or specific attack patterns, cleanup might not run often enough (leading to memory exhaustion) or run too often (wasting CPU).
**Learning:** For security-critical components like Rate Limiters, relying on randomness is suboptimal. Determinism ensures predictable performance and security guarantees.
**Prevention:** Use time-based deterministic checks (e.g., `Date.now() - lastCleanup > interval`) to ensure maintenance tasks run exactly when needed. Always couple this with a "hard" safety limit (e.g., max map size) to prevent worst-case scenarios.
