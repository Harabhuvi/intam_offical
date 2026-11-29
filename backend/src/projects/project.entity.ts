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
 * technologies column — jsonb (upgraded from simple-array):
 *  - Supports GIN containment queries: WHERE technologies @> '["React"]'
 *  - No corruption risk from technology names that contain commas.
 *
 * startDate / endDate — changed from varchar to timestamptz:
 *  - Enables date-range queries and proper ordering.
 *  - Add B-tree index via migration if timeline filtering becomes a feature.
 */
@Index(['status', 'isFeatured'])
@Entity('projects')
export class ProjectEntity extends PublishableEntity {
  @Column() title: string;
  @Column({ nullable: true }) client?: string;
  @Column({ type: 'text', nullable: true }) description?: string;

  /**
   * jsonb array — replaces simple-array CSV representation.
   * GIN index can be added per migration:
   *   CREATE INDEX CONCURRENTLY idx_projects_technologies_gin
   *     ON projects USING gin (technologies jsonb_path_ops);
   */
  @Column({ type: 'jsonb', nullable: true, default: null })
  technologies?: string[];

  @Column({ nullable: true }) imageUrl?: string;

  /**
   * Proper date columns — previously stored as varchar strings.
   * timestamptz stores UTC with timezone awareness.
   * Nullable: projects may not have fixed dates at creation time.
   */
  @Column({ type: 'timestamptz', nullable: true }) startDate?: Date;
  @Column({ type: 'timestamptz', nullable: true }) endDate?: Date;

  /** Part of composite index (status, isFeatured). */
  @Column({ default: false }) isFeatured: boolean;
}
