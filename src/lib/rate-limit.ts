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

  // Optional: Clean up old entries to prevent memory leaks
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
// Global limit: 50 requests per minute per IP (approximated by 'global' for now if IP not available)
export const globalRateLimiter = new RateLimiter(60 * 1000, 50);
