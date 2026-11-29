import { Entity, Column, Index } from 'typeorm';
import { PublishableEntity } from '../common/entities/publishable.entity';

/**
 * Composite index (status, publishedAt) serves published CMS/blog listings:
 *   WHERE status = 'published' ORDER BY "publishedAt" DESC → O(log n + k)
 */
@Index(['status', 'publishedAt'])
@Entity('pages')
export class PageEntity extends PublishableEntity {
  @Column() title: string;
  @Column({ type: 'text', nullable: true }) content?: string;
  @Column({ nullable: true }) metaTitle?: string;
  @Column({ type: 'text', nullable: true }) metaDescription?: string;
}
