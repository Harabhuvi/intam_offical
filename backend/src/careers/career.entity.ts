import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';

export type JobType = 'full-time' | 'part-time' | 'contract' | 'remote';

/**
 * Performance indexes:
 *
 * 1. Composite (status, department):
 *    - Careers page filter by department and open status:
 *      WHERE status = 'active' AND department = 'Engineering'
 *      → O(log n + k) composite index range scan.
 *
 * 2. Single (type):
 *    - Filter by job type (full-time, remote, etc.):
 *      WHERE type = 'remote' → O(log n + k).
 *    - Separate from composite because `type` is filtered independently.
 *
 * Limitation — `requirements` simple-array:
 *    Same constraint as ProductEntity.features.
 */
@Index(['status', 'department'])
@Index(['type'])
@Entity('careers')
export class CareerEntity extends BaseEntity {
  @Column() title: string;

  /** Part of composite index (status, department). */
  @Column() department: string;

  @Column() location: string;

  /** Indexed separately — often filtered alone (e.g. "show remote jobs"). */
  @Column({ type: 'enum', enum: ['full-time','part-time','contract','remote'], default: 'full-time' })
  type: JobType;

  @Column({ type: 'text', nullable: true }) description?: string;

  /**
   * simple-array: no DB-level element index.
   * requirements checks remain O(k) in-memory.
   */
  @Column({ type: 'simple-array', nullable: true }) requirements?: string[];

  @Column({ nullable: true }) salary?: string;
  @Column({ default: false }) isRemote: boolean;

  /**
   * Encapsulation: Domain method controls the open/close lifecycle of a job posting.
   */
  close():  void { this.status = 'closed'; }
  reopen(): void { this.status = 'active'; }

  get isOpen(): boolean { return this.status === 'active'; }
}
