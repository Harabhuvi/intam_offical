import { Injectable, ForbiddenException } from '@nestjs/common';

/**
 * RolePermissionService — Set-based RBAC permission engine.
 *
 * DSA:
 *   Structure : Map<role, Set<permission>>
 *   has()     : O(1) — Set.has()
 *   check()   : O(1) — single Set lookup
 *   Space     : O(roles × permissions)
 *
 * Why Set over Array:
 *   Array.includes() for permissions = O(p) where p = number of permissions.
 *   Set.has() = O(1). With complex RBAC (many permissions per role),
 *   Set gives constant-time checks regardless of permission count.
 *
 * ISP: This service handles only permission checking — no user CRUD.
 */

export type Permission =
  | 'users:read'    | 'users:write'   | 'users:delete'
  | 'products:read' | 'products:write'| 'products:delete'
  | 'projects:read' | 'projects:write'| 'projects:delete'
  | 'pages:read'    | 'pages:write'   | 'pages:delete'
  | 'enquiries:read'| 'enquiries:write'
  | 'careers:read'  | 'careers:write' | 'careers:delete'
  | 'media:read'    | 'media:write'   | 'media:delete'
  | 'notifications:read' | 'notifications:write'
  | 'admin:dashboard';

type Role = 'admin' | 'editor' | 'viewer';

@Injectable()
export class RolePermissionService {
  /** Map<role, Set<permission>> — O(1) role lookup + O(1) permission check */
  private readonly permissionMap: Map<Role, Set<Permission>>;

  constructor() {
    this.permissionMap = new Map([
      ['admin',  new Set<Permission>([
        'users:read','users:write','users:delete',
        'products:read','products:write','products:delete',
        'projects:read','projects:write','projects:delete',
        'pages:read','pages:write','pages:delete',
        'enquiries:read','enquiries:write',
        'careers:read','careers:write','careers:delete',
        'media:read','media:write','media:delete',
        'notifications:read','notifications:write',
        'admin:dashboard',
      ])],
      ['editor', new Set<Permission>([
        'products:read','products:write',
        'projects:read','projects:write',
        'pages:read','pages:write',
        'enquiries:read',
        'careers:read',
        'media:read','media:write',
        'notifications:read',
      ])],
      ['viewer', new Set<Permission>([
        'products:read','projects:read','pages:read',
        'careers:read','media:read','notifications:read',
      ])],
    ]);
  }

  /** O(1) */
  hasPermission(role: Role, permission: Permission): boolean {
    return this.permissionMap.get(role)?.has(permission) ?? false;
  }

  /** O(p) where p = required permissions (typically 1-3) */
  hasAllPermissions(role: Role, permissions: Permission[]): boolean {
    const set = this.permissionMap.get(role);
    if (!set) return false;
    return permissions.every((p) => set.has(p));
  }

  /** O(1) */
  assertPermission(role: Role, permission: Permission): void {
    if (!this.hasPermission(role, permission)) {
      throw new ForbiddenException(`Role '${role}' lacks permission '${permission}'`);
    }
  }

  /** O(1) */
  getPermissions(role: Role): Set<Permission> {
    return new Set(this.permissionMap.get(role) ?? []);
  }

  /** O(p) — union of two roles' permissions */
  mergePermissions(roles: Role[]): Set<Permission> {
    const merged = new Set<Permission>();
    for (const role of roles) {
      this.permissionMap.get(role)?.forEach((p) => merged.add(p));
    }
    return merged;
  }
}
