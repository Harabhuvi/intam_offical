import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MediaEntity, MediaType } from './media.entity';
import { STORAGE_PROVIDER } from './storage/storage.interface';
import type { IStorageProvider, StorageFile } from './storage/storage.interface';
import type { PaginatedResult, ListOptions } from '../common/interfaces';
import { buildWhere, resolveOrder, resolvePaging } from '../common/utils/list-query.util';

export interface MediaListOptions extends ListOptions {
  folder?: string;
  mediaType?: MediaType;
}

const ALLOWED_MIMES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml',
  'application/pdf', 'video/mp4', 'video/webm',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

@Injectable()
export class MediaService {
  private static readonly SORTABLE = ['createdAt', 'size', 'originalName', 'folder', 'mediaType'] as const;

  constructor(
    @InjectRepository(MediaEntity)
    private readonly repo: Repository<MediaEntity>,
    @Inject(STORAGE_PROVIDER)
    private readonly storage: IStorageProvider,
  ) {}

  async upload(file: StorageFile | undefined, folder = 'general'): Promise<MediaEntity> {
    if (!file) throw new BadRequestException('File is required');
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new BadRequestException(`File exceeds maximum allowed size (${MAX_UPLOAD_BYTES / 1024 / 1024} MB)`);
    }
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      throw new BadRequestException(`Unsupported file type: ${file.mimetype}`);
    }

    const stored = await this.storage.save(file, folder);
    const entity = this.repo.create({
      filename:     stored.filename,
      originalName: stored.originalName,
      mimeType:     stored.mimeType,
      size:         stored.size,
      path:         stored.path,
      url:          stored.url,
      folder,
      mediaType:    MediaEntity.resolveMediaType(stored.mimeType),
    });
    return this.repo.save(entity);
  }

  /** Uses composite index (folder, mediaType) or (createdAt) → O(log n + k). */
  async findAll(options?: MediaListOptions): Promise<PaginatedResult<MediaEntity>> {
    const { page, limit, skip } = resolvePaging(options, 20, 100);
    const where = buildWhere<MediaEntity>(
      {
        ...(options?.folder ? { folder: options.folder } : {}),
        ...(options?.mediaType ? { mediaType: options.mediaType } : {}),
      },
      ['originalName', 'filename'],
      options?.search,
    );
    const hasWhere = Array.isArray(where) ? where.length > 0 : Object.keys(where).length > 0;
    const order    = options?.sortBy
      ? resolveOrder<MediaEntity>(options, MediaService.SORTABLE, { createdAt: 'DESC' })
      : { createdAt: 'DESC' as const };

    /**
     * Column projection — exclude `path` (internal filesystem/GCS path, not for API consumers).
     * BEFORE: SELECT * — exposes `path` (internal storage path) in the API response.
     * AFTER:  Only public-facing fields returned in list; use findById() to load full record.
     */
    const [data, total] = await this.repo.findAndCount({
      select: ['id', 'filename', 'originalName', 'mimeType', 'size', 'url', 'folder', 'mediaType', 'status', 'createdAt'],
      ...(hasWhere ? { where } : {}),
      order,
      skip,
      take: limit,
    });
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string): Promise<MediaEntity> {
    const item = await this.repo.findOneBy({ id });
    if (!item) throw new NotFoundException('Media not found');
    return item;
  }

  async remove(id: string): Promise<void> {
    const item = await this.findById(id);
    await this.storage.delete(item.path);
    await this.repo.remove(item);
  }
}
