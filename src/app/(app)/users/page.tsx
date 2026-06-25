import { UserPlus } from "lucide-react";
import { PermissionGate } from "@/components/auth/permission-gate";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { UserManagementPanel } from "@/components/users/user-management-panel";
import { getRequiredCurrentUser, getUsers } from "@/lib/api";

export default async function UsersPage() {
  const { user } = await getRequiredCurrentUser();
  const { data: users } = await getUsers();
  const canManage = user.permissions.includes("users:manage");

  return (
    <div className="page">
      <PageHeader
        eyebrow="Access control"
        title="User management"
        description="Create users, assign roles, and enforce temporary password onboarding."
        actions={
          <PermissionGate permissions={user.permissions} require="users:manage">
            <a className="button primary" href="#create-user-button"><UserPlus size={16} /> Invite user</a>
          </PermissionGate>
        }
      />
      <div className="grid" style={{ marginBottom: 16 }}>
        <Alert tone="info" title="Temporary password onboarding">
          New and reset users are marked password-reset-required and notified through the notification service.
        </Alert>
      </div>
      <UserManagementPanel users={users} canManage={canManage} />
    </div>
  );
}
