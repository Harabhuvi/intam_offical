import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '../../users/user.entity';
import { METADATA_KEYS } from '../constants/app.constants';

export const ROLES_KEY = METADATA_KEYS.ROLES;

/**
 * Restrict a route (or controller) to the given roles.
 * An empty list means "any authenticated user" and overrides a class-level restriction.
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
