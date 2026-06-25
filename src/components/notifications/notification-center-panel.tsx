"use client";

import { Bell, CheckCircle2, Loader2, Mail, MonitorCog } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { markNotificationRead } from "@/lib/api-client";
import { shortDate } from "@/lib/format";
import type { Notification } from "@/types/domain";

const channelIcon = {
  email: Mail,
  in_app: Bell,
  system: MonitorCog
};

const filters = [
  { label: "All", value: "all" },
  { label: "Unread", value: "unread" },
  { label: "System", value: "system" }
] as const;

export function NotificationCenterPanel({ notifications }: { notifications: Notification[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("all");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const visibleNotifications = notifications.filter((notification) => {
    if (filter === "unread") return !notification.read;
    if (filter === "system") return notification.channel === "system";
    return true;
  });

  async function markOneRead(notificationId: string) {
    setError("");
    setPendingId(notificationId);
    try {
      await markNotificationRead(notificationId);
      router.refresh();
    } catch (readError) {
      setError(readError instanceof Error ? readError.message : "Unable to update notification.");
    } finally {
      setPendingId(null);
    }
  }

  async function markAllRead() {
    setError("");
    setPendingId("all");
    try {
      await Promise.all(visibleNotifications.filter((notification) => !notification.read).map((notification) => markNotificationRead(notification.id)));
      router.refresh();
    } catch (readError) {
      setError(readError instanceof Error ? readError.message : "Unable to update notifications.");
    } finally {
      setPendingId(null);
    }
  }

  if (notifications.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="No notifications"
        description="New user invites, escalation SLA alerts, and portal health notices will appear here."
      />
    );
  }

  return (
    <div className="grid">
      <div className="table-toolbar" style={{ alignItems: "center", marginBottom: 0 }}>
        <div className="tabs" role="tablist" aria-label="Notification filter">
          {filters.map((item) => (
            <button
              aria-selected={filter === item.value}
              className={`tab ${filter === item.value ? "active" : ""}`}
              key={item.value}
              role="tab"
              type="button"
              onClick={() => setFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button className="button" type="button" onClick={markAllRead} disabled={pendingId === "all" || visibleNotifications.every((notification) => notification.read)}>
          {pendingId === "all" ? <Loader2 size={16} /> : <CheckCircle2 size={16} />}
          Mark all read
        </button>
      </div>
      {error ? <div className="alert alert-error">{error}</div> : null}
      {visibleNotifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No matching notifications"
          description="Change the filter to review another notification stream."
        />
      ) : null}
      {visibleNotifications.map((notification) => {
        const Icon = channelIcon[notification.channel];
        return (
          <div className="card" style={{ padding: 14 }} key={notification.id}>
            <div style={{ display: "grid", gridTemplateColumns: "32px minmax(0, 1fr) auto", gap: 12, alignItems: "start" }}>
              <Icon size={18} />
              <div>
                <strong>{notification.title}</strong>
                <div className="muted">{notification.body}</div>
                <div className="muted" style={{ marginTop: 6 }}>{shortDate(notification.createdAt)} - {notification.channel.replace("_", " ")}</div>
              </div>
              <div className="grid" style={{ justifyItems: "end", gap: 8 }}>
                <StatusBadge status={notification.read ? "success" : "pending"} />
                {!notification.read ? (
                  <button className="button" type="button" onClick={() => markOneRead(notification.id)} disabled={Boolean(pendingId)}>
                    {pendingId === notification.id ? <Loader2 size={14} /> : <CheckCircle2 size={14} />}
                    Read
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
