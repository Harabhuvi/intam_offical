/**
 * LoginRateLimiter — Map-based sliding window rate limiter.
 *
 * DSA:
 *   Structure : Map<email, { attempts: number[]; lockedUntil?: number }>
 *   Check     : O(k) where k = window size (typically ≤ 5)
 *   Record    : O(1) amortised
 *   Space     : O(unique IPs/emails in window)
 *
 * Algorithm: Sliding window — store timestamps of recent attempts,
 *   filter out those older than the window, count the rest.
 *
 * Use in INTAM: Prevent brute-force login attacks per email address.
 * Production: Replace Map with Redis ZADD/ZCOUNT for distributed deployments.
 */
export interface RateLimitResult {
  allowed:        boolean;
  attemptsLeft:   number;
  lockedUntilMs?: number;
}

interface AttemptRecord {
  timestamps:   number[];
  lockedUntil?: number;
}

export class LoginRateLimiter {
  /** Map<email → attempt record> */
  private readonly attempts = new Map<string, AttemptRecord>();

  constructor(
    private readonly maxAttempts = 5,
    private readonly windowMs    = 15 * 60 * 1000,   // 15 minutes
    private readonly lockMs      = 30 * 60 * 1000,   // 30 minute lockout
  ) {}

  check(email: string): RateLimitResult {
    const now    = Date.now();
    const record = this.attempts.get(email);

    if (record?.lockedUntil && now < record.lockedUntil) {
      return { allowed: false, attemptsLeft: 0, lockedUntilMs: record.lockedUntil };
    }

    const recent = (record?.timestamps ?? []).filter((t) => now - t < this.windowMs);
    const left   = this.maxAttempts - recent.length;
    return { allowed: left > 0, attemptsLeft: Math.max(0, left) };
  }

  record(email: string): void {
    const now    = Date.now();
    const record = this.attempts.get(email) ?? { timestamps: [] };
    // O(k) filter — keeps only recent attempts within the window
    record.timestamps = record.timestamps.filter((t) => now - t < this.windowMs);
    record.timestamps.push(now);

    if (record.timestamps.length >= this.maxAttempts) {
      record.lockedUntil = now + this.lockMs;
    }
    this.attempts.set(email, record);
  }

  reset(email: string): void { this.attempts.delete(email); }

  /** O(n) — periodic cleanup of stale entries */
  cleanup(): void {
    const now = Date.now();
    for (const [email, record] of this.attempts) {
      const hasRecent = record.timestamps.some((t) => now - t < this.windowMs);
      const isLocked  = record.lockedUntil && now < record.lockedUntil;
      if (!hasRecent && !isLocked) this.attempts.delete(email);
    }
  }

  get trackedEmailCount(): number { return this.attempts.size; }
}
