import { Entity, Column, Index } from 'typeorm';
import { PublishableEntity } from '../common/entities/publishable.entity';

/**
 * Composite index (status, sortOrder) serves public service listings:
 *   WHERE status = 'active' ORDER BY "sortOrder" ASC → O(log n + k)
 */
@Index(['status', 'sortOrder'])
@Entity('services')
export class ServiceEntity extends PublishableEntity {
  @Column() name: string;
  @Column({ type: 'text', nullable: true }) description?: string;
  @Column({ nullable: true }) icon?: string;
  @Column({ default: 0, type: 'int' }) sortOrder: number;
}
