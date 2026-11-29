import { Controller, Get, Inject } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ADMIN_DASHBOARD_SERVICE } from './interfaces/admin-dashboard.interface';
import type { IAdminDashboardService } from './interfaces/admin-dashboard.interface';
import { Auth, ApiCommonErrors } from '../common/decorators';

@ApiTags('Admin')
@ApiCommonErrors()
@Auth('admin')
@Controller('admin')
export class AdminController {
  constructor(
    @Inject(ADMIN_DASHBOARD_SERVICE)
    private readonly dashboardService: IAdminDashboardService,
  ) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get aggregated admin dashboard statistics (admin only)' })
  getStats() {
    return this.dashboardService.getStats();
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Alias for GET /api/v1/admin/stats (admin only)' })
  getDashboard() {
    return this.dashboardService.getStats();
  }
}
