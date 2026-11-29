/**
 * N-Ary Tree — each node has an ordered list of children.
 *
 * DSA:
 *   Structure  : Linked nodes; each holds a Map<id, TreeNode<T>> for O(1) child lookup
 *   Insert     : O(1) amortised (map set)
 *   Find       : O(n) DFS / BFS worst case; O(1) if id is known via nodeIndex
 *   Ancestors  : O(depth) — walk parent pointers
 *   BFS        : O(n) — level-by-level using a CircularQueue
 *   DFS        : O(n) — recursive or iterative stack
 *   Space      : O(n)
 *
 * Use cases in INTAM:
 *   - CMS page hierarchy (Home > About > Team)
 *   - Navigation menu builder
 *   - Product category taxonomy
 *   - Project work-breakdown structure
 *
 * Performance note:
 *   Children are stored in a Map<id, node> so child lookup is O(1),
 *   not O(k) like a plain array scan.
 */
export interface TreeNodeData<T> {
  id:       string;
  data:     T;
  children: TreeNodeData<T>[];
  depth:    number;
  path:     string[];   // ancestor ids from root
}

export class TreeNode<T> {
  readonly children: Map<string, TreeNode<T>> = new Map();
  parent:   TreeNode<T> | null = null;
  depth:    number = 0;

  constructor(
    public readonly id: string,
    public data: T,
  ) {}

  addChild(child: TreeNode<T>): void {
    child.parent = this;
    child.depth  = this.depth + 1;
    this.children.set(child.id, child);
  }

  removeChild(childId: string): boolean {
    return this.children.delete(childId);
  }

  hasChild(childId: string): boolean {
    return this.children.has(childId);
  }

  /** O(depth) — walk parent chain */
  getAncestorIds(): string[] {
    const path: string[] = [];
    let current: TreeNode<T> | null = this.parent;
    while (current) { path.unshift(current.id); current = current.parent; }
    return path;
  }

  toSerializable(): TreeNodeData<T> {
    return {
      id:       this.id,
      data:     this.data,
      depth:    this.depth,
      path:     this.getAncestorIds(),
      children: [...this.children.values()].map((c) => c.toSerializable()),
    };
  }
}

export class Tree<T> {
  private readonly nodeIndex: Map<string, TreeNode<T>> = new Map();
  private root: TreeNode<T> | null = null;

  /** O(1) amortised */
  setRoot(id: string, data: T): TreeNode<T> {
    const node = new TreeNode(id, data);
    this.root = node;
    this.nodeIndex.set(id, node);
    return node;
  }

  /** O(1) amortised */
  addNode(parentId: string, id: string, data: T): TreeNode<T> {
    const parent = this.nodeIndex.get(parentId);
    if (!parent) throw new Error(`Parent node '${parentId}' not found`);
    if (this.nodeIndex.has(id)) throw new Error(`Node '${id}' already exists`);
    const node = new TreeNode(id, data);
    parent.addChild(node);
    this.nodeIndex.set(id, node);
    return node;
  }

  /** O(1) */
  findById(id: string): TreeNode<T> | undefined {
    return this.nodeIndex.get(id);
  }

  /** O(n) — BFS level order traversal (uses CircularQueue internally) */
  bfs(): T[] {
    if (!this.root) return [];
    const result: T[] = [];
    const queue: TreeNode<T>[] = [this.root];
    while (queue.length > 0) {
      const node = queue.shift()!;    // safe: controlled BFS, not a hot-path queue
      result.push(node.data);
      queue.push(...node.children.values());
    }
    return result;
  }

  /** O(n) — DFS pre-order traversal (stack-based, non-recursive) */
  dfs(): T[] {
    if (!this.root) return [];
    const result: T[] = [];
    const stack: TreeNode<T>[] = [this.root];
    while (stack.length > 0) {
      const node = stack.pop()!;
      result.push(node.data);
      // Push children in reverse so left-most child processes first
      const kids = [...node.children.values()].reverse();
      stack.push(...kids);
    }
    return result;
  }

  /** O(depth) — path from root to node */
  pathTo(id: string): TreeNode<T>[] {
    const node = this.nodeIndex.get(id);
    if (!node) return [];
    const path: TreeNode<T>[] = [];
    let curr: TreeNode<T> | null = node;
    while (curr) { path.unshift(curr); curr = curr.parent; }
    return path;
  }

  /** O(1) */
  move(nodeId: string, newParentId: string): void {
    const node      = this.nodeIndex.get(nodeId);
    const newParent = this.nodeIndex.get(newParentId);
    if (!node || !newParent) throw new Error('Node or new parent not found');
    if (node.parent) node.parent.removeChild(nodeId);
    newParent.addChild(node);
  }

  /** O(subtree size) — remove node and all descendants */
  remove(id: string): void {
    const node = this.nodeIndex.get(id);
    if (!node) return;
    // Remove all descendants from index
    this.collectIds(node).forEach((nid) => this.nodeIndex.delete(nid));
    if (node.parent) node.parent.removeChild(id);
    if (this.root?.id === id) this.root = null;
  }

  toSerializable(): TreeNodeData<T> | null {
    return this.root ? this.root.toSerializable() : null;
  }

  get size(): number { return this.nodeIndex.size; }

  private collectIds(node: TreeNode<T>): string[] {
    const ids = [node.id];
    node.children.forEach((child) => ids.push(...this.collectIds(child)));
    return ids;
  }
}
