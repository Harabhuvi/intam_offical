import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaEntity } from './media.entity';
import { MediaService } from './media.service';
import { MediaController } from './media.controller';
import { LocalStorageProvider } from '../common/storage/local-storage.provider';
import { STORAGE_PROVIDER } from '../common/storage/storage.interface';
import { MediaRegistryService } from './dsa/media-registry.service';

/**
 * DIP wiring: bind STORAGE_PROVIDER → LocalStorageProvider.
 * To use S3: replace useClass with S3StorageProvider. MediaService never changes.
 *
 * DSA wiring:
 *  - MediaRegistryService: LRUCache for hot assets + Map<folder, Set<id>> folder index
 *                          + Map<mimeType, id[]> for type-filter + CircularQueue for
 *                          post-upload jobs (thumbnail gen, virus scan).
 */
@Module({
  imports: [TypeOrmModule.forFeature([MediaEntity])],
  providers: [
    MediaService,
    { provide: STORAGE_PROVIDER, useClass: LocalStorageProvider },
    MediaRegistryService,
  ],
  controllers: [MediaController],
  exports: [MediaService, MediaRegistryService],
})
export class MediaModule {}
