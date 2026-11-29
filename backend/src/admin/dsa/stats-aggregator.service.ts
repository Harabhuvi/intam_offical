import { Injectable } from '@nestjs/common';
import { mergeSort, groupBy, countBy, multiSort } from '../../common/dsa/sort-search';
import type { DashboardStats } from '../interfaces/admin-dashboard.interface';

/**
 * StatsAggregatorService — Map-based aggregation + Sort utilities for admin.
 *
 * DSA:
 *   groupBy()  : O(n) — Map<key, item[]>, replaces O(n²) nested filter+map
 *   countBy()  : O(n) — Map<key, count>
 *   mergeSort(): O(n log n) — stable sort for dashboard table views
 *   Set        : O(n) — unique active module detection
 *
 * Performance problem solved:
 *   Before: dashboard computed status breakdowns with repeated Array.filter():
 *     products.filter(p => p.status === 'draft')      ← O(n)
 *     products.filter(p => p.status === 'published')  ← O(n) again
 *     products.filter(p => p.status === 'archived')   ← O(n) again
 *     Total: O(3n) for 3 statuses
 *
 *   After: single groupBy() pass = O(n) total for all statuses.
 *
 * Time Complexity:
 *   computeStatusBreakdown()  : O(n) — single Map pass
 *   computeActivityTimeline() : O(n log n) — sort + group
 *   computeTopModules()       : O(m log m) — sort module activity map
 *   getActiveUserSet()        : O(n) — Set construction
 */

export interface StatusBreakdown {
  status: string;
  count:  number;
  pct:    number;
}

export interface ActivityEntry {
  date:   string;  // YYYY-MM-DD
  count:  number;
  module: string;
}

export interface StatsSnapshot {
  stats:           DashboardStats;
  computed:        Map<string, StatusBreakdown[]>;
  activityPerDay:  ActivityEntry[];
  cacheHitRatio?:  number;
}

@Injectable()
export class StatsAggregatorService {
  /**
   * O(n) — build a Map<status, count> from an array of entities.
   * Avoids running Array.filter() once per status value.
   */
  computeStatusBreakdown<T extends { status: string }>(
    items: T[],
    module: string,
  ): StatusBreakdown[] {
    const counts = countBy(items, (item) => item.status);
    const total  = items.length;

    // Sort by count descending — O(s log s) where s = unique statuses (small)
    return mergeSort(
      [...counts.entries()].map(([status, count]) => ({
        status,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      })),
      (a, b) => b.count - a.count,
    );
  }

  /**
   * O(n log n) — group timestamped items by day and sort chronologically.
   * Uses Map to group, then mergeSort to order.
   */
  computeActivityTimeline<T extends { createdAt: Date }>(
    items: T[],
    module: string,
  ): ActivityEntry[] {
    const byDay = groupBy(items, (item) => {
      const d = new Date(item.createdAt);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    });

    const entries: ActivityEntry[] = [...byDay.entries()].map(([date, group]) => ({
      date,
      count:  group.length,
      module,
    }));

    // O(d log d) — sort by date ascending
    return mergeSort(entries, (a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Set construction — O(n) — unique active users (users with at least one action).
   * Returns the size (unique active user count) without exposing the full Set.
   */
  countUniqueActiveUsers(userIds: string[]): number {
    return new Set(userIds).size;
  }

  /**
   * O(m) — Map reduces enquiry service-type distribution in one pass.
   * Returns sorted distribution for the admin pie chart.
   */
  computeEnquiryDistribution<T extends { serviceType?: string }>(
    enquiries: T[],
  ): Array<{ serviceType: string; count: number }> {
    const dist = countBy(
      enquiries.filter((e) => e.serviceType),
      (e) => e.serviceType ?? 'general',
    );

    return mergeSort(
      [...dist.entries()].map(([serviceType, count]) => ({ serviceType, count })),
      (a, b) => b.count - a.count,
    );
  }

  /**
   * O(n log n) — multi-key sort for dashboard table.
   * Example: sort enquiries by status ASC, then createdAt DESC.
   */
  sortForDashboard<T extends { status: string; createdAt: Date }>(items: T[]): T[] {
    return multiSort(items, [
      { key: (i) => i.status,          order: 'asc' },
      { key: (i) => i.createdAt,       order: 'desc' },
    ]);
  }

  /**
   * O(n) — build a quick-access Map<id, entity> from an array.
   * Replaces: items.find(i => i.id === targetId) = O(n) each call.
   */
  buildIdIndex<T extends { id: string }>(items: T[]): Map<string, T> {
    const index = new Map<string, T>();
    for (const item of items) index.set(item.id, item);
    return index;
  }
}
