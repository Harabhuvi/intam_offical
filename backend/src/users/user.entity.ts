import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, Index, OneToMany,
} from 'typeorm';
import type { NotificationEntity } from '../notifications/notification.entity';

export type UserRole = 'admin' | 'editor' | 'viewer';

/**
 * Performance index:
 *  - Composite (role, isActive):
 *    - Admin user list filtered by role: WHERE role = 'editor' AND isActive = true
 *      → O(log n + k) composite B-tree scan vs O(n) full table scan.
 *    - Also covers single-column `role` filter (leftmost prefix rule).
 *
 * Note: `email` UNIQUE constraint provides an implicit B-tree index — already
 *   present, covering auth lookups at O(log n).
 *
 * Relationship — notifications:
 *   OneToMany back-reference to NotificationEntity.
 *   Lazy reference (import type) prevents a circular dependency between the
 *   users and notifications modules at module-load time.
 *   The relation is NOT eagerly loaded — consumers must explicitly join when needed.
 */
@Index(['role', 'isActive'])
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column() firstName: string;
  @Column() lastName: string;

  /** UNIQUE → implicit B-tree index; auth lookups are O(log n). */
  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  password: string;

  /** Part of composite index (role, isActive). */
  @Column({ type: 'enum', enum: ['admin', 'editor', 'viewer'], default: 'viewer' })
  role: UserRole;

  @Column({ nullable: true })
  avatar?: string;

  /** Part of composite index (role, isActive). */
  @Column({ default: true })
  isActive: boolean;

  /**
   * Back-reference: a user can have many notifications.
   * Defined here for TypeORM relation consistency; not used directly by
   * UsersService — consumers query via NotificationsService instead.
   * Eager: false — never auto-loaded with the user record.
   */
  @OneToMany(
    'NotificationEntity',
    (n: NotificationEntity) => n.user,
    { eager: false },
  )
  notifications?: NotificationEntity[];

  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt: Date;
}
