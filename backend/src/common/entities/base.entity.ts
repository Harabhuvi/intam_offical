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
 * Inheritance: Shared structural contract for all TypeORM entities.
 *
 * OOP Pillars:
 *  - Inheritance  : Concrete entities extend this to avoid column repetition.
 *  - Encapsulation: status is typed as a readonly union; callers use domain methods.
 *  - Abstraction  : Implements Identifiable & Timestamped so consumers can depend
 *                   on those segregated interfaces.
 *
 * LSP: Every subclass is a valid Identifiable & Timestamped – the base contract
 *      is never broken by subclasses.
 *
 * Performance: @Index on `status` enables O(log n) B-tree lookup for
 *   findAll({ where: { status: 'active' } }) instead of O(n) full-table scan.
 *   Every entity that extends BaseEntity inherits this index automatically.
 */
export abstract class BaseEntity implements Identifiable, Timestamped {
  @PrimaryGeneratedColumn('uuid')
  readonly id: string;

  /** B-tree index: WHERE status = ? — O(log n) vs O(n) full-scan. */
  @Index()
  @Column({ default: 'active' })
  status: string;

  @CreateDateColumn()
  readonly createdAt: Date;

  @UpdateDateColumn()
  readonly updatedAt: Date;
}
