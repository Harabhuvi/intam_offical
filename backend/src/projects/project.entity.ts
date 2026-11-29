import { Entity, Column, Index } from 'typeorm';
import { PublishableEntity } from '../common/entities/publishable.entity';

/**
 * Performance index:
 *  - Composite (status, isFeatured):
 *    - Homepage featured projects: WHERE status = 'published' AND isFeatured = true
 *      → O(log n + k) point lookup on composite index vs O(n) scan.
 *    - Very selective: typically only a handful of featured projects exist, so the
 *      index returns k << n rows — highly efficient.
 *
 * Limitation — `technologies` simple-array:
 *    Same constraint as ProductEntity.features — cannot add DB index on individual
 *    technology strings. Use GIN index on a jsonb column for element-level indexing.
 */
@Index(['status', 'isFeatured'])
@Entity('projects')
export class ProjectEntity extends PublishableEntity {
  @Column() title: string;
  @Column({ nullable: true }) client?: string;
  @Column({ type: 'text', nullable: true }) description?: string;

  /**
   * simple-array: no DB-level element index.
   * Technologies filter must be done in-memory or via LIKE/ANY on the serialised string.
   */
  @Column({ type: 'simple-array', nullable: true }) technologies?: string[];

  @Column({ nullable: true }) imageUrl?: string;
  @Column({ nullable: true }) startDate?: string;
  @Column({ nullable: true }) endDate?: string;

  /** Part of composite index (status, isFeatured). */
  @Column({ default: false }) isFeatured: boolean;
}
