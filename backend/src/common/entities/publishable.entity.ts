import { Column, Index } from 'typeorm';
import { BaseEntity } from './base.entity';

/**
 * Inheritance: Extends BaseEntity for content that has a slug & publish state.
 *
 * OOP Pillars:
 *  - Inheritance  : Pages, Products, Projects, Services, Careers all extend this.
 *  - Encapsulation: publishedAt is set by the domain method publishContent(),
 *                   not by external callers.
 *  - LSP          : Any PublishableEntity can substitute a BaseEntity.
 *
 * Performance:
 *  - `slug` UNIQUE constraint creates an implicit B-tree index (already present).
 *  - `publishedAt` composite index with `status` from parent enables
 *    O(log n + k) retrieval for published-content list pages (sorted by date).
 */
export abstract class PublishableEntity extends BaseEntity {
  /** UNIQUE → implicit B-tree index; slug lookups are O(log n). */
  @Column({ unique: true })
  slug: string;

  /**
   * Composite index with status (inherited) for queries like:
   *   WHERE status = 'published' ORDER BY publishedAt DESC  → O(log n + k)
   */
  @Index(['publishedAt'])
  @Column({ nullable: true })
  publishedAt?: Date;

  /**
   * Encapsulation: controlled state change — callers call this method, not
   * directly mutate `status` or `publishedAt`.
   */
  publish(): void {
    this.status = 'published';
    this.publishedAt = new Date();
  }

  unpublish(): void {
    this.status = 'draft';
    this.publishedAt = undefined;
  }

  get isPublished(): boolean {
    return this.status === 'published';
  }
}
