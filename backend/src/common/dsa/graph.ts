/**
 * Directed Graph with weighted edges — adjacency list using Maps.
 *
 * DSA:
 *   Structure     : Map<nodeId, Map<neighbourId, weight>>
 *   Add node      : O(1)
 *   Add edge      : O(1)
 *   Get neighbours: O(1)
 *   BFS / DFS     : O(V + E)
 *   Cycle detect  : O(V + E) — DFS with colour marking
 *   Space         : O(V + E)
 *
 * Why Map over adjacency matrix:
 *   For sparse graphs (few dependencies per project/service) the adjacency
 *   matrix wastes O(V²) space and makes neighbour iteration O(V).
 *   Map gives O(1) neighbour lookup and O(degree) iteration.
 *
 * Use cases in INTAM:
 *   - Project dependency graph (Project A depends on Service B + Project C)
 *   - Service relationship graph (shows integration topology)
 *   - Career skill prerequisites
 */
export interface GraphEdge {
  from:   string;
  to:     string;
  weight: number;
  label?: string;
}

export interface GraphNode<T> {
  id:   string;
  data: T;
}

export class DirectedGraph<T> {
  private readonly nodes: Map<string, T>                    = new Map();
  private readonly edges: Map<string, Map<string, GraphEdge>> = new Map();

  /** O(1) */
  addNode(id: string, data: T): void {
    this.nodes.set(id, data);
    if (!this.edges.has(id)) this.edges.set(id, new Map());
  }

  /** O(1) */
  addEdge(from: string, to: string, weight = 1, label?: string): void {
    if (!this.nodes.has(from) || !this.nodes.has(to)) {
      throw new Error(`Both nodes must exist before adding an edge: ${from} → ${to}`);
    }
    this.edges.get(from)!.set(to, { from, to, weight, label });
  }

  /** O(1) */
  removeEdge(from: string, to: string): void {
    this.edges.get(from)?.delete(to);
  }

  /** O(1) */
  getNeighbours(id: string): GraphEdge[] {
    return [...(this.edges.get(id)?.values() ?? [])];
  }

  /** O(1) */
  hasEdge(from: string, to: string): boolean {
    return this.edges.get(from)?.has(to) ?? false;
  }

  /** O(V + E) — BFS shortest path (unweighted) */
  bfsPath(start: string, end: string): string[] {
    if (!this.nodes.has(start) || !this.nodes.has(end)) return [];
    const visited = new Set<string>();
    const prev    = new Map<string, string | null>();
    const queue   = [start];
    prev.set(start, null);
    visited.add(start);

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current === end) return this.reconstructPath(prev, end);
      for (const edge of this.getNeighbours(current)) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          prev.set(edge.to, current);
          queue.push(edge.to);
        }
      }
    }
    return [];
  }

  /** O(V + E) — DFS cycle detection */
  hasCycle(): boolean {
    const WHITE = 0, GREY = 1, BLACK = 2;
    const colour = new Map<string, number>();
    this.nodes.forEach((_, id) => colour.set(id, WHITE));

    const dfs = (id: string): boolean => {
      colour.set(id, GREY);
      for (const edge of this.getNeighbours(id)) {
        const c = colour.get(edge.to) ?? WHITE;
        if (c === GREY) return true;
        if (c === WHITE && dfs(edge.to)) return true;
      }
      colour.set(id, BLACK);
      return false;
    };

    for (const id of this.nodes.keys()) {
      if ((colour.get(id) ?? WHITE) === 0 && dfs(id)) return true;
    }
    return false;
  }

  /** O(V + E) — topological sort (Kahn's algorithm, BFS-based) */
  topologicalSort(): string[] {
    const inDegree = new Map<string, number>();
    this.nodes.forEach((_, id) => inDegree.set(id, 0));
    this.edges.forEach((neighbours) => {
      neighbours.forEach((edge) => {
        inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1);
      });
    });

    const queue: string[] = [];
    inDegree.forEach((deg, id) => { if (deg === 0) queue.push(id); });

    const result: string[] = [];
    while (queue.length > 0) {
      const node = queue.shift()!;
      result.push(node);
      for (const edge of this.getNeighbours(node)) {
        const newDeg = (inDegree.get(edge.to) ?? 0) - 1;
        inDegree.set(edge.to, newDeg);
        if (newDeg === 0) queue.push(edge.to);
      }
    }
    return result.length === this.nodes.size ? result : [];  // empty = cycle exists
  }

  /** O(V + E) — reachable nodes from a given start */
  reachableFrom(start: string): Set<string> {
    const visited = new Set<string>();
    const stack   = [start];
    while (stack.length > 0) {
      const id = stack.pop()!;
      if (visited.has(id)) continue;
      visited.add(id);
      this.getNeighbours(id).forEach((e) => stack.push(e.to));
    }
    return visited;
  }

  toJSON(): { nodes: Array<{ id: string; data: T }>; edges: GraphEdge[] } {
    const nodes: Array<{ id: string; data: T }> = [];
    const edges: GraphEdge[] = [];
    this.nodes.forEach((data, id) => nodes.push({ id, data }));
    this.edges.forEach((neighbours) => neighbours.forEach((e) => edges.push(e)));
    return { nodes, edges };
  }

  get nodeCount(): number { return this.nodes.size; }
  get edgeCount(): number {
    let count = 0;
    this.edges.forEach((m) => { count += m.size; });
    return count;
  }

  private reconstructPath(prev: Map<string, string | null>, end: string): string[] {
    const path: string[] = [];
    let cur: string | null = end;
    while (cur !== null) { path.unshift(cur); cur = prev.get(cur) ?? null; }
    return path;
  }
}
