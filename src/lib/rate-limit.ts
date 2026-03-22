export class RateLimiter {
  private requests: Map<string, number[]>;
  private windowMs: number;
  private limit: number;
  private lastCleanup: number;
  private cleanupIntervalMs: number;
  private maxMapSize: number;

  constructor(windowMs: number, limit: number, maxMapSize: number = 10000) {
    this.requests = new Map();
    this.windowMs = windowMs;
    this.limit = limit;
    this.lastCleanup = Date.now();
    this.cleanupIntervalMs = 60 * 1000; // Run cleanup at most once per minute
    this.maxMapSize = maxMapSize;
  }

  isRateLimited(key: string): boolean {
    const now = Date.now();

    // Sentinel: Deterministic time-based cleanup
    // Instead of random chance, we ensure cleanup runs regularly but not too often.
    if (now - this.lastCleanup > this.cleanupIntervalMs) {
      this.cleanup();
      this.lastCleanup = now;
    }

    // Sentinel: Emergency cleanup if Map grows too large (DoS protection)
    // Using the configurable maxMapSize
    if (this.requests.size > this.maxMapSize) {
      console.warn('RateLimiter map size exceeded safety limit. Clearing all entries.');
      this.requests.clear();
    }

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

// 10 requests per minute per IP for calibration flows (one-time onboarding)
export const calibrationRateLimiter = new RateLimiter(60 * 1000, 10);
