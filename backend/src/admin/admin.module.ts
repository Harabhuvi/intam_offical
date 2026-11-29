import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { ProductEntity } from '../products/product.entity';
import { ProjectEntity } from '../projects/project.entity';
import { ServiceEntity } from '../services/service.entity';
import { EnquiryEntity } from '../enquiries/enquiry.entity';
import { CareerEntity } from '../careers/career.entity';
import { PageEntity } from '../pages/page.entity';
import { MediaEntity } from '../media/media.entity';
import { NotificationEntity } from '../notifications/notification.entity';
import { AdminDashboardService } from './admin-dashboard.service';
import { AdminController } from './admin.controller';
import { ADMIN_DASHBOARD_SERVICE } from './interfaces/admin-dashboard.interface';
import { StatsAggregatorService } from './dsa/stats-aggregator.service';

/**
 * DSA wiring:
 *  - StatsAggregatorService: groupBy + countBy O(n) stat aggregation.
 *                            Map<id, Entity> cross-module index for O(1) lookups.
 *                            Set<userId> for unique active-user counting.
 *                            multiSort for multi-column dashboard table sort.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      User, ProductEntity, ProjectEntity, ServiceEntity, EnquiryEntity,
      CareerEntity, PageEntity, MediaEntity, NotificationEntity,
    ]),
  ],
  providers: [
    AdminDashboardService,
    { provide: ADMIN_DASHBOARD_SERVICE, useClass: AdminDashboardService },
    StatsAggregatorService,
  ],
  controllers: [AdminController],
  exports: [StatsAggregatorService],
})
export class AdminModule {}
