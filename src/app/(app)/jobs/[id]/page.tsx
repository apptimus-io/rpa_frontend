import { notFound } from "next/navigation";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { PermissionGate } from "@/components/auth/permission-gate";
import { JobRetryButton } from "@/components/jobs/job-retry-button";
import { Card } from "@/components/ui/card";
import { EvidenceImagePreview } from "@/components/ui/evidence-image-preview";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getJob, getRequiredCurrentUser } from "@/lib/api";
import { shortDate } from "@/lib/format";

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getRequiredCurrentUser();
  const { data: job } = await getJob(id);
  if (!job) notFound();
  const screenshotActions = (job.actions ?? []).filter((action) => action.beforeScreenshotUrl || action.afterScreenshotUrl);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Job detail"
        title={job.id}
        description={`${job.submissionId} - ${job.portalName} - ${job.step}`}
        actions={<StatusBadge status={job.status} />}
      />
      <div className="grid two">
        <Card title="Execution state">
          <div className="grid">
            <div><strong>Confidence</strong><div className="muted">{job.confidence}%</div></div>
            <div><strong>Attempts</strong><div className="muted">{job.attempts ?? 0}</div></div>
            <div><strong>Started</strong><div className="muted">{shortDate(job.startedAt)}</div></div>
            <div><strong>Portal</strong><div className="muted">{job.portalName}</div></div>
            {job.errorMessage ? <div><strong>Last safe error</strong><div className="muted">{job.errorMessage}</div></div> : null}
            <PermissionGate permissions={user.permissions} require="submissions:edit" fallback={<div className="badge neutral">Retry permission required</div>}>
              {job.status === "failed" ? <JobRetryButton jobId={job.id} label="Retry job" /> : <div className="badge neutral">Retry available after failure</div>}
            </PermissionGate>
          </div>
        </Card>
        <Card title="Action log">
          {(job.actions ?? []).length ? (
            <div className="grid">
              {(job.actions ?? []).map((action) => (
                <div className="audit-line" key={action.id}>
                  <span>{shortDate(action.createdAt)}</span>
                  <span>{action.action}<br /><span className="muted">{action.confidence}% - {action.executedBy}</span></span>
                  <span><StatusBadge status={action.status === "success" ? "success" : "failed"} /></span>
                </div>
              ))}
            </div>
          ) : (job.audit ?? []).length ? (
            <div className="grid">
              {(job.audit ?? []).map((record) => (
                <div className="audit-line" key={record.id}>
                  <span>{shortDate(record.timestamp)}</span>
                  <span>{record.action}<br /><span className="muted">{record.hash}</span></span>
                  <span><StatusBadge status={record.status} /></span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <RefreshCw size={28} />
              <strong>No action log yet</strong>
              <p className="muted">Agent action records will appear when this job starts processing.</p>
            </div>
          )}
        </Card>
      </div>
      <div style={{ height: 16 }} />
      <Card title="Agent screenshots">
        {screenshotActions.length ? (
          <div className="grid">
            {screenshotActions.map((action) => (
              <div className="evidence-frame" key={action.id}>
                <div className="evidence-toolbar">
                  <strong>{action.action}</strong>
                  <span className="muted">{shortDate(action.createdAt)}</span>
                </div>
                <div className="split-view">
                  <div className="evidence-frame">
                    <strong>Before</strong>
                    <EvidenceImagePreview
                      src={action.beforeScreenshotUrl}
                      alt={`${action.action} before screenshot`}
                      label={`${action.action} before screenshot`}
                      emptyTitle="Before screenshot unavailable"
                      emptyMessage="The agent did not attach a before screenshot for this action."
                    />
                  </div>
                  <div className="evidence-frame">
                    <strong>After</strong>
                    <EvidenceImagePreview
                      src={action.afterScreenshotUrl}
                      alt={`${action.action} after screenshot`}
                      label={`${action.action} after screenshot`}
                      emptyTitle="After screenshot unavailable"
                      emptyMessage="The agent did not attach an after screenshot for this action."
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <strong>No screenshots available</strong>
            <p className="muted">Before and after screenshots appear here after the agent uploads them to Cloudinary.</p>
          </div>
        )}
      </Card>
      <div style={{ height: 16 }} />
      <div className="grid two">
        <Card title="Business result">
          <div className="empty-state">
            <strong>Quote PDFs live on the submission</strong>
            <p className="muted">This page is only for agent execution, screenshots, retries, and errors. Open the parent submission to view downloaded quotation PDFs.</p>
            <Link className="button" href={`/submissions/${job.submissionId}`}>Open submission quotes</Link>
          </div>
        </Card>
        <Card title="Escalations">
          {(job.escalations ?? []).length ? (
            <div className="grid">
              {(job.escalations ?? []).map((escalation) => (
                <div className="card" style={{ padding: 12 }} key={escalation.id}>
                  <strong>{escalation.reason}</strong>
                  <div className="muted">{escalation.suggestedAction}</div>
                  <StatusBadge status={escalation.status === "success" ? "success" : escalation.status === "failed" ? "failed" : "pending"} />
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state"><strong>No escalations</strong><p className="muted">Human review records appear when this job needs intervention.</p></div>
          )}
        </Card>
      </div>
    </div>
  );
}
