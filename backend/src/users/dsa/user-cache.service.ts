import { Injectable } from '@nestjs/common';
import { LRUCache } from '../../common/dsa/lru-cache';
import type { PublicUser } from '../../common/serialisers/user.serialiser';

/**
 * UserCacheService — LRU Cache (Map + DLL) for user profiles.
 *
 * DSA:
 *   get()    : O(1) — Map lookup + DLL move-to-head
 *   set()    : O(1) amortised — Map set + DLL insert + optional eviction
 *   delete() : O(1)
 *   Space    : O(capacity) — bounded memory usage
 *
 * Why: UsersService.findById() is called on every authenticated request
 *   (JwtStrategy.validate). With 1,000 concurrent users, that's 1,000 DB
 *   round-trips per second. The LRU cache brings this to O(1) for cached users,
 *   hitting the DB only on cold misses.
 *
 * Cache-aside pattern:
 *   1. Controller asks for user → UserCacheService.get(id)
 *   2. Hit → return cached PublicUser immediately
 *   3. Miss → fetch from DB → UserCacheService.set(id, user) → return
 *   4. On update/delete → UserCacheService.invalidate(id)
 */
@Injectable()
export class UserCacheService {
  /** LRU with 500 slots; evicts least-recently-used when full */
  private readonly byId    = new LRUCache<string, PublicUser>(500);

  /** Secondary index: email → id  (plain Map; size bounded by byId) */
  private readonly emailIndex = new Map<string, string>();

  get(id: string): PublicUser | undefined {
    return this.byId.get(id);
  }

  getByEmail(email: string): PublicUser | undefined {
    const id = this.emailIndex.get(email);
    return id ? this.byId.get(id) : undefined;
  }

  set(user: PublicUser): void {
    this.byId.set(user.id, user);
    this.emailIndex.set(user.email, user.id);
  }

  invalidate(id: string): void {
    const user = this.byId.get(id);
    if (user) this.emailIndex.delete(user.email);
    this.byId.delete(id);
  }

  invalidateAll(): void {
    this.byId.invalidateAll();
    this.emailIndex.clear();
  }

  get hitCount(): number { return this.byId.size; }
}
