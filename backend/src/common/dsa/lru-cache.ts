/**
 * LRU Cache — Least Recently Used eviction cache.
 *
 * DSA:
 *   Structure : HashMap<K, DoublyLinkedListNode<K,V>> + Doubly Linked List
 *   Lookup    : O(1) average — Map gives O(1) key access
 *   Insert    : O(1) — O(1) map set + O(1) DLL head insertion
 *   Evict     : O(1) — tail removal + map delete
 *   Space     : O(capacity)
 *
 * Use cases in INTAM:
 *   - Products / Projects / Pages slug → entity cache
 *   - User profile cache (avoid repeated DB hits per request)
 *   - Admin stats cache (expensive multi-table aggregation)
 *
 * Why not a plain Map: A plain Map keeps ALL keys forever and has no eviction.
 * The doubly-linked list lets us move a node to the head in O(1) on access.
 */

interface DLLNode<K, V> {
  key: K;
  value: V;
  prev: DLLNode<K, V> | null;
  next: DLLNode<K, V> | null;
}

export class LRUCache<K, V> {
  private readonly cache  = new Map<K, DLLNode<K, V>>();
  private readonly head: DLLNode<K, V>;   // sentinel
  private readonly tail: DLLNode<K, V>;   // sentinel
  private currentSize = 0;

  constructor(private readonly capacity: number) {
    if (capacity <= 0) throw new RangeError('LRU capacity must be > 0');
    this.head = { key: null as any, value: null as any, prev: null, next: null };
    this.tail = { key: null as any, value: null as any, prev: null, next: null };
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  /** O(1) */
  get(key: K): V | undefined {
    const node = this.cache.get(key);
    if (!node) return undefined;
    this.moveToHead(node);
    return node.value;
  }

  /** O(1) */
  set(key: K, value: V): void {
    const existing = this.cache.get(key);
    if (existing) {
      existing.value = value;
      this.moveToHead(existing);
      return;
    }
    const node: DLLNode<K, V> = { key, value, prev: null, next: null };
    this.cache.set(key, node);
    this.addToHead(node);
    this.currentSize++;
    if (this.currentSize > this.capacity) {
      const evicted = this.removeTail();
      if (evicted) this.cache.delete(evicted.key);
      this.currentSize--;
    }
  }

  /** O(1) */
  has(key: K): boolean { return this.cache.has(key); }

  /** O(1) */
  delete(key: K): boolean {
    const node = this.cache.get(key);
    if (!node) return false;
    this.removeNode(node);
    this.cache.delete(key);
    this.currentSize--;
    return true;
  }

  /** O(n) — intentional cache invalidation */
  invalidateAll(): void {
    this.cache.clear();
    this.head.next = this.tail;
    this.tail.prev = this.head;
    this.currentSize = 0;
  }

  get size(): number { return this.currentSize; }

  // ── Private DLL helpers ───────────────────────────────────────────────────
  private addToHead(node: DLLNode<K, V>): void {
    node.prev = this.head;
    node.next = this.head.next;
    this.head.next!.prev = node;
    this.head.next = node;
  }

  private removeNode(node: DLLNode<K, V>): void {
    node.prev!.next = node.next;
    node.next!.prev = node.prev;
  }

  private moveToHead(node: DLLNode<K, V>): void {
    this.removeNode(node);
    this.addToHead(node);
  }

  private removeTail(): DLLNode<K, V> | null {
    const tail = this.tail.prev;
    if (!tail || tail === this.head) return null;
    this.removeNode(tail);
    return tail;
  }
}
