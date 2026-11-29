import { CircularQueue } from '../circular-queue';

describe('CircularQueue', () => {
  it('should enqueue and dequeue in FIFO order — O(1) each', () => {
    const q = new CircularQueue<number>(4);
    q.enqueue(1); q.enqueue(2); q.enqueue(3);
    expect(q.dequeue()).toBe(1);
    expect(q.dequeue()).toBe(2);
    expect(q.dequeue()).toBe(3);
  });

  it('should return undefined when dequeuing from empty queue', () => {
    const q = new CircularQueue<string>(4);
    expect(q.dequeue()).toBeUndefined();
  });

  it('should track size correctly', () => {
    const q = new CircularQueue<number>(8);
    expect(q.size).toBe(0);
    q.enqueue(1); q.enqueue(2);
    expect(q.size).toBe(2);
    q.dequeue();
    expect(q.size).toBe(1);
  });

  it('should grow automatically when capacity is exceeded', () => {
    const q = new CircularQueue<number>(2);
    for (let i = 0; i < 10; i++) q.enqueue(i);
    expect(q.size).toBe(10);
    for (let i = 0; i < 10; i++) expect(q.dequeue()).toBe(i);
  });

  it('should maintain FIFO after wrap-around in circular buffer', () => {
    const q = new CircularQueue<number>(4);
    q.enqueue(1); q.enqueue(2); q.enqueue(3); q.enqueue(4);
    q.dequeue(); q.dequeue();  // remove 1, 2
    q.enqueue(5); q.enqueue(6); // wrap around
    expect(q.dequeue()).toBe(3);
    expect(q.dequeue()).toBe(4);
    expect(q.dequeue()).toBe(5);
    expect(q.dequeue()).toBe(6);
  });

  it('peek() should not remove the front element', () => {
    const q = new CircularQueue<string>(4);
    q.enqueue('hello');
    expect(q.peek()).toBe('hello');
    expect(q.size).toBe(1);
  });

  it('drainAll() should return all items and empty the queue', () => {
    const q = new CircularQueue<number>(8);
    [1,2,3,4,5].forEach((n) => q.enqueue(n));
    const drained = q.drainAll();
    expect(drained).toEqual([1,2,3,4,5]);
    expect(q.isEmpty).toBe(true);
  });
});
