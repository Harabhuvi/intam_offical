import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CareerEntity } from './career.entity';
import { CareersService } from './careers.service';
import { CareersController } from './careers.controller';
import { ApplicationQueueService } from './dsa/application-queue.service';

/**
 * DSA wiring:
 *  - ApplicationQueueService: CircularQueue for O(1) FIFO application processing.
 *                             Map<email, Set<careerId>> for duplicate application prevention.
 *                             Map<careerId, Application[]> for per-job HR review listing.
 *                             mergeSort on drain for time-ordered HR review output.
 */
@Module({
  imports: [TypeOrmModule.forFeature([CareerEntity])],
  providers: [CareersService, ApplicationQueueService],
  controllers: [CareersController],
  exports: [CareersService, ApplicationQueueService],
})
export class CareersModule {}
