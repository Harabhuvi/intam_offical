import { Injectable, Logger } from '@nestjs/common';

/**
 * TokenBlacklistService — Map + Set for revoked token management.
 *
 * DSA:
 *   Structure : Map<jti, expiry> for blacklisted tokens
 *               Set<userId>     for active session tracking
 *   has()     : O(1) — Map/Set lookup
 *   revoke()  : O(1) — Map set + Set add
 *   cleanup() : O(n) — expired token sweep (run on a schedule)
 *
 * Why Map over Array:
 *   Array.includes() / Array.find() = O(n). With many concurrent users
 *   issuing refresh tokens, the blacklist can grow large. Map.has() = O(1).
 *
 * Why in-memory here:
 *   JWT validation is on the hot path (every authenticated request). A Redis
 *   call would be preferred at scale; this service wraps the same interface so
 *   it can be swapped to a RedisTokenBlacklist without changing AuthService.
 *
 * Production note: Restart clears the in-memory map. For production, inject
 * a Redis-backed implementation of ITokenStore.
 */

export interface ITokenStore {
  revoke(jti: string, expiresAt: Date): void;
  isRevoked(jti: string): boolean;
  activeSessions(): number;
  trackSession(userId: string): void;
  removeSession(userId: string): void;
}

export const TOKEN_STORE = Symbol('ITokenStore');

@Injectable()
export class InMemoryTokenStore implements ITokenStore {
  private readonly logger           = new Logger(InMemoryTokenStore.name);

  /** Map<jti, expiryTimestamp> — O(1) lookup, O(n) sweep */
  private readonly blacklist         = new Map<string, number>();

  /** Set<userId> — O(1) add/has/delete */
  private readonly activeSessions_   = new Set<string>();

  revoke(jti: string, expiresAt: Date): void {
    this.blacklist.set(jti, expiresAt.getTime());
    this.logger.debug(`Token ${jti} revoked until ${expiresAt.toISOString()}`);
  }

  /** O(1) */
  isRevoked(jti: string): boolean {
    const expiry = this.blacklist.get(jti);
    if (expiry === undefined) return false;
    if (Date.now() > expiry) {
      this.blacklist.delete(jti);  // lazy eviction
      return false;
    }
    return true;
  }

  trackSession(userId: string): void   { this.activeSessions_.add(userId); }
  removeSession(userId: string): void  { this.activeSessions_.delete(userId); }
  activeSessions(): number             { return this.activeSessions_.size; }

  /** O(n) — call periodically to prevent unbounded map growth */
  sweepExpired(): number {
    const now = Date.now();
    let removed = 0;
    for (const [jti, expiry] of this.blacklist) {
      if (now > expiry) { this.blacklist.delete(jti); removed++; }
    }
    this.logger.debug(`Swept ${removed} expired tokens`);
    return removed;
  }

  get blacklistSize(): number { return this.blacklist.size; }
}

/**
 * LoginRateLimiter — Sliding-window Map for per-IP brute-force protection.
 *
 * DSA:
 *   Structure : Map<ip, timestamps[]>
 *   check()   : O(window size) — typically < 20 entries per IP
 *   Why not DB: Rate-limiter must be sub-millisecond; DB round-trips (~5ms)
 *               add unacceptable overhead on the login hot path.
 *
 * Production note: For multi-instance deployments replace with Redis ZRANGEBYSCORE.
 */
@Injectable()
export class LoginRateLimiter {
  private readonly logger      = new Logger(LoginRateLimiter.name);
  /** Map<ip, sortedTimestamps[]> */
  private readonly attempts    = new Map<string, number[]>();
  private readonly windowMs    = 60_000;  // 1-minute sliding window
  private readonly maxAttempts = 10;      // max login attempts per window

  /**
   * Returns true if the IP is allowed to attempt login; false if rate-limited.
   * O(window size) amortised — expired entries are pruned on each call.
   */
  isAllowed(ip: string): boolean {
    const now  = Date.now();
    const list = (this.attempts.get(ip) ?? []).filter(t => now - t < this.windowMs);
    list.push(now);
    this.attempts.set(ip, list);

    if (list.length > this.maxAttempts) {
      this.logger.warn(`Rate limit hit for IP ${ip} (${list.length} attempts)`);
      return false;
    }
    return true;
  }

  /** O(1) reset for successful login */
  reset(ip: string): void {
    this.attempts.delete(ip);
  }

  get trackedIps(): number { return this.attempts.size; }
}
