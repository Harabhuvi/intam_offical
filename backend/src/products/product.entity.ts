import { Entity, Column, Index } from 'typeorm';
import { PublishableEntity } from '../common/entities/publishable.entity';

/**
 * Inheritance: Extends PublishableEntity (which extends BaseEntity).
 * LSP: ProductEntity is fully substitutable as a PublishableEntity or BaseEntity.
 *
 * Performance index:
 *  - Composite (status, sortOrder):
 *    - Public product listing: WHERE status = 'published' ORDER BY sortOrder ASC
 *      → O(log n + k) index range scan.
 *    - Without this index: O(n) scan + O(n log n) sort on the full products table.
 *
 * features column — jsonb (upgraded from simple-array):
 *  - Stored as a native PostgreSQL jsonb array, NOT as a comma-delimited string.
 *  - Supports GIN indexing for containment queries: WHERE features @> '["React"]'
 *  - Element values may contain commas without corruption.
 *  - Application reads/writes a plain string[] — TypeORM handles serialisation.
 */
@Index(['status', 'sortOrder'])
@Entity('products')
export class ProductEntity extends PublishableEntity {
  @Column() name: string;
  @Column({ type: 'text', nullable: true }) description?: string;
  @Column({ nullable: true }) shortDescription?: string;

  /**
   * jsonb array — replaces simple-array CSV representation.
   * GIN index can be added per migration:
   *   CREATE INDEX CONCURRENTLY idx_products_features_gin
   *     ON products USING gin (features jsonb_path_ops);
   */
  @Column({ type: 'jsonb', nullable: true, default: null })
  features?: string[];

  @Column({ nullable: true }) imageUrl?: string;

  /** Part of composite index (status, sortOrder). */
  @Column({ default: 0, type: 'int' }) sortOrder: number;
}
