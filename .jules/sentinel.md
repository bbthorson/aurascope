## 2025-02-18 - Logic-based Credential Guard

**Vulnerability:** Use of `process.env.NEXT_PUBLIC_*` variables for credentials in client-side code, which are exposed to the browser.
**Learning:** Even if marked as 'development only', relying on manual developer discipline to not set these variables in production is risky. Variables baked in at build time can leak secrets.
**Prevention:** Explicitly wrap sensitive variable access in `process.env.NODE_ENV === 'development'` checks. This allows the bundler (e.g. SWC/Webpack) to eliminate the sensitive code path entirely in production builds, providing a robust safety net.
