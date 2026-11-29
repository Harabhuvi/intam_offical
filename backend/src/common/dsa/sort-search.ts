/**
 * Sorting & Searching utilities.
 *
 * DSA:
 *   mergeSort     : O(n log n) time, O(n) space — stable, predictable
 *   quickSort     : O(n log n) average, O(n²) worst — in-place, fast in practice
 *   binarySearch  : O(log n) — requires sorted array
 *   groupBy       : O(n) — single pass using Map
 *   multiSort     : O(n log n) — sort by multiple keys in priority order
 *
 * Why mergeSort over Array.sort():
 *   - Guaranteed O(n log n) — no pathological O(n²) cases
 *   - Stable sort — equal elements maintain original order
 *   - Deterministic across all JS engines
 *
 * Why binarySearch over Array.find():
 *   - Array.find() is O(n) — scans every element
 *   - binarySearch is O(log n) on a pre-sorted array
 *
 * Use cases in INTAM:
 *   - Products sorted by sortOrder, name, price
 *   - Admin dashboard items sorted by recency / urgency
 *   - Enquiries sorted by date + priority
 *   - Binary search for pagination offset validation
 */

/** Stable O(n log n) merge sort */
export function mergeSort<T>(
  arr: T[],
  compareFn: (a: T, b: T) => number,
): T[] {
  if (arr.length <= 1) return arr;
  const mid   = Math.floor(arr.length / 2);
  const left  = mergeSort(arr.slice(0, mid), compareFn);
  const right = mergeSort(arr.slice(mid), compareFn);
  return merge(left, right, compareFn);
}

function merge<T>(left: T[], right: T[], cmp: (a: T, b: T) => number): T[] {
  const result: T[] = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    if (cmp(left[i], right[j]) <= 0) result.push(left[i++]);
    else result.push(right[j++]);
  }
  while (i < left.length) result.push(left[i++]);
  while (j < right.length) result.push(right[j++]);
  return result;
}

/** In-place O(n log n) average quicksort (Lomuto partition) */
export function quickSort<T>(
  arr: T[],
  compareFn: (a: T, b: T) => number,
  low = 0,
  high = arr.length - 1,
): T[] {
  if (low < high) {
    const pivot = partition(arr, compareFn, low, high);
    quickSort(arr, compareFn, low, pivot - 1);
    quickSort(arr, compareFn, pivot + 1, high);
  }
  return arr;
}

function partition<T>(
  arr: T[],
  cmp: (a: T, b: T) => number,
  low: number,
  high: number,
): number {
  const pivot = arr[high];
  let i = low - 1;
  for (let j = low; j < high; j++) {
    if (cmp(arr[j], pivot) <= 0) {
      i++;
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }
  [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
  return i + 1;
}

/** O(log n) binary search on a sorted array — returns index or -1 */
export function binarySearch<T>(
  sorted: T[],
  target: T,
  compareFn: (a: T, b: T) => number,
): number {
  let lo = 0, hi = sorted.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const cmp = compareFn(sorted[mid], target);
    if (cmp === 0) return mid;
    if (cmp < 0)  lo = mid + 1;
    else          hi = mid - 1;
  }
  return -1;
}

/** O(log n) find insertion index (lower bound) */
export function lowerBound<T>(
  sorted: T[],
  target: T,
  compareFn: (a: T, b: T) => number,
): number {
  let lo = 0, hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (compareFn(sorted[mid], target) < 0) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** O(n) — single-pass groupBy using Map (avoids O(n²) nested Array.filter) */
export function groupBy<T, K extends string | number | symbol>(
  arr: T[],
  keyFn: (item: T) => K,
): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of arr) {
    const key = keyFn(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(item);
  }
  return groups;
}

/** O(n log n) — sort by multiple keys in priority order */
export type SortKey<T> = {
  key:   (item: T) => string | number | Date;
  order: 'asc' | 'desc';
};

export function multiSort<T>(arr: T[], keys: SortKey<T>[]): T[] {
  return mergeSort(arr, (a, b) => {
    for (const { key, order } of keys) {
      const va = key(a), vb = key(b);
      let cmp = 0;
      if (va < vb) cmp = -1;
      else if (va > vb) cmp = 1;
      if (cmp !== 0) return order === 'asc' ? cmp : -cmp;
    }
    return 0;
  });
}

/** O(n) — count occurrences using Map */
export function countBy<T, K extends string | number>(
  arr: T[],
  keyFn: (item: T) => K,
): Map<K, number> {
  const counts = new Map<K, number>();
  for (const item of arr) {
    const k = keyFn(item);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return counts;
}
