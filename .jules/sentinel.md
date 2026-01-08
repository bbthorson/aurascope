## 2025-05-24 - Secure IP Extraction for Rate Limiting

**Vulnerability:** Rate limiting based on `X-Forwarded-For` by blindly taking the first IP (`split(',')[0]`) allows attackers to spoof their IP address. If the infrastructure (Load Balancer) appends the real IP to the end of the header, the client-supplied "first" IP is untrusted.
**Learning:** In standard proxy chains (e.g., GCP, AWS, Vercel), the Load Balancer appends the connecting IP to the end of the `X-Forwarded-For` list. Therefore, the *last* IP is the most trustworthy one we know (the one that connected to our edge).
**Prevention:** Always use a robust utility to extract client IP. Prefer the *last* IP in the `X-Forwarded-For` list unless you have a specific reason to trust the upstream chain. Avoid `next/dist` imports for headers as they are internal; use standard `Headers` interface or structural typing.
