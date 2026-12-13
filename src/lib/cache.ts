const TEN_MINUTES_MS = 10 * 60 * 1000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class CellTtlCache<T> {
  private map = new Map<string, CacheEntry<T>>();
  private ttlMs: number;

  constructor(ttlMs = TEN_MINUTES_MS) {
    this.ttlMs = ttlMs;
  }

  get(key: string): T | null {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key: string, value: T, customTtlMs?: number): void {
    this.map.set(key, {
      value,
      expiresAt: Date.now() + (customTtlMs ?? this.ttlMs),
    });
    // Prevent unbounded growth on long sessions
    if (this.map.size > 400) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) {
        this.map.delete(oldestKey);
      }
    }
  }
}

/**
 * Token-bucket / sliding-window rate limiter capping hover requests to max 2/second.
 */
export class RateLimiter {
  private timestamps: number[] = [];
  private maxPerSecond: number;

  constructor(maxPerSecond = 2) {
    this.maxPerSecond = maxPerSecond;
  }

  async waitTurn(signal?: AbortSignal): Promise<void> {
    while (true) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const now = Date.now();
      this.timestamps = this.timestamps.filter((t) => now - t < 1000);
      if (this.timestamps.length < this.maxPerSecond) {
        this.timestamps.push(now);
        return;
      }
      const oldest = this.timestamps[0] ?? now;
      const waitMs = Math.max(50, 1000 - (now - oldest) + 15);
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          signal?.removeEventListener('abort', onAbort);
          resolve();
        }, waitMs);
        const onAbort = () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        };
        signal?.addEventListener('abort', onAbort, { once: true });
      });
    }
  }
}

export const hoverRateLimiter = new RateLimiter(2);
