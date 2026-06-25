import Link from "next/link";
import { getEscalations, getNotifications, getRequiredCurrentUser } from "@/lib/api";
import { LogoutButton } from "@/components/auth/logout-button";
import { AppNavigation } from "@/components/layout/app-navigation";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const session = await getRequiredCurrentUser();
  const { unreadCount } = await getNotifications();
  const { user } = session;
  const escalationResult = user.permissions.includes("escalations:view")
    ? await getEscalations().catch(() => ({ data: [] }))
    : { data: [] };
  const pendingEscalations = escalationResult.data.filter((item) => item.status === "pending").length;

  return (
    <div className="app-shell">
      <AppNavigation permissions={user.permissions} unreadCount={unreadCount} pendingEscalations={pendingEscalations} />
      <main className="main">
        <div className="topbar">
          <div>
            <strong>{user.role}</strong>
            <span className="muted"> - Permission-protected console</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {user.permissions.includes("notifications:view") ? (
              <Link className="badge warning" href="/notifications">{unreadCount} unread</Link>
            ) : null}
            <div className="badge neutral">{user.name}</div>
            <LogoutButton />
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
