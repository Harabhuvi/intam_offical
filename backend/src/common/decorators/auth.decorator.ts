import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse,
  ApiBadRequestResponse, ApiNotFoundResponse, ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import type { UserRole } from '../../users/user.entity';
import { Roles } from './roles.decorator';

/**
 * Auth(...roles) — one decorator for "authenticated, optionally role-restricted".
 *
 * Authentication itself is enforced by the GLOBAL JwtAuthGuard (see AppModule),
 * so this only (a) sets role metadata read by the global RolesGuard and
 * (b) documents the security requirement + 401/403 in Swagger.
 *
 *   @Auth()                  any authenticated user
 *   @Auth('admin')           admins only
 *   @Auth('admin','editor')  content staff
 */
export const Auth = (...roles: UserRole[]) =>
  applyDecorators(
    ApiBearerAuth(),
    Roles(...roles),
    ApiUnauthorizedResponse({ description: 'Missing, invalid or revoked access token' }),
    ...(roles.length
      ? [ApiForbiddenResponse({ description: `Requires role: ${roles.join(' or ')}` })]
      : []),
  );

/** Documents the error envelope every endpoint can return (class-level). */
export const ApiCommonErrors = () =>
  applyDecorators(
    ApiBadRequestResponse({ description: 'Validation failed — message is a string[] of violations' }),
    ApiNotFoundResponse({ description: 'Resource not found' }),
    ApiTooManyRequestsResponse({ description: 'Rate limit exceeded (see Retry-After header)' }),
  );
