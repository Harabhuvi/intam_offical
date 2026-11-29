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
 * 3. Composite (status, createdAt DESC):
 *    - findOpen(): WHERE status = 'active' ORDER BY createdAt DESC LIMIT 100
 *    - Without this index, PostgreSQL uses (status, department) for the filter
 *      then adds a Sort node for createdAt — wasting memory for large active sets.
 *    - With this index, the planner can use an Index Scan and return pre-sorted
 *      rows without a separate Sort node: O(log n + k), no additional sort step.
 *
 * requirements column — jsonb (upgraded from simple-array):
 *  - Requirement strings often contain commas (e.g. "5+ years Node.js, NestJS").
 *    simple-array would corrupt such values on round-trip.
 *  - Supports GIN containment queries if skill-matching is added later.
 */
@Index(['status', 'department'])
@Index(['type'])
@Index(['status', 'createdAt'])
@Entity('careers')
export class CareerEntity extends BaseEntity {
  @Column() title: string;

  /** Part of composite index (status, department). */
  @Column({ nullable: true }) department?: string;

  @Column({ nullable: true }) location?: string;

  /** Indexed separately — often filtered alone (e.g. "show remote jobs"). */
  @Column({
    type: 'enum',
    enum: ['full-time', 'part-time', 'contract', 'remote'],
    default: 'full-time',
  })
  type: JobType;

  @Column({ type: 'text', nullable: true }) description?: string;

  /**
   * jsonb array — replaces simple-array CSV representation.
   * Requirements may contain commas; jsonb avoids corruption.
   * GIN index can be added per migration for skill-matching queries.
   */
  @Column({ type: 'jsonb', nullable: true, default: null })
  requirements?: string[];

  @Column({ nullable: true }) salary?: string;
  @Column({ default: false }) isRemote: boolean;

  /**
   * Encapsulation: Domain method controls the open/close lifecycle of a job posting.
   */
  close():  void { this.status = 'closed'; }
  reopen(): void { this.status = 'active'; }

  get isOpen(): boolean { return this.status === 'active'; }
}
