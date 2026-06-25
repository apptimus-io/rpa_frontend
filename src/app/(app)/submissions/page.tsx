import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SubmissionsListPanel } from "@/components/submissions/submissions-list-panel";
import { getRequiredCurrentUser, getSubmissions } from "@/lib/api";
import { PermissionGate } from "@/components/auth/permission-gate";

export default async function SubmissionsPage() {
  const { user } = await getRequiredCurrentUser();
  const { data: submissions } = await getSubmissions();

  return (
    <div className="page">
      <PageHeader
        eyebrow="Submissions"
        title="Submission inventory"
        description="Search, filter, and inspect automation progress across insurer portals."
        actions={
          <PermissionGate permissions={user.permissions} require="submissions:create">
            <a className="button primary" href="/submissions/new"><Plus size={16} /> Create</a>
          </PermissionGate>
        }
      />
      <SubmissionsListPanel submissions={submissions} />
    </div>
  );
}
