import { ForbiddenException } from '@nestjs/common';
import { UserCacheService } from '../user-cache.service';
import { RolePermissionService } from '../role-permission.service';

describe('UserCacheService', () => {
  const user = {
    id: 'u1',
    email: 'admin@intam.in',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    isActive: true,
  } as any;

  it('stores, retrieves by id/email, invalidates one, and clears all entries', () => {
    const cache = new UserCacheService();
    cache.set(user);
    expect(cache.hitCount).toBe(1);
    expect(cache.get('u1')).toEqual(user);
    expect(cache.getByEmail('admin@intam.in')).toEqual(user);
    expect(cache.getByEmail('missing@intam.in')).toBeUndefined();

    cache.invalidate('u1');
    expect(cache.get('u1')).toBeUndefined();
    expect(cache.getByEmail('admin@intam.in')).toBeUndefined();

    cache.invalidate('non-existent');
    cache.set(user);
    cache.invalidateAll();
    expect(cache.hitCount).toBe(0);
  });
});

describe('RolePermissionService', () => {
  const perms = new RolePermissionService();

  it('checks single, multiple, asserted, fetched, and merged role permissions', () => {
    expect(perms.hasPermission('admin', 'users:delete')).toBe(true);
    expect(perms.hasPermission('viewer', 'users:delete')).toBe(false);
    expect(perms.hasPermission('unknown' as any, 'users:read')).toBe(false);

    expect(perms.hasAllPermissions('editor', ['products:read', 'products:write'])).toBe(true);
    expect(perms.hasAllPermissions('viewer', ['products:read', 'products:write'])).toBe(false);
    expect(perms.hasAllPermissions('unknown' as any, ['products:read'])).toBe(false);

    expect(() => perms.assertPermission('admin', 'admin:dashboard')).not.toThrow();
    expect(() => perms.assertPermission('viewer', 'admin:dashboard')).toThrow(ForbiddenException);

    expect(perms.getPermissions('viewer').has('products:read')).toBe(true);
    expect(perms.getPermissions('unknown' as any).size).toBe(0);

    const merged = perms.mergePermissions(['viewer', 'editor', 'unknown' as any]);
    expect(merged.has('pages:write')).toBe(true);
  });
});
