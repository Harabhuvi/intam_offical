import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
  MemoryHealthIndicator,
  DiskHealthIndicator,
} from '@nestjs/terminus';
import { Public } from '../common/decorators/public.decorator';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

/**
 * HealthController — provides liveness and readiness probes for Cloud Run.
 *
 * Cloud Run health check configuration:
 *   Liveness  → GET /health/live   (is the process alive?)
 *   Readiness → GET /health/ready  (can it accept traffic? includes DB check)
 *   Full      → GET /health        (all indicators, for dashboards)
 *
 * All endpoints are @Public() — no JWT required.
 * Never expose sensitive DB details in the health response.
 */
@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db:     TypeOrmHealthIndicator,
    private readonly memory: MemoryHealthIndicator,
    private readonly disk:   DiskHealthIndicator,
  ) {}

  /**
   * Full health check — all indicators.
   * Use for internal dashboards. Not suitable as Cloud Run health probe
   * (disk check can be slow).
   */
  @Get()
  @Public()
  @HealthCheck()
  @ApiOperation({ summary: 'Full health check (app + DB + memory + disk)' })
  check() {
    return this.health.check([
      () => this.db.pingCheck('database', { timeout: 3000 }),
      () => this.memory.checkHeap('memory_heap', 300 * 1024 * 1024),   // 300 MB
      () => this.memory.checkRSS('memory_rss',   512 * 1024 * 1024),   // 512 MB
      () => this.disk.checkStorage('disk', { thresholdPercent: 0.9, path: '/' }),
    ]);
  }

  /**
   * Liveness probe — only checks that the Node.js process is alive.
   * No DB check: a temporary DB outage must NOT restart the container.
   * Configure as Cloud Run liveness probe: GET /api/v1/health/live
   */
  @Get('live')
  @Public()
  @HealthCheck()
  @ApiOperation({ summary: 'Liveness probe — process alive (no DB check)' })
  live() {
    return this.health.check([
      () => this.memory.checkHeap('memory_heap', 300 * 1024 * 1024),
    ]);
  }

  /**
   * Readiness probe — checks DB connectivity.
   * Container is marked NOT READY if DB is unreachable, stopping traffic routing.
   * Configure as Cloud Run startup/readiness probe: GET /api/v1/health/ready
   */
  @Get('ready')
  @Public()
  @HealthCheck()
  @ApiOperation({ summary: 'Readiness probe — DB connectivity check' })
  ready() {
    return this.health.check([
      () => this.db.pingCheck('database', { timeout: 3000 }),
    ]);
  }
}
