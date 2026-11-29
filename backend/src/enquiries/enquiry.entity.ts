import { Entity, Column, CreateDateColumn, PrimaryGeneratedColumn, Index } from 'typeorm';
import type { Identifiable } from '../common/interfaces/identifiable.interface';

export type EnquiryStatus = 'new' | 'read' | 'replied' | 'archived';

/**
 * Performance indexes:
 *
 * 1. Composite (status, createdAt):
 *    - Admin list: WHERE status = 'new' ORDER BY createdAt DESC → O(log n + k)
 *    - Covers both the filter predicate and the sort key so PostgreSQL can use
 *      an index-range scan rather than a sequential scan + sort.
 *
 * 2. Single (email):
 *    - Duplicate-enquiry detection: WHERE email = ? → O(log n) point lookup.
 *    - Customer history lookups in future CRM integration.
 */
@Index(['status', 'createdAt'])
@Index(['email'])
@Entity('enquiries')
export class EnquiryEntity implements Identifiable {
  @PrimaryGeneratedColumn('uuid') readonly id: string;
  @Column() name: string;

  /** Indexed individually for point lookups, also part of composite above. */
  @Column() email: string;

  @Column({ nullable: true }) phone?: string;
  @Column() subject: string;
  @Column({ type: 'text' }) message: string;
  @Column({ nullable: true }) serviceType?: string;

  /**
   * Part of composite index (status, createdAt).
   * Enum filter + date sort is a common B-tree composite use-case.
   */
  @Column({ type: 'enum', enum: ['new','read','replied','archived'], default: 'new' })
  status: EnquiryStatus;

  @CreateDateColumn() readonly createdAt: Date;

  /** Encapsulation: Status transitions are domain methods, not raw assignments. */
  markRead():    void { this.status = 'read'; }
  markReplied(): void { this.status = 'replied'; }
  archive():     void { this.status = 'archived'; }

  get isNew():      boolean { return this.status === 'new'; }
  get isReplied():  boolean { return this.status === 'replied'; }
}
