import { LRUCache } from '../lru-cache';

describe('LRUCache', () => {
  describe('basic operations', () => {
    it('should store and retrieve a value — O(1)', () => {
      const cache = new LRUCache<string, number>(3);
      cache.set('a', 1);
      expect(cache.get('a')).toBe(1);
    });

    it('should return undefined for missing key', () => {
      const cache = new LRUCache<string, number>(3);
      expect(cache.get('missing')).toBeUndefined();
    });

    it('should report correct size', () => {
      const cache = new LRUCache<string, number>(5);
      cache.set('a', 1); cache.set('b', 2);
      expect(cache.size).toBe(2);
    });

    it('should overwrite existing key without increasing size', () => {
      const cache = new LRUCache<string, number>(3);
      cache.set('a', 1); cache.set('a', 99);
      expect(cache.get('a')).toBe(99);
      expect(cache.size).toBe(1);
    });
  });

  describe('eviction', () => {
    it('should evict least-recently-used when over capacity', () => {
      const cache = new LRUCache<string, number>(2);
      cache.set('a', 1); cache.set('b', 2);
      cache.get('a');     // 'a' is now most-recent → 'b' becomes LRU
      cache.set('c', 3); // should evict 'b'
      expect(cache.has('b')).toBe(false);
      expect(cache.has('a')).toBe(true);
      expect(cache.has('c')).toBe(true);
    });

    it('should not evict the most-recently-used entry', () => {
      const cache = new LRUCache<string, number>(2);
      cache.set('a', 1); cache.set('b', 2);
      cache.get('b');     // 'b' is MRU → 'a' is LRU
      cache.set('c', 3); // evict 'a'
      expect(cache.has('a')).toBe(false);
      expect(cache.has('b')).toBe(true);
    });

    it('should handle capacity-1 cache correctly', () => {
      const cache = new LRUCache<string, number>(1);
      cache.set('a', 1);
      cache.set('b', 2);
      expect(cache.has('a')).toBe(false);
      expect(cache.get('b')).toBe(2);
    });
  });

  describe('delete and invalidateAll', () => {
    it('delete() should remove entry and return true', () => {
      const cache = new LRUCache<string, number>(3);
      cache.set('a', 1);
      expect(cache.delete('a')).toBe(true);
      expect(cache.has('a')).toBe(false);
      expect(cache.size).toBe(0);
    });

    it('delete() should return false for non-existent key', () => {
      const cache = new LRUCache<string, number>(3);
      expect(cache.delete('missing')).toBe(false);
    });

    it('invalidateAll() should clear the cache', () => {
      const cache = new LRUCache<string, number>(3);
      cache.set('a', 1); cache.set('b', 2);
      cache.invalidateAll();
      expect(cache.size).toBe(0);
      expect(cache.get('a')).toBeUndefined();
    });
  });

  describe('edge cases', () => {
    it('should throw RangeError for capacity <= 0', () => {
      expect(() => new LRUCache(0)).toThrow(RangeError);
      expect(() => new LRUCache(-1)).toThrow(RangeError);
    });

    it('should handle large number of items correctly', () => {
      const cache = new LRUCache<number, number>(100);
      for (let i = 0; i < 200; i++) cache.set(i, i * 2);
      expect(cache.size).toBe(100);
      for (let i = 100; i < 200; i++) expect(cache.get(i)).toBe(i * 2);
    });
  });
});
