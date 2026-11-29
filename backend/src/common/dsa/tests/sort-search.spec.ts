import {
  mergeSort, quickSort, binarySearch, lowerBound,
  groupBy, countBy, multiSort,
} from '../sort-search';

describe('mergeSort', () => {
  it('should sort numbers ascending', () => {
    expect(mergeSort([3,1,4,1,5,9,2,6], (a,b) => a-b)).toEqual([1,1,2,3,4,5,6,9]);
  });

  it('should be stable (equal elements keep original order)', () => {
    const items = [{ v: 1, i: 2 }, { v: 1, i: 1 }, { v: 2, i: 3 }];
    const sorted = mergeSort(items, (a,b) => a.v - b.v);
    expect(sorted[0].i).toBe(2);  // original order preserved for equal v
    expect(sorted[1].i).toBe(1);
  });

  it('should handle empty and single-element arrays', () => {
    expect(mergeSort([], (a,b) => a-b)).toEqual([]);
    expect(mergeSort([42], (a,b) => a-b)).toEqual([42]);
  });
});

describe('binarySearch', () => {
  const sorted = [1, 3, 5, 7, 9, 11];
  const cmp    = (a: number, b: number) => a - b;

  it('should find an existing element in O(log n)', () => {
    expect(binarySearch(sorted, 7, cmp)).toBe(3);
    expect(binarySearch(sorted, 1, cmp)).toBe(0);
    expect(binarySearch(sorted, 11, cmp)).toBe(5);
  });

  it('should return -1 for a missing element', () => {
    expect(binarySearch(sorted, 4, cmp)).toBe(-1);
    expect(binarySearch(sorted, 0, cmp)).toBe(-1);
    expect(binarySearch(sorted, 100, cmp)).toBe(-1);
  });
});

describe('lowerBound', () => {
  it('should return insertion index for sorted array', () => {
    const arr = [1,3,5,7,9];
    expect(lowerBound(arr, 4, (a,b) => a-b)).toBe(2);  // insert before 5
    expect(lowerBound(arr, 1, (a,b) => a-b)).toBe(0);
    expect(lowerBound(arr, 10, (a,b) => a-b)).toBe(5); // at end
  });
});

describe('groupBy', () => {
  it('should group items by key in O(n)', () => {
    const items = [
      { name: 'A', type: 'x' }, { name: 'B', type: 'y' }, { name: 'C', type: 'x' },
    ];
    const grouped = groupBy(items, (i) => i.type);
    expect(grouped.get('x')!.length).toBe(2);
    expect(grouped.get('y')!.length).toBe(1);
  });
});

describe('countBy', () => {
  it('should count occurrences in O(n)', () => {
    const items = ['a', 'b', 'a', 'c', 'a', 'b'];
    const counts = countBy(items, (s) => s);
    expect(counts.get('a')).toBe(3);
    expect(counts.get('b')).toBe(2);
    expect(counts.get('c')).toBe(1);
  });
});

describe('multiSort', () => {
  it('should sort by multiple keys in priority order', () => {
    const items = [
      { name: 'B', age: 25 }, { name: 'A', age: 30 },
      { name: 'A', age: 25 }, { name: 'B', age: 30 },
    ];
    const result = multiSort(items, [
      { key: (i) => i.name, order: 'asc' },
      { key: (i) => i.age,  order: 'desc' },
    ]);
    expect(result[0]).toEqual({ name: 'A', age: 30 });
    expect(result[1]).toEqual({ name: 'A', age: 25 });
    expect(result[2]).toEqual({ name: 'B', age: 30 });
    expect(result[3]).toEqual({ name: 'B', age: 25 });
  });
});
