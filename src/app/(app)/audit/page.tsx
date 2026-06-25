import { AuditLogPanel } from "@/components/audit/audit-log-panel";
import { PageHeader } from "@/components/ui/page-header";
import { getAuditRecords, getRequiredCurrentUser } from "@/lib/api";

export default async function AuditPage() {
  const { user } = await getRequiredCurrentUser();
  const { data: auditRecords } = await getAuditRecords();

  return (
    <div className="page">
      <PageHeader
        eyebrow="Audit"
        title="Immutable action trail"
        description="Every agent action, credential event, escalation decision, and operator change is traceable."
      />
      <AuditLogPanel records={auditRecords} canExport={user.permissions.includes("audit:export")} />
    </div>
  );
}
