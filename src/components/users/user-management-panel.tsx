"use client";

import { KeyRound, Loader2, Power, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/status-badge";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { createUser, resetUserTemporaryPassword, updateUserStatus } from "@/lib/api-client";
import type { ManagedUser, UserRole, UserStatus } from "@/types/domain";

const roleOptions: Array<{ label: string; value: UserRole }> = [
  { label: "Staff", value: "staff" },
  { label: "Manager", value: "manager" },
  { label: "Admin", value: "admin" },
  { label: "Custom Role", value: "custom" }
];

function nextStatus(current: string): UserStatus {
  return current === "active" ? "inactive" : "active";
}

function statusTone(status: string) {
  return status === "active" ? "healthy" : "pending";
}

export function UserManagementPanel({
  users,
  canManage
}: {
  users: ManagedUser[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("staff");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  async function runAction(actionId: string, action: () => Promise<unknown>, successMessage: string) {
    setError("");
    setMessage("");
    setPendingAction(actionId);
    try {
      await action();
      setMessage(successMessage);
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "User action failed.");
    } finally {
      setPendingAction(null);
    }
  }

  async function handleCreateUser() {
    if (name.trim().length < 2) {
      setError("Name is required.");
      return;
    }
    if (!email.includes("@")) {
      setError("Valid email is required.");
      return;
    }

    await runAction(
      "create",
      () => createUser({ name: name.trim(), email: email.trim(), role }),
      "User created. A temporary password notification was generated."
    );
    setName("");
    setEmail("");
    setRole("staff");
    setIsCreateOpen(false);
  }

  return (
    <div className="grid">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Users and roles</h2>
          {canManage ? (
            <button className="button primary" id="create-user-button" type="button" onClick={() => setIsCreateOpen(true)}>
              <UserPlus size={16} />
              Invite user
            </button>
          ) : null}
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((managedUser) => {
                const resetAction = `reset-${managedUser.id}`;
                const toggleAction = `toggle-${managedUser.id}`;
                return (
                  <tr key={managedUser.id}>
                    <td><strong>{managedUser.name}</strong></td>
                    <td>{managedUser.email}</td>
                    <td><span className="badge neutral">{managedUser.role}</span></td>
                    <td><StatusBadge status={statusTone(String(managedUser.status).toLowerCase())} /></td>
                    <td>{managedUser.lastLogin}</td>
                    <td>
                      {canManage ? (
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button
                            className="button"
                            type="button"
                            disabled={Boolean(pendingAction)}
                            onClick={() => runAction(resetAction, () => resetUserTemporaryPassword(managedUser.id), "Temporary password reset and notification queued.")}
                          >
                            {pendingAction === resetAction ? <Loader2 size={14} /> : <KeyRound size={14} />}
                            Reset
                          </button>
                          <button
                            className="button"
                            type="button"
                            disabled={Boolean(pendingAction)}
                            onClick={() => runAction(toggleAction, () => updateUserStatus(managedUser.id, nextStatus(String(managedUser.status))), "User status updated.")}
                          >
                            {pendingAction === toggleAction ? <Loader2 size={14} /> : <Power size={14} />}
                            Toggle
                          </button>
                        </div>
                      ) : (
                        <span className="muted">Locked</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {isCreateOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setIsCreateOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="create-user-title" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">Access control</p>
                <h2 className="card-title" id="create-user-title">Create user</h2>
              </div>
              <button className="icon-button" type="button" aria-label="Close create user" onClick={() => setIsCreateOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form className="grid" onSubmit={(event) => event.preventDefault()}>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="new-user-name">Name</label>
                  <input className="input" id="new-user-name" placeholder="Operator name" value={name} onChange={(event) => setName(event.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="new-user-email">Email</label>
                  <input className="input" id="new-user-email" placeholder="operator@example.com" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="new-user-role">Role</label>
                  <SearchableSelect id="new-user-role" value={role} onChange={(value) => setRole(value as UserRole)} options={roleOptions} />
                </div>
              </div>
              {error ? <div className="alert alert-error">{error}</div> : null}
              {message ? <div className="alert alert-success">{message}</div> : null}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button className="button" type="button" onClick={() => setIsCreateOpen(false)} disabled={Boolean(pendingAction)}>
                  Cancel
                </button>
                <button className="button primary" type="button" onClick={handleCreateUser} disabled={Boolean(pendingAction)}>
                  {pendingAction === "create" ? <Loader2 size={16} /> : <UserPlus size={16} />}
                  Generate temporary password
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {!canManage ? <div className="badge neutral">User management permission required</div> : null}
    </div>
  );
}
