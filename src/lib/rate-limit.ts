export class RateLimiter {
  private requests: Map<string, number[]>;
  private windowMs: number;
  private limit: number;

  constructor(windowMs: number, limit: number) {
    this.requests = new Map();
    this.windowMs = windowMs;
    this.limit = limit;
  }

  isRateLimited(key: string): boolean {
    // Auto-cleanup with low probability (e.g., 5%) to avoid overhead on every request
    // This prevents memory leaks from accumulating too many IP keys
    if (Math.random() < 0.05) {
        this.cleanup();
    }

    // Sentinel: Emergency cleanup if Map grows too large (DoS protection)
    if (this.requests.size > 10000) {
      console.warn('RateLimiter map size exceeded safety limit. Clearing all entries.');
      this.requests.clear();
    }

    const now = Date.now();
    const timestamps = this.requests.get(key) || [];

    // Filter out timestamps older than the window
    const validTimestamps = timestamps.filter(ts => now - ts < this.windowMs);

    if (validTimestamps.length >= this.limit) {
      return true;
    }

    validTimestamps.push(now);
    this.requests.set(key, validTimestamps);
    return false;
  }

  // Clean up old entries to prevent memory leaks
  cleanup() {
    const now = Date.now();
    for (const [key, timestamps] of this.requests.entries()) {
      const validTimestamps = timestamps.filter(ts => now - ts < this.windowMs);
      if (validTimestamps.length === 0) {
        this.requests.delete(key);
      } else {
        this.requests.set(key, validTimestamps);
      }
    }
  }
}

// Singleton instances

// Legacy global limiter (can still be used for server-wide throttling)
export const globalRateLimiter = new RateLimiter(60 * 1000, 50);

// IP-based limiters
// 20 requests per minute per IP for post classification
export const postClassificationRateLimiter = new RateLimiter(60 * 1000, 20);

// 20 requests per minute per IP for matching user profiles (feed curation)
export const matchProfilesRateLimiter = new RateLimiter(60 * 1000, 20);

// 5 requests per minute per IP for horoscope generation (daily ritual)
export const horoscopeRateLimiter = new RateLimiter(60 * 1000, 5);
