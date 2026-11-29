import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceEntity } from './service.entity';
import { ServicesService } from './services.service';
import { ServicesController } from './services.controller';
import { ServiceIndexService } from './dsa/service-index.service';

/**
 * DSA wiring:
 *  - ServiceIndexService: Sorted Array + lowerBound() for O(log n) binary-search insertion.
 *                         Map<id, ServiceEntity> for O(1) ID lookups.
 *                         Map<slug, id> for O(1) slug routing.
 */
@Module({
  imports: [TypeOrmModule.forFeature([ServiceEntity])],
  providers: [ServicesService, ServiceIndexService],
  controllers: [ServicesController],
  exports: [ServicesService, ServiceIndexService],
})
export class ServicesModule {}
