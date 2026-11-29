import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Tree, type TreeNodeData } from '../../common/dsa/tree';
import { CommandStack, type Command } from '../../common/dsa/command-stack';
import type { PageEntity } from '../page.entity';

/**
 * PageTreeService — N-ary Tree for CMS page hierarchy + CommandStack for undo.
 *
 * DSA:
 *   findById()    : O(1) — tree's nodeIndex Map
 *   addPage()     : O(1) amortised
 *   movePage()    : O(1)
 *   getSubtree()  : O(subtree size)
 *   getBreadcrumb(): O(depth)
 *   undo/redo     : O(1) + cost of execute/undo
 *
 * Why Tree over flat Array:
 *   - Parent → children navigation with Array.filter() = O(n) per level.
 *   - Tree with nodeIndex Map gives O(1) find + O(children) sibling listing.
 *   - Breadcrumb (ancestor path) = O(depth), not O(n) traversal.
 *
 * CMS use case:
 *   Home
 *     ├─ About
 *     │   └─ Team
 *     ├─ Services
 *     │   ├─ Web Dev
 *     │   └─ AI Solutions
 *     └─ Blog
 *         └─ Post A
 */

export interface PageTreeNode {
  id:    string;
  title: string;
  slug:  string;
  status: string;
  sortOrder: number;
}

@Injectable()
export class PageTreeService {
  private readonly logger       = new Logger(PageTreeService.name);
  private readonly tree         = new Tree<PageTreeNode>();
  private readonly commandStack = new CommandStack<void>(30);

  private readonly ROOT_ID = '__root__';

  constructor() {
    this.tree.setRoot(this.ROOT_ID, {
      id: this.ROOT_ID, title: 'Root', slug: '', status: 'active', sortOrder: 0,
    });
  }

  /** O(1) amortised — seed from DB on startup */
  loadPage(page: PageEntity, parentId?: string): void {
    const data: PageTreeNode = {
      id: page.id, title: page.title, slug: page.slug,
      status: page.status, sortOrder: 0,
    };
    const pid = parentId ?? this.ROOT_ID;
    try {
      this.tree.addNode(pid, page.id, data);
    } catch {
      // already loaded — update data
      const node = this.tree.findById(page.id);
      if (node) node.data = data;
    }
  }

  /** O(1) — with undo support */
  async addPage(page: PageEntity, parentId?: string): Promise<void> {
    const pid = parentId ?? this.ROOT_ID;
    const command: Command<void> = {
      description: `Add page "${page.title}"`,
      execute: () => { this.loadPage(page, pid); },
      undo:    () => { this.tree.remove(page.id); },
    };
    await this.commandStack.execute(command);
  }

  /** O(1) */
  movePage(pageId: string, newParentId: string): void {
    const target = newParentId === 'root' ? this.ROOT_ID : newParentId;
    this.tree.move(pageId, target);
  }

  /** O(1) */
  findPage(id: string): PageTreeNode | undefined {
    return this.tree.findById(id)?.data;
  }

  /** O(depth) — returns ordered ancestor chain */
  getBreadcrumb(id: string): PageTreeNode[] {
    return this.tree.pathTo(id).map((n) => n.data);
  }

  /** O(subtree) — returns sub-tree rooted at id */
  getSubtree(id: string): TreeNodeData<PageTreeNode> | null {
    const node = this.tree.findById(id);
    return node ? node.toSerializable() : null;
  }

  /** O(n) — full site map */
  getSiteMap(): TreeNodeData<PageTreeNode> | null {
    return this.tree.toSerializable();
  }

  /** O(children) — ordered siblings */
  getChildren(parentId?: string): PageTreeNode[] {
    const pid  = parentId ?? this.ROOT_ID;
    const node = this.tree.findById(pid);
    if (!node) return [];
    return [...node.children.values()]
      .map((c) => c.data)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async undo(): Promise<void> { await this.commandStack.undo(); }
  async redo(): Promise<void> { await this.commandStack.redo(); }
  get canUndo(): boolean { return this.commandStack.canUndo; }
  get canRedo(): boolean { return this.commandStack.canRedo; }
  get treeSize(): number { return this.tree.size; }
}
