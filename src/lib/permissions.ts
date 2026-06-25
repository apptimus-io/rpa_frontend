import type { Permission } from "@/types/domain";

export function hasPermission(userPermissions: readonly Permission[], permission: Permission) {
  return userPermissions.includes(permission);
}

export function requirePermission(userPermissions: readonly Permission[], permission: Permission) {
  return hasPermission(userPermissions, permission);
}
