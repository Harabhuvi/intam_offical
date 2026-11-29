import { Injectable } from '@nestjs/common';
import { LRUCache } from '../../common/dsa/lru-cache';
import { mergeSort, binarySearch, groupBy } from '../../common/dsa/sort-search';
import type { ServiceEntity } from '../service.entity';

/**
 * ServiceIndexService — Array + Map for sorted service catalog.
 *
 * DSA:
 *   Structure     : sorted Array<ServiceEntity>  — O(log n) binary search
 *                   Map<id, ServiceEntity>        — O(1) id lookup
 *                   LRUCache for slug lookup
 *
 * Why maintain a sorted array alongside the Map:
 *   Services are always listed in sortOrder. Keeping a pre-sorted array
 *   avoids sorting on every list request (O(n log n) → O(1) return).
 *   Binary search gives O(log n) lookup by sortOrder if needed.
 *
 * Binary search use: Find the insertion index when adding a new service
 *   with a specific sortOrder — no full re-sort needed.
 */
@Injectable()
export class ServiceIndexService {
  private readonly idMap     = new Map<string, ServiceEntity>();
  private readonly slugIndex = new Map<string, string>();  // slug → id
  private sorted: ServiceEntity[] = [];   // kept in sortOrder ASC

  /** O(log n) — binary search insertion to maintain sorted order */
  index(service: ServiceEntity): void {
    this.idMap.set(service.id, service);
    this.slugIndex.set(service.slug, service.id);
    this.insertSorted(service);
  }

  indexAll(services: ServiceEntity[]): void {
    for (const s of services) {
      this.idMap.set(s.id, s);
      this.slugIndex.set(s.slug, s.id);
    }
    this.sorted = mergeSort([...this.idMap.values()], (a, b) => a.sortOrder - b.sortOrder);
  }

  /** O(1) */
  findById(id: string): ServiceEntity | undefined { return this.idMap.get(id); }

  /** O(1) — slug → id → entity */
  findBySlug(slug: string): ServiceEntity | undefined {
    const id = this.slugIndex.get(slug);
    return id ? this.idMap.get(id) : undefined;
  }

  /** O(1) — return pre-sorted list */
  listSorted(): ServiceEntity[] { return this.sorted; }

  /** O(log n) — binary search by sortOrder */
  findBySortOrder(sortOrder: number): ServiceEntity | undefined {
    const idx = binarySearch(this.sorted, { sortOrder } as any, (a, b) => a.sortOrder - b.sortOrder);
    return idx !== -1 ? this.sorted[idx] : undefined;
  }

  /** O(n) — group by status */
  groupByStatus(): Map<string, ServiceEntity[]> {
    return groupBy(this.sorted, (s) => s.status);
  }

  invalidate(id: string): void {
    const service = this.idMap.get(id);
    if (!service) return;
    this.idMap.delete(id);
    this.slugIndex.delete(service.slug);
    this.sorted = this.sorted.filter((s) => s.id !== id);
  }

  get count(): number { return this.idMap.size; }

  /** O(log n) — insert into sorted array maintaining sort order */
  private insertSorted(service: ServiceEntity): void {
    // Remove old entry if exists
    const existingIdx = this.sorted.findIndex((s) => s.id === service.id);
    if (existingIdx !== -1) this.sorted.splice(existingIdx, 1);

    // Binary search for insertion point
    let lo = 0, hi = this.sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (this.sorted[mid].sortOrder <= service.sortOrder) lo = mid + 1;
      else hi = mid;
    }
    this.sorted.splice(lo, 0, service);
  }
}
