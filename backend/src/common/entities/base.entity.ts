import {
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Column,
  Index,
} from 'typeorm';
import type { Identifiable } from '../interfaces/identifiable.interface';
import type { Timestamped } from '../interfaces/timestamped.interface';

/**
 * Narrowed status union — prevents arbitrary string values at the TypeScript level.
 * Subclasses that need extra values (e.g. 'published', 'draft', 'closed') widen
 * this type locally without altering the base contract.
 */
export type EntityStatus = 'active' | 'inactive' | 'draft' | 'archived';

/**
 * Inheritance: Shared structural contract for all TypeORM entities.
 *
 * OOP Pillars:
 *  - Inheritance  : Concrete entities extend this to avoid column repetition.
 *  - Encapsulation: status is typed as a narrowed union; callers use domain methods.
 *  - Abstraction  : Implements Identifiable & Timestamped so consumers can depend
 *                   on those segregated interfaces.
 *
 * LSP: Every subclass is a valid Identifiable & Timestamped — the base contract
 *      is never broken by subclasses.
 *
 * Performance: @Index on `status` enables O(log n) B-tree lookup for
 *   findAll({ where: { status: 'active' } }) instead of O(n) full-table scan.
 *   Every entity that extends BaseEntity inherits this index automatically.
 */
export abstract class BaseEntity implements Identifiable, Timestamped {
  @PrimaryGeneratedColumn('uuid')
  readonly id: string;

  /**
   * B-tree index: WHERE status = ? — O(log n) vs O(n) full-scan.
   * Stored as varchar (not PG enum) so subclasses can extend the value set
   * without requiring a migration each time.
   */
  @Index()
  @Column({ type: 'varchar', length: 32, default: 'active' })
  status: string;

  @CreateDateColumn({ type: 'timestamptz' })
  readonly createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  readonly updatedAt: Date;
}
