import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '../common/entities/base.entity';

export type MediaType = 'image' | 'document' | 'video' | 'other';

/**
 * Performance indexes:
 *
 * 1. Composite (folder, mediaType):
 *    - Media browser: WHERE folder = 'uploads' AND mediaType = 'image'
 *      → O(log n + k) instead of O(n) with full-scan + in-memory filter.
 *    - Most media API calls filter by folder AND type simultaneously.
 *
 * 2. Single (createdAt):
 *    - Admin media list sorted by upload date: ORDER BY createdAt DESC
 *      → O(log n + k) index-range scan rather than O(n log n) sort on full table.
 */
@Index(['folder', 'mediaType'])
@Index(['createdAt'])
@Entity('media')
export class MediaEntity extends BaseEntity {
  @Column() filename: string;
  @Column() originalName: string;
  @Column() mimeType: string;
  @Column({ type: 'bigint' }) size: number;
  @Column() path: string;
  @Column() url: string;

  /** Part of composite index (folder, mediaType). */
  @Column({ default: 'general' }) folder: string;

  /** Part of composite index (folder, mediaType). */
  @Column({ type: 'enum', enum: ['image','document','video','other'], default: 'other' })
  mediaType: MediaType;

  /**
   * Encapsulation: Computed accessor hides MIME detection logic from consumers.
   */
  static resolveMediaType(mimeType: string): MediaType {
    if (mimeType.startsWith('image/'))  return 'image';
    if (mimeType.startsWith('video/'))  return 'video';
    if (mimeType === 'application/pdf'
      || mimeType.startsWith('application/msword')
      || mimeType.includes('officedocument')) return 'document';
    return 'other';
  }
}
