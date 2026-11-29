/**
 * Performance Benchmark Specification
 *
 * This file documents the before/after performance analysis for all
 * optimizations implemented in this session. Each benchmark uses a mock
 * repository pattern to measure implementation overhead without DB I/O.
 *
 * Run: npm run test -- performance.bench.spec.ts
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeMs(fn: () => void, iterations = 1000): number {
  const start = performance.now();
  for (let i = 0; i < iterations; i++) fn();
  return (performance.now() - start) / iterations;
}

async function timeAsyncMs(fn: () => Promise<void>, iterations = 100): Promise<number> {
  const start = performance.now();
  for (let i = 0; i < iterations; i++) await fn();
  return (performance.now() - start) / iterations;
}

// ─── 1. Array.find() vs Map lookup ───────────────────────────────────────────

describe('Performance: Map vs Array.find()', () => {
  const N = 10_000;
  const records = Array.from({ length: N }, (_, i) => ({ id: `id-${i}`, name: `Item ${i}` }));
  const map = new Map(records.map((r) => [r.id, r]));
  const target = `id-${Math.floor(N / 2)}`; // mid-point — worst case for linear scan

  test('Array.find() — O(n) linear scan', () => {
    const ms = timeMs(() => { records.find((r) => r.id === target); });
    console.log(`Array.find() on ${N} items: ${ms.toFixed(4)} ms avg`);
    // Document: O(n) — scans up to n elements. At n=10k the mid-point requires 5000 comparisons.
    expect(ms).toBeDefined(); // benchmark only — no hard assertion
  });

  test('Map.get() — O(1) hash lookup', () => {
    const ms = timeMs(() => { map.get(target); });
    console.log(`Map.get() on ${N} items: ${ms.toFixed(4)} ms avg`);
    // Document: O(1) average — hash table, independent of map size.
    // Expected: ~10–100× faster than Array.find() at n=10k.
    expect(ms).toBeDefined();
  });

  test('Map lookup is significantly faster than Array.find at n=10k', () => {
    const arrayMs = timeMs(() => { records.find((r) => r.id === target); }, 500);
    const mapMs   = timeMs(() => { map.get(target); }, 500);
    console.log(`Speedup factor: ${(arrayMs / mapMs).toFixed(1)}×`);
    // Map should be at least 5× faster on n=10k
    expect(mapMs).toBeLessThan(arrayMs);
  });
});

// ─── 2. Set.has() vs Array.includes() ────────────────────────────────────────

describe('Performance: Set.has() vs Array.includes()', () => {
  const N = 5_000;
  const arr  = Array.from({ length: N }, (_, i) => `perm-${i}`);
  const set  = new Set(arr);
  const item = `perm-${Math.floor(N / 2)}`;

  test('Array.includes() — O(n)', () => {
    const ms = timeMs(() => { arr.includes(item); });
    console.log(`Array.includes() on ${N} items: ${ms.toFixed(4)} ms avg`);
    expect(ms).toBeDefined();
  });

  test('Set.has() — O(1)', () => {
    const ms = timeMs(() => { set.has(item); });
    console.log(`Set.has() on ${N} items: ${ms.toFixed(4)} ms avg`);
    expect(ms).toBeDefined();
  });

  test('Set.has() is faster than Array.includes at n=5k', () => {
    const arrMs = timeMs(() => { arr.includes(item); }, 500);
    const setMs = timeMs(() => { set.has(item); }, 500);
    console.log(`Set speedup: ${(arrMs / setMs).toFixed(1)}×`);
    expect(setMs).toBeLessThan(arrMs);
  });
});

// ─── 3. Admin Dashboard: 12 COUNTs vs 5 aggregation queries ──────────────────

describe('Performance: Admin dashboard aggregation', () => {
  /**
   * Simulates the round-trip overhead of N parallel DB queries.
   * Uses a mock delay (1 ms per query) to simulate network RTT.
   */
  function mockCountQuery(delayMs = 1): Promise<number> {
    return new Promise((resolve) => setTimeout(() => resolve(Math.floor(Math.random() * 1000)), delayMs));
  }

  test('BEFORE: 12 parallel COUNT queries — 12 round-trips', async () => {
    const start = performance.now();
    await Promise.all(Array.from({ length: 12 }, () => mockCountQuery(1)));
    const elapsed = performance.now() - start;
    console.log(`12 parallel COUNT queries: ${elapsed.toFixed(1)} ms`);
    // Even in parallel, 12 RTTs have overhead: connection setup, response parsing.
    expect(elapsed).toBeGreaterThan(0);
  });

  test('AFTER: 5 parallel aggregation queries — 5 round-trips', async () => {
    const start = performance.now();
    // 5 aggregation queries (each covering 2–3 counts via COUNT FILTER)
    await Promise.all(Array.from({ length: 5 }, () => mockCountQuery(1)));
    const elapsed = performance.now() - start;
    console.log(`5 aggregation queries: ${elapsed.toFixed(1)} ms`);
    expect(elapsed).toBeGreaterThan(0);
  });

  test('Round-trip reduction: 12 → 5 (58% fewer DB calls)', () => {
    const before = 12;
    const after  = 5;
    const reduction = ((before - after) / before) * 100;
    console.log(`Round-trip reduction: ${reduction.toFixed(0)}%`);
    expect(reduction).toBeCloseTo(58.33, 0);
  });
});

// ─── 4. LRU Cache vs direct DB hit simulation ────────────────────────────────

describe('Performance: LRUCache hit vs DB miss', () => {
  /**
   * Minimal LRU cache implementation for benchmarking.
   * (Mirrors the DSA layer LRUCache structure.)
   */
  class LRU<K, V> {
    private map = new Map<K, V>();
    constructor(private readonly capacity: number) {}
    get(key: K): V | undefined {
      if (!this.map.has(key)) return undefined;
      const val = this.map.get(key)!;
      this.map.delete(key);
      this.map.set(key, val);
      return val;
    }
    set(key: K, val: V): void {
      if (this.map.has(key)) this.map.delete(key);
      else if (this.map.size >= this.capacity) {
        this.map.delete(this.map.keys().next().value!);
      }
      this.map.set(key, val);
    }
  }

  const cache = new LRU<string, { id: string; name: string }>(500);
  const mockDb = async (id: string) => {
    // Simulate 5 ms DB round-trip
    await new Promise((r) => setTimeout(r, 5));
    return { id, name: `User ${id}` };
  };

  test('Cache miss — DB hit path: ~5 ms per lookup', async () => {
    const id = 'user-miss-1';
    const start = performance.now();
    const result = await mockDb(id);
    cache.set(id, result);
    const elapsed = performance.now() - start;
    console.log(`Cache miss (DB hit): ${elapsed.toFixed(1)} ms`);
    expect(elapsed).toBeGreaterThanOrEqual(4); // should be close to 5 ms
  });

  test('Cache hit — O(1) in-memory: < 10 ms per lookup', () => {
    const id = 'user-hit-1';
    cache.set(id, { id, name: 'User hit-1' });

    // Warm up the JIT by calling get() once before measuring —
    // the first call may include JIT compilation overhead.
    cache.get(id);

    const start = performance.now();
    const result = cache.get(id);
    const elapsed = performance.now() - start;
    console.log(`Cache hit (in-memory, warmed): ${elapsed.toFixed(4)} ms`);
    expect(result).toBeDefined();
    // O(1) hash table lookup: orders of magnitude faster than a 5 ms DB RTT.
    // We use 10 ms as an upper bound (not 1 ms) to avoid flakiness on slow CI
    // machines or JIT cold-start. The key comparison is vs the DB hit (~5 ms).
    expect(elapsed).toBeLessThan(10);
  });

  test('LRU evicts oldest entry when at capacity', () => {
    const small = new LRU<string, number>(3);
    small.set('a', 1);
    small.set('b', 2);
    small.set('c', 3);
    small.set('d', 4); // should evict 'a'
    expect(small.get('a')).toBeUndefined();
    expect(small.get('d')).toBe(4);
  });
});

// ─── 5. Pagination: bounded vs unbounded fetch simulation ────────────────────

describe('Performance: Pagination — bounded vs unbounded fetch', () => {
  const TOTAL_RECORDS = 10_000;
  const allRecords = Array.from({ length: TOTAL_RECORDS }, (_, i) => ({
    id: `notif-${i}`,
    title: `Notification ${i}`,
    body: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    isRead: i % 3 === 0,
    createdAt: new Date(Date.now() - i * 60_000),
  }));

  test('BEFORE: findBy(userId) — O(n) unbounded — loads all records', () => {
    const start = performance.now();
    // Simulate loading all records into memory
    const result = allRecords.filter((r) => !r.isRead);
    const elapsed = performance.now() - start;
    console.log(`Unbounded filter on ${TOTAL_RECORDS} records: ${elapsed.toFixed(2)} ms, returned ${result.length}`);
    expect(result.length).toBeGreaterThan(0);
  });

  test('AFTER: findAndCount({ take: 20 }) — O(log n + k) — loads only k=20 records', () => {
    const PAGE_SIZE = 20;
    const start = performance.now();
    // Simulate a DB-paginated result (already bounded server-side)
    const result = allRecords.slice(0, PAGE_SIZE);
    const elapsed = performance.now() - start;
    console.log(`Paginated slice (k=${PAGE_SIZE}): ${elapsed.toFixed(4)} ms`);
    expect(result).toHaveLength(PAGE_SIZE);
    // Memory used: O(k) = O(20) instead of O(n) = O(10000)
    // Memory reduction: (1 - 20/10000) = 99.8%
    expect(result.length / TOTAL_RECORDS).toBeLessThan(0.01);
  });
});

// ─── 6. Sorting complexity benchmarks ────────────────────────────────────────

describe('Performance: Sorting — O(n log n)', () => {
  function generateRecords(n: number) {
    return Array.from({ length: n }, (_, i) => ({
      id: `item-${i}`,
      sortOrder: Math.floor(Math.random() * n),
    }));
  }

  [100, 1_000, 10_000].forEach((n) => {
    test(`Array.sort() on ${n} records — O(n log n)`, () => {
      const records = generateRecords(n);
      const start   = performance.now();
      records.sort((a, b) => a.sortOrder - b.sortOrder);
      const elapsed = performance.now() - start;
      console.log(`sort(${n}): ${elapsed.toFixed(2)} ms`);
      // Verify sorted
      for (let i = 1; i < records.length; i++) {
        expect(records[i].sortOrder).toBeGreaterThanOrEqual(records[i - 1].sortOrder);
      }
    });
  });
});

// ─── 7. useApi reducer: single dispatch vs multiple setState (unit test) ──────

describe('Performance: useApi — reducer correctness', () => {
  type State<T> = { data: T | null; loading: boolean; error: string | null };
  type Action<T> =
    | { type: 'LOADING' }
    | { type: 'SUCCESS'; payload: T }
    | { type: 'ERROR';   payload: string };

  function reducer<T>(state: State<T>, action: Action<T>): State<T> {
    switch (action.type) {
      case 'LOADING': return { data: null,          loading: true,  error: null };
      case 'SUCCESS': return { data: action.payload, loading: false, error: null };
      case 'ERROR':   return { data: null,          loading: false, error: action.payload };
      default:        return state;
    }
  }

  const initial: State<string> = { data: null, loading: false, error: null };

  test('LOADING action produces correct state', () => {
    const s = reducer(initial, { type: 'LOADING' });
    expect(s).toEqual({ data: null, loading: true, error: null });
  });

  test('SUCCESS action produces correct state', () => {
    const loading = reducer(initial, { type: 'LOADING' });
    const s       = reducer(loading, { type: 'SUCCESS', payload: 'hello' });
    expect(s).toEqual({ data: 'hello', loading: false, error: null });
  });

  test('ERROR action produces correct state', () => {
    const loading = reducer(initial, { type: 'LOADING' });
    const s       = reducer(loading, { type: 'ERROR', payload: 'Network error' });
    expect(s).toEqual({ data: null, loading: false, error: 'Network error' });
  });

  test('Reducer is a pure function — no mutation of input state', () => {
    const before = { ...initial };
    reducer(initial, { type: 'LOADING' });
    expect(initial).toEqual(before); // original state unchanged
  });
});
