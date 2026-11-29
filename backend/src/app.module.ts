import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PagesModule } from './pages/pages.module';
import { ServicesModule } from './services/services.module';
import { ProductsModule } from './products/products.module';
import { ProjectsModule } from './projects/projects.module';
import { EnquiriesModule } from './enquiries/enquiries.module';
import { CareersModule } from './careers/careers.module';
import { MediaModule } from './media/media.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AdminModule } from './admin/admin.module';
import { HealthModule } from './health/health.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import appConfig from './config/app.config';

/**
 * AppModule — the composition root.
 *
 * Global Guard Execution Order (defense-in-depth):
 *   1. ThrottlerGuard — rate limiting (100 req/min default; tighter on auth/enquiries)
 *   2. JwtAuthGuard   — JWT authentication (opt-out via @Public())
 *   3. RolesGuard     — RBAC enforcement via @Roles(...) / @Auth(...)
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal:    true,
      load:        [appConfig],
      envFilePath: ['.env', '.env.local'],
    }),
    ThrottlerModule.forRoot([
      { name: 'default', ttl: 60_000, limit: 100 },
    ]),
    DatabaseModule,
    AuthModule,
    UsersModule,
    PagesModule,
    ServicesModule,
    ProductsModule,
    ProjectsModule,
    EnquiriesModule,
    CareersModule,
    MediaModule,
    NotificationsModule,
    AdminModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD,       useClass: ThrottlerGuard },
    { provide: APP_GUARD,       useClass: JwtAuthGuard },
    { provide: APP_GUARD,       useClass: RolesGuard },
    { provide: APP_FILTER,      useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule {}
