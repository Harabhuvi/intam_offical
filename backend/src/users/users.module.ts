import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { USERS_SERVICE } from './interfaces/users-service.interface';
import { UserCacheService } from './dsa/user-cache.service';
import { RolePermissionService } from './dsa/role-permission.service';

/**
 * DSA wiring:
 *  - UserCacheService:      LRUCache<userId, User> (500 slots) + email secondary index Map.
 *                           Avoids repeat DB reads for frequently accessed users.
 *  - RolePermissionService: Map<Role, Set<Permission>> for O(1) permission checks.
 */
@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [
    UsersService,
    { provide: USERS_SERVICE, useClass: UsersService },
    UserCacheService,
    RolePermissionService,
  ],
  controllers: [UsersController],
  exports: [UsersService, USERS_SERVICE, UserCacheService, RolePermissionService],
})
export class UsersModule {}
