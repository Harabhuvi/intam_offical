import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import * as path from 'path';
import * as fs from 'fs/promises';
import type { IStorageProvider, StorageFile, StoredFile } from './storage.interface';

const SAFE_FOLDER_RE = /^[a-zA-Z0-9_-]{1,50}$/;

/**
 * Concrete Strategy: Saves files to the local filesystem.
 * Security:
 *  - Sanitizes `folder` against path traversal (only [a-zA-Z0-9_-] allowed).
 *  - Resolves and verifies target path stays strictly inside uploadDir.
 *  - Uses UUID filenames so original filenames can never overwrite or escape.
 */
@Injectable()
export class LocalStorageProvider implements IStorageProvider {
  readonly providerName = 'local';
  private readonly uploadDir: string;
  private readonly baseUrl: string;

  constructor(private readonly config: ConfigService) {
    this.uploadDir = path.resolve(config.get<string>('app.upload.dir', './uploads'));
    this.baseUrl   = config.get<string>('NEXT_PUBLIC_API_URL', 'http://localhost:4000');
  }

  async save(file: StorageFile, folder = 'general'): Promise<StoredFile> {
    if (!SAFE_FOLDER_RE.test(folder)) {
      throw new BadRequestException('Invalid folder name (alphanumeric, hyphen, underscore only)');
    }

    const ext      = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, '').slice(0, 12);
    const filename = `${randomUUID()}${ext}`;
    const dir      = path.resolve(this.uploadDir, folder);
    const filePath = path.resolve(dir, filename);

    if (!filePath.startsWith(this.uploadDir + path.sep)) {
      throw new BadRequestException('Invalid upload destination');
    }

    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(filePath, file.buffer);

    return {
      filename,
      originalName: file.originalname,
      mimeType:     file.mimetype,
      size:         file.size,
      path:         filePath,
      url:          this.getUrl(`${folder}/${filename}`),
    };
  }

  async delete(filePath: string): Promise<void> {
    try { await fs.unlink(filePath); } catch { /* file already gone */ }
  }

  getUrl(relativePath: string): string {
    return `${this.baseUrl}/uploads/${relativePath}`;
  }
}
