import { PriorityQueue } from '../priority-queue';

describe('PriorityQueue (MinHeap)', () => {
  it('should dequeue items in priority order (lowest first)', () => {
    const pq = new PriorityQueue<string>();
    pq.enqueue('info',    3);
    pq.enqueue('critical', 0);
    pq.enqueue('warning',  1);
    pq.enqueue('success',  2);

    expect(pq.dequeue()).toBe('critical');  // priority 0
    expect(pq.dequeue()).toBe('warning');   // priority 1
    expect(pq.dequeue()).toBe('success');   // priority 2
    expect(pq.dequeue()).toBe('info');      // priority 3
  });

  it('should maintain FIFO order for equal priorities', async () => {
    const pq = new PriorityQueue<string>();
    pq.enqueue('first',  1);
    await new Promise((r) => setTimeout(r, 5));
    pq.enqueue('second', 1);
    await new Promise((r) => setTimeout(r, 5));
    pq.enqueue('third',  1);

    expect(pq.dequeue()).toBe('first');
    expect(pq.dequeue()).toBe('second');
    expect(pq.dequeue()).toBe('third');
  });

  it('peek() should return the min-priority value without removing it', () => {
    const pq = new PriorityQueue<number>();
    pq.enqueue(10, 5); pq.enqueue(20, 1); pq.enqueue(30, 3);
    expect(pq.peek()).toBe(20);
    expect(pq.size).toBe(3);
  });

  it('should return undefined when dequeuing from empty queue', () => {
    const pq = new PriorityQueue<string>();
    expect(pq.dequeue()).toBeUndefined();
  });

  it('drainAll() should return items in priority order', () => {
    const pq = new PriorityQueue<number>();
    [3,1,4,1,5,9,2,6].forEach((n) => pq.enqueue(n, n));
    const drained = pq.drainAll();
    for (let i = 1; i < drained.length; i++) {
      expect(drained[i]).toBeGreaterThanOrEqual(drained[i-1]);
    }
  });

  it('should handle 10,000 items efficiently — O(n log n) total', () => {
    const pq = new PriorityQueue<number>();
    const N = 10_000;
    for (let i = N; i >= 0; i--) pq.enqueue(i, i);
    expect(pq.dequeue()).toBe(0);  // smallest priority
    expect(pq.size).toBe(N);
  });
});
