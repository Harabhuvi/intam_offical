/**
 * MinHeap Priority Queue — lowest priority value = highest urgency.
 *
 * DSA:
 *   Structure  : Binary min-heap stored in a compact array
 *   Insert     : O(log n) — sift up
 *   Extract min: O(log n) — sift down
 *   Peek min   : O(1)
 *   Space      : O(n)
 *
 * Binary heap array layout:
 *   parent(i) = Math.floor((i - 1) / 2)
 *   left(i)   = 2*i + 1
 *   right(i)  = 2*i + 2
 *
 * Use cases in INTAM:
 *   - Notification dispatch: system alerts (priority 0) before info (priority 10)
 *   - Background job scheduler: urgent jobs run before low-priority housekeeping
 *   - Enquiry routing: enquiries flagged urgent get processed first
 *
 * @template T  - The payload type
 */
export interface PQItem<T> {
  priority: number;   // lower = higher urgency
  value:    T;
  enqueuedAt: number; // Date.now() — tiebreak by arrival time (FIFO within same priority)
}

export class PriorityQueue<T> {
  private readonly heap: PQItem<T>[] = [];

  /** O(log n) */
  enqueue(value: T, priority: number): void {
    const item: PQItem<T> = { priority, value, enqueuedAt: Date.now() };
    this.heap.push(item);
    this.siftUp(this.heap.length - 1);
  }

  /** O(log n) */
  dequeue(): T | undefined {
    if (this.heap.length === 0) return undefined;
    const top = this.heap[0];
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.siftDown(0);
    }
    return top.value;
  }

  /** O(1) */
  peek(): T | undefined {
    return this.heap.length === 0 ? undefined : this.heap[0].value;
  }

  /** O(1) */
  peekPriority(): number | undefined {
    return this.heap.length === 0 ? undefined : this.heap[0].priority;
  }

  get size(): number     { return this.heap.length; }
  get isEmpty(): boolean { return this.heap.length === 0; }

  /** O(n log n) — drain all in priority order */
  drainAll(): T[] {
    const result: T[] = [];
    while (!this.isEmpty) {
      const item = this.dequeue();
      if (item !== undefined) result.push(item);
    }
    return result;
  }

  // ── Heap helpers ──────────────────────────────────────────────────────────
  private compare(a: PQItem<T>, b: PQItem<T>): boolean {
    if (a.priority !== b.priority) return a.priority < b.priority;
    return a.enqueuedAt < b.enqueuedAt;   // FIFO tiebreak
  }

  private siftUp(i: number): void {
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.compare(this.heap[i], this.heap[parent])) {
        [this.heap[i], this.heap[parent]] = [this.heap[parent], this.heap[i]];
        i = parent;
      } else break;
    }
  }

  private siftDown(i: number): void {
    const n = this.heap.length;
    while (true) {
      let smallest = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < n && this.compare(this.heap[l], this.heap[smallest])) smallest = l;
      if (r < n && this.compare(this.heap[r], this.heap[smallest])) smallest = r;
      if (smallest !== i) {
        [this.heap[i], this.heap[smallest]] = [this.heap[smallest], this.heap[i]];
        i = smallest;
      } else break;
    }
  }
}
