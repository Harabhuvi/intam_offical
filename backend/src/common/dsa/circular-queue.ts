/**
 * CircularQueue — Ring buffer backed by a fixed-size typed array.
 *
 * DSA:
 *   Structure : Circular buffer (array + head/tail pointers)
 *   Enqueue   : O(1) amortised
 *   Dequeue   : O(1) — no Array.shift(), no memory copies
 *   Peek      : O(1)
 *   Space     : O(capacity)
 *
 * Why not Array.shift(): Array.shift() is O(n) because every element is
 * shifted one index to the left. For high-throughput queues (notifications,
 * email jobs) this becomes a bottleneck. The circular buffer avoids all copies
 * by moving head/tail integer pointers instead.
 *
 * Use cases in INTAM:
 *   - Notification dispatch queue
 *   - Email processing queue
 *   - Media post-upload processing jobs
 *
 * When full, it grows by doubling capacity (amortised O(1) overall).
 */
export class CircularQueue<T> {
  private buffer: (T | undefined)[];
  private head = 0;
  private tail = 0;
  private count = 0;
  private capacity: number;

  constructor(initialCapacity = 64) {
    this.capacity = initialCapacity;
    this.buffer   = new Array(this.capacity);
  }

  /** O(1) amortised */
  enqueue(item: T): void {
    if (this.count === this.capacity) this.grow();
    this.buffer[this.tail] = item;
    this.tail = (this.tail + 1) % this.capacity;
    this.count++;
  }

  /** O(1) */
  dequeue(): T | undefined {
    if (this.count === 0) return undefined;
    const item = this.buffer[this.head];
    this.buffer[this.head] = undefined;
    this.head = (this.head + 1) % this.capacity;
    this.count--;
    return item;
  }

  /** O(1) */
  peek(): T | undefined {
    return this.count === 0 ? undefined : this.buffer[this.head];
  }

  get size(): number    { return this.count; }
  get isEmpty(): boolean { return this.count === 0; }

  /** O(n) — full drain for processing snapshots */
  drainAll(): T[] {
    const items: T[] = [];
    while (!this.isEmpty) {
      const item = this.dequeue();
      if (item !== undefined) items.push(item);
    }
    return items;
  }

  /** O(n) — double the buffer when full */
  private grow(): void {
    const newCapacity = this.capacity * 2;
    const newBuffer   = new Array<T | undefined>(newCapacity);
    for (let i = 0; i < this.count; i++) {
      newBuffer[i] = this.buffer[(this.head + i) % this.capacity];
    }
    this.buffer   = newBuffer;
    this.head     = 0;
    this.tail     = this.count;
    this.capacity = newCapacity;
  }
}
