import { InMemoryTokenStore, LoginRateLimiter as TokenBlacklistRateLimiter } from '../token-blacklist.service';
import { LoginRateLimiter } from '../login-rate-limiter';

describe('InMemoryTokenStore — Map + Set', () => {
  let store: InMemoryTokenStore;

  beforeEach(() => { store = new InMemoryTokenStore(); });

  it('should report a fresh token as not revoked', () => {
    expect(store.isRevoked('fresh-jti')).toBe(false);
  });

  it('should report a revoked token as revoked', () => {
    const expiry = new Date(Date.now() + 60_000);
    store.revoke('my-jti', expiry);
    expect(store.isRevoked('my-jti')).toBe(true);
  });

  it('should auto-evict expired tokens on lookup (lazy eviction)', () => {
    const pastExpiry = new Date(Date.now() - 1000);  // already expired
    store.revoke('old-jti', pastExpiry);
    expect(store.isRevoked('old-jti')).toBe(false);
    expect(store.blacklistSize).toBe(0);  // evicted lazily
  });

  it('trackSession / removeSession should update active session Set', () => {
    store.trackSession('user-1');
    store.trackSession('user-2');
    expect(store.activeSessions()).toBe(2);
    store.removeSession('user-1');
    expect(store.activeSessions()).toBe(1);
  });

  it('sweepExpired() should remove all expired entries', () => {
    store.revoke('expired', new Date(Date.now() - 1000));
    store.revoke('valid',   new Date(Date.now() + 60_000));
    const removed = store.sweepExpired();
    expect(removed).toBe(1);
    expect(store.blacklistSize).toBe(1);
  });
});

describe('LoginRateLimiter — Sliding Window Map', () => {
  let limiter: LoginRateLimiter;

  beforeEach(() => {
    limiter = new LoginRateLimiter(3, 60_000, 30 * 60_000);
  });

  it('should allow requests within the limit', () => {
    expect(limiter.check('alice@test.com').allowed).toBe(true);
  });

  it('should block after maxAttempts are recorded', () => {
    for (let i = 0; i < 3; i++) limiter.record('alice@test.com');
    const result = limiter.check('alice@test.com');
    expect(result.allowed).toBe(false);
    expect(result.lockedUntilMs).toBeDefined();
  });

  it('reset() should clear attempts and unblock the email', () => {
    for (let i = 0; i < 3; i++) limiter.record('alice@test.com');
    limiter.reset('alice@test.com');
    expect(limiter.check('alice@test.com').allowed).toBe(true);
  });

  it('should track different emails independently', () => {
    for (let i = 0; i < 3; i++) limiter.record('alice@test.com');
    expect(limiter.check('bob@test.com').allowed).toBe(true);
  });
});

describe('TokenBlacklist LoginRateLimiter — Per-IP Sliding Window', () => {
  it('enforces max 10 attempts per IP window and resets cleanly', () => {
    const ipLimiter = new TokenBlacklistRateLimiter();
    for (let i = 0; i < 10; i++) {
      expect(ipLimiter.isAllowed('10.0.0.1')).toBe(true);
    }
    expect(ipLimiter.isAllowed('10.0.0.1')).toBe(false);
    expect(ipLimiter.trackedIps).toBe(1);

    ipLimiter.reset('10.0.0.1');
    expect(ipLimiter.trackedIps).toBe(0);
    expect(ipLimiter.isAllowed('10.0.0.1')).toBe(true);
  });
});
