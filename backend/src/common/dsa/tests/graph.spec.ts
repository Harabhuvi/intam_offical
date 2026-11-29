import { DirectedGraph } from '../graph';

describe('DirectedGraph', () => {
  let g: DirectedGraph<string>;

  beforeEach(() => {
    g = new DirectedGraph<string>();
    g.addNode('A', 'Service A');
    g.addNode('B', 'Service B');
    g.addNode('C', 'Service C');
    g.addNode('D', 'Service D');
    g.addEdge('A', 'B');
    g.addEdge('B', 'C');
    g.addEdge('A', 'D');
  });

  it('getNeighbours() should return direct edges in O(1)', () => {
    const neighbours = g.getNeighbours('A');
    const ids = neighbours.map((e) => e.to);
    expect(ids).toContain('B');
    expect(ids).toContain('D');
  });

  it('hasEdge() should return true for existing edges', () => {
    expect(g.hasEdge('A', 'B')).toBe(true);
    expect(g.hasEdge('A', 'C')).toBe(false);  // not direct
  });

  it('bfsPath() should find shortest path', () => {
    const path = g.bfsPath('A', 'C');
    expect(path).toEqual(['A', 'B', 'C']);
  });

  it('bfsPath() should return [] for unreachable nodes', () => {
    g.addNode('E', 'Isolated');
    expect(g.bfsPath('A', 'E')).toEqual([]);
  });

  it('hasCycle() should return false for DAG', () => {
    expect(g.hasCycle()).toBe(false);
  });

  it('hasCycle() should return true when cycle is introduced', () => {
    g.addEdge('C', 'A');  // creates A→B→C→A
    expect(g.hasCycle()).toBe(true);
  });

  it('topologicalSort() should return valid topological order', () => {
    const order = g.topologicalSort();
    expect(order.length).toBe(4);
    // A must come before B and D
    expect(order.indexOf('A')).toBeLessThan(order.indexOf('B'));
    expect(order.indexOf('A')).toBeLessThan(order.indexOf('D'));
    expect(order.indexOf('B')).toBeLessThan(order.indexOf('C'));
  });

  it('topologicalSort() should return [] when cycle exists', () => {
    g.addEdge('C', 'A');
    expect(g.topologicalSort()).toEqual([]);
  });

  it('reachableFrom() should return all reachable nodes', () => {
    const reachable = g.reachableFrom('A');
    expect(reachable.has('B')).toBe(true);
    expect(reachable.has('C')).toBe(true);
    expect(reachable.has('D')).toBe(true);
  });
});
