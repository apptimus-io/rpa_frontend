import { NotificationCenterPanel } from "@/components/notifications/notification-center-panel";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { getNotifications, getRequiredCurrentUser } from "@/lib/api";

export default async function NotificationsPage() {
  await getRequiredCurrentUser();
  const { data: notifications, unreadCount } = await getNotifications();

  return (
    <div className="page">
      <PageHeader
        eyebrow="Notifications"
        title="Operator notification center"
        description="Email, in-app, and system alerts for onboarding, escalations, portal health, and audit-sensitive events."
      />

      <div className="grid" style={{ marginBottom: 16 }}>
        <Alert tone={unreadCount > 0 ? "warning" : "success"} title={`${unreadCount} unread notifications`}>
          Notification flows are modular and reusable across user onboarding, SLA alerts, portal health, and automation outcomes.
        </Alert>
      </div>

      <Card title="Notification stream">
        <NotificationCenterPanel notifications={notifications} />
      </Card>
    </div>
  );
}
