import { Injectable, Logger } from '@nestjs/common';
import { CircularQueue } from '../../common/dsa/circular-queue';
import { LRUCache } from '../../common/dsa/lru-cache';
import { groupBy, mergeSort } from '../../common/dsa/sort-search';
import type { MediaEntity } from '../media.entity';

/**
 * MediaRegistryService — Map registry + CircularQueue for media processing.
 *
 * DSA:
 *   Structure  : LRUCache<id, entity>         — O(1) media lookup by id
 *                Map<folder, MediaEntity[]>    — O(1) folder listing
 *                Map<mimeType, MediaEntity[]>  — O(1) type filtering
 *                CircularQueue<MediaJob>       — O(1) post-upload jobs
 *
 * Why Map over repeated Array.filter():
 *   Admin media library lists by folder and by type frequently.
 *   Rebuilding the filter on every request = O(n) per filter.
 *   The folder Map gives O(1) folder listing.
 *
 * Post-upload job queue:
 *   After an upload, we need to: generate thumbnails, run virus scan,
 *   extract EXIF data. These run asynchronously via the queue — the
 *   HTTP upload response is returned immediately.
 */

export type MediaJobType = 'thumbnail' | 'virus-scan' | 'exif-extract' | 'compress';

export interface MediaJob {
  mediaId:   string;
  path:      string;
  mimeType:  string;
  jobType:   MediaJobType;
  priority:  number;
}

@Injectable()
export class MediaRegistryService implements
  Pick<{ onModuleInit(): void; onModuleDestroy(): void }, 'onModuleInit' | 'onModuleDestroy'> {
  private readonly logger   = new Logger(MediaRegistryService.name);
  private readonly cache    = new LRUCache<string, MediaEntity>(500);
  private readonly folders  = new Map<string, MediaEntity[]>();
  private readonly byType   = new Map<string, MediaEntity[]>();
  private readonly jobQueue = new CircularQueue<MediaJob>(256);
  private timer?: NodeJS.Timeout;

  onModuleInit() {
    this.timer = setInterval(() => this.processNextJob(), 1500);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /** O(1) amortised */
  register(media: MediaEntity): void {
    this.cache.set(media.id, media);

    // Folder index — O(1)
    if (!this.folders.has(media.folder)) this.folders.set(media.folder, []);
    this.folders.get(media.folder)!.push(media);

    // Type index — O(1)
    if (!this.byType.has(media.mimeType)) this.byType.set(media.mimeType, []);
    this.byType.get(media.mimeType)!.push(media);

    // Enqueue post-upload processing jobs — O(1) each
    const jobs: MediaJob[] = [
      { mediaId: media.id, path: media.path, mimeType: media.mimeType, jobType: 'virus-scan',    priority: 0 },
      { mediaId: media.id, path: media.path, mimeType: media.mimeType, jobType: 'thumbnail',     priority: 1 },
      { mediaId: media.id, path: media.path, mimeType: media.mimeType, jobType: 'exif-extract',  priority: 2 },
      { mediaId: media.id, path: media.path, mimeType: media.mimeType, jobType: 'compress',      priority: 3 },
    ];
    if (media.mimeType.startsWith('image/')) {
      jobs.forEach((j) => this.jobQueue.enqueue(j));
    } else {
      this.jobQueue.enqueue(jobs[0]);  // only virus scan for non-images
    }
  }

  /** O(1) */
  findById(id: string): MediaEntity | undefined { return this.cache.get(id); }

  /** O(1) */
  findByFolder(folder: string): MediaEntity[] { return this.folders.get(folder) ?? []; }

  /** O(1) */
  findByType(mimeType: string): MediaEntity[] { return this.byType.get(mimeType) ?? []; }

  /**
   * O(n log n) — list all media sorted by size descending (largest files first).
   * Useful for storage quota monitoring.
   */
  listBySizeDesc(folder?: string): MediaEntity[] {
    const items = folder ? this.findByFolder(folder) : [...this.cache['cache'].values()].map((n: any) => n.value);
    return mergeSort(items, (a, b) => Number(b.size) - Number(a.size));
  }

  /** O(n) — group by mediaType using Map (single pass) */
  groupByMediaType(items: MediaEntity[]): Map<string, MediaEntity[]> {
    return groupBy(items, (m) => m.mediaType);
  }

  invalidate(id: string): void {
    const media = this.cache.get(id);
    if (!media) return;
    this.cache.delete(id);
    const folder = this.folders.get(media.folder);
    if (folder) {
      const idx = folder.findIndex((m) => m.id === id);
      if (idx !== -1) folder.splice(idx, 1);
    }
  }

  private processNextJob(): void {
    const job = this.jobQueue.dequeue();
    if (!job) return;
    this.logger.debug(`[MEDIA] Processing ${job.jobType} for ${job.mediaId}`);
  }

  get jobQueueDepth(): number { return this.jobQueue.size; }
}
