import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';

export { ROLES_KEY };

/**
 * Global role-based authorisation (registered via APP_GUARD, after JwtAuthGuard).
 *
 *  - @Public()      → allowed (no user to check)
 *  - no/empty roles → any authenticated user
 *  - roles listed   → user.role must match (deny-by-default if user is missing)
 *
 * Complexity: O(r) with r = roles on the route (≤ 3) — negligible.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];

    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) return true;

    const required = this.reflector.getAllAndOverride<string[] | undefined>(ROLES_KEY, targets);
    if (!required || required.length === 0) return true;

    const { user } = context.switchToHttp().getRequest();
    return !!user?.role && required.includes(user.role);
  }
}
