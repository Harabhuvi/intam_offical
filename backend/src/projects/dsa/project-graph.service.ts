import { Injectable, BadRequestException } from '@nestjs/common';
import { DirectedGraph } from '../../common/dsa/graph';
import { LRUCache } from '../../common/dsa/lru-cache';
import { mergeSort } from '../../common/dsa/sort-search';
import type { ProjectEntity } from '../project.entity';

/**
 * ProjectGraphService — Directed Graph for project/service dependencies.
 *
 * DSA:
 *   addDependency()    : O(1)
 *   getDependencies()  : O(1)
 *   getAllDependents()  : O(V + E)
 *   hasCycle()         : O(V + E)
 *   buildOrder()       : O(V + E) — topological sort (Kahn's algorithm)
 *   bfsPath()          : O(V + E)
 *
 * Real use case in INTAM:
 *   - "Project Website Redesign" depends on "Service: UI/UX Design" and "Service: Dev"
 *   - "Service: Dev" depends on "Service: Backend API"
 *   - Topological sort gives the correct build/delivery order
 *   - Cycle detection prevents circular dependency entry (e.g., A → B → A)
 *
 * Why Graph over flat Array:
 *   Tracking dependencies with arrays means O(n) scans to find all dependents
 *   and O(n²) for cycle detection. The adjacency Map gives O(V + E) for all
 *   graph algorithms.
 */

export interface ProjectNode {
  id:    string;
  title: string;
  type:  'project' | 'service';
}

@Injectable()
export class ProjectGraphService {
  private readonly graph = new DirectedGraph<ProjectNode>();
  private readonly index = new LRUCache<string, ProjectEntity>(300);

  /** O(1) */
  registerProject(project: ProjectEntity): void {
    this.index.set(project.id, project);
    if (!this.graph['nodes'].has(project.id)) {
      this.graph.addNode(project.id, {
        id:    project.id,
        title: project.title,
        type:  'project',
      });
    }
  }

  /**
   * O(1) — add a "depends on" edge.
   * @throws BadRequestException if adding this edge would create a cycle.
   */
  addDependency(fromId: string, toId: string, label?: string): void {
    this.graph.addEdge(fromId, toId, 1, label);
    if (this.graph.hasCycle()) {
      this.graph.removeEdge(fromId, toId);
      throw new BadRequestException(
        `Adding dependency ${fromId} → ${toId} would create a circular dependency`,
      );
    }
  }

  removeDependency(fromId: string, toId: string): void {
    this.graph.removeEdge(fromId, toId);
  }

  /** O(1) — direct dependencies of a project */
  getDependencies(projectId: string) {
    return this.graph.getNeighbours(projectId);
  }

  /** O(V + E) — all projects that (transitively) depend on this one */
  getAllDependents(projectId: string): Set<string> {
    return this.graph.reachableFrom(projectId);
  }

  /** O(V + E) — topological sort for delivery order planning */
  buildOrder(): string[] {
    const sorted = this.graph.topologicalSort();
    if (sorted.length === 0 && this.graph.nodeCount > 0) {
      throw new BadRequestException('Circular dependency detected in project graph');
    }
    return sorted;
  }

  /** O(V + E) — find shortest dependency path between two projects */
  dependencyPath(fromId: string, toId: string): string[] {
    return this.graph.bfsPath(fromId, toId);
  }

  /** O(1) */
  findById(id: string): ProjectEntity | undefined {
    return this.index.get(id);
  }

  /**
   * O(n log n) — projects sorted by dependency count (most-depended-on first).
   * Useful for admin dashboard: surfaces the most critical projects.
   */
  rankByDependents(projects: ProjectEntity[]): ProjectEntity[] {
    return mergeSort(projects, (a, b) => {
      const aCount = this.graph.getNeighbours(a.id).length;
      const bCount = this.graph.getNeighbours(b.id).length;
      return bCount - aCount;  // descending
    });
  }

  toJSON() { return this.graph.toJSON(); }
}
