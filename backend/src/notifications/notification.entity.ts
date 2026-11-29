import { Entity, Column, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';
import { User } from '../users/user.entity';

export type NotificationType = 'info' | 'warning' | 'success' | 'error';

/**
 * Performance indexes:
 *
 * 1. Composite (userId, isRead, createdAt):
 *    - findByUser(userId) filtered to unread: WHERE userId = ? AND isRead = false
 *      ORDER BY createdAt DESC → O(log n + k) instead of O(n) full-table scan.
 *    - The compound index covers the WHERE clause, the sort, and partially the SELECT
 *      (index-only scan for the index columns).
 *
 * 2. Single (createdAt):
 *    - Admin list sorted by date with no user filter: ORDER BY createdAt DESC → O(log n + k).
 *
 * Relationship — notifications.userId:
 *   Previously a loose varchar string; now a nullable FK to users.id.
 *   onDelete: 'SET NULL' — if the user is deleted their notifications are retained
 *   but userId becomes NULL (audit-safe; avoids accidental cascade delete of history).
 *   The relation is optional (nullable: true) so system-wide broadcast notifications
 *   (no specific user) continue to be supported.
 */
@Index(['userId', 'isRead', 'createdAt'])
@Index(['createdAt'])
@Entity('notifications')
export class NotificationEntity extends BaseEntity {
  @Column() title: string;
  @Column({ type: 'text' }) body: string;

  @Column({
    type: 'enum',
    enum: ['info', 'warning', 'success', 'error'],
    default: 'info',
  })
  type: NotificationType;

  /**
   * FK column — stores the referenced user UUID.
   * Part of composite index (userId, isRead, createdAt).
   * Nullable: broadcast notifications have no specific recipient.
   */
  @Column({ type: 'uuid', nullable: true, name: 'userId' })
  userId?: string;

  /**
   * Relationship: ManyToOne → User.
   * onDelete: 'SET NULL' — user deletion nullifies userId rather than
   * cascading a delete of all their notifications.
   * Eager loading is OFF (default) to avoid N+1 queries on listing endpoints.
   */
  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true, eager: false })
  @JoinColumn({ name: 'userId' })
  user?: User;

  /** Part of composite index — avoids filtering unread in memory. */
  @Column({ default: false }) isRead: boolean;

  /** Encapsulation: State transition is a domain method. */
  markRead(): void { this.isRead = true; }
}
