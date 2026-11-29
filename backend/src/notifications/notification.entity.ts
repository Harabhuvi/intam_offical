import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';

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
 */
@Index(['userId', 'isRead', 'createdAt'])
@Index(['createdAt'])
@Entity('notifications')
export class NotificationEntity extends BaseEntity {
  @Column() title: string;
  @Column({ type: 'text' }) body: string;
  @Column({ type: 'enum', enum: ['info','warning','success','error'], default: 'info' })
  type: NotificationType;

  /** Part of composite index (userId, isRead, createdAt). */
  @Column({ nullable: true }) userId?: string;

  /** Part of composite index — avoids filtering unread in memory. */
  @Column({ default: false }) isRead: boolean;

  /** Encapsulation: State transition is a domain method. */
  markRead(): void { this.isRead = true; }
}
