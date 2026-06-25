import { RefreshCw } from "lucide-react";
import { PermissionGate } from "@/components/auth/permission-gate";
import { JobRetryButton } from "@/components/jobs/job-retry-button";
import { JobsTable } from "@/components/tables/jobs-table";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getJobs, getRequiredCurrentUser } from "@/lib/api";

export default async function JobsPage() {
  const { user } = await getRequiredCurrentUser();
  const { data: jobs } = await getJobs();
  const failedJobs = jobs.filter((job) => job.status === "failed");

  return (
    <div className="page">
      <PageHeader
        eyebrow="Queue"
        title="Portal job queue"
        description="Monitor processing jobs, retry failed work, and inspect queue-level state."
        actions={<span className="badge info">{jobs.length} jobs</span>}
      />
      <div className="grid kpis" style={{ marginBottom: 16 }}>
        {(["queued", "processing", "escalated", "failed"] as const).map((status) => (
          <div className="card kpi" key={status}>
            <div className="kpi-value">{jobs.filter((job) => job.status === status).length}</div>
            <StatusBadge status={status} />
          </div>
        ))}
      </div>
      <Card title="Queue view">
        <JobsTable jobs={jobs} />
      </Card>
      <div style={{ height: 16 }} />
      <Card title="Dead letter queue" action={<StatusBadge status={failedJobs.length ? "failed" : "healthy"} />}>
        {failedJobs.length ? (
          <div className="grid">
            {failedJobs.map((job) => (
              <div className="card" style={{ padding: 14 }} key={job.id}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <strong>{job.id}</strong>
                    <div className="muted">{job.portalName} - {job.step} - attempts {job.attempts ?? 0}</div>
                    {job.errorMessage ? <div className="muted">{job.errorMessage}</div> : null}
                  </div>
                  <PermissionGate permissions={user.permissions} require="submissions:edit" fallback={<span className="muted">Retry locked</span>}>
                    <JobRetryButton jobId={job.id} />
                  </PermissionGate>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <RefreshCw size={28} />
            <strong>No dead-letter jobs</strong>
            <p className="muted">Failed jobs that exhaust retry policy will appear here.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
