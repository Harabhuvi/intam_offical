import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, Index,
} from 'typeorm';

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

  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
