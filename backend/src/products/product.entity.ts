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
 * Limitation — `features` simple-array column:
 *    TypeORM `simple-array` serialises the array as a comma-delimited string in a
 *    single text column. PostgreSQL cannot build a B-tree index on individual array
 *    elements in this representation. Array contains-checks remain O(n) in-memory.
 *    Migration path: convert to a separate `product_features` join table or use
 *    `simple-json` with a GIN index (requires raw migration).
 */
@Index(['status', 'sortOrder'])
@Entity('products')
export class ProductEntity extends PublishableEntity {
  @Column() name: string;
  @Column({ type: 'text', nullable: true }) description?: string;
  @Column({ nullable: true }) shortDescription?: string;

  /**
   * simple-array: stored as comma-delimited string — no DB-level element index possible.
   * In-memory contains checks remain O(k) where k = number of features per product.
   */
  @Column({ type: 'simple-array', nullable: true }) features?: string[];

  @Column({ nullable: true }) imageUrl?: string;

  /** Part of composite index (status, sortOrder). */
  @Column({ default: 0, type: 'int' }) sortOrder: number;
}
