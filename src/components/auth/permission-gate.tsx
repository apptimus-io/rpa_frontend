import type { ReactNode } from "react";
import type { Permission } from "@/types/domain";

export function PermissionGate({
  permissions,
  require,
  children,
  fallback = null
}: {
  permissions: readonly Permission[];
  require: Permission;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  if (!permissions.includes(require)) {
    return fallback;
  }

  return children;
}
