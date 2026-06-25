import { notFound } from "next/navigation";
import { PermissionGate } from "@/components/auth/permission-gate";
import { SubmissionCancelButton } from "@/components/submissions/submission-cancel-button";
import { SubmissionFeedbackButtons } from "@/components/submissions/submission-feedback-buttons";
import { IntakeLinkButton } from "@/components/submissions/intake-link-button";
import { QuoteResultsPanel } from "@/components/submissions/quote-results-panel";
import { JobsTable } from "@/components/tables/jobs-table";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getRequiredCurrentUser, getSubmissionData, getSubmissionDetail } from "@/lib/api";

export default async function SubmissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getRequiredCurrentUser();
  const { data: submission } = await getSubmissionDetail(id);
  const { data: submissionData } = await getSubmissionData(id);
  if (!submission) notFound();

  return (
    <div className="page">
      <PageHeader
        eyebrow="Submission detail"
        title={submission.id}
        description={`${submission.customer} - ${submission.coverageType}`}
        actions={
          <div style={{ display: "flex", gap: 8, alignItems: "start" }}>
            <StatusBadge status={submission.status} />
            {["queued", "escalated"].includes(submission.status) ? (
              <PermissionGate permissions={user.permissions} require="submissions:edit">
                <SubmissionCancelButton submissionId={submission.id} />
              </PermissionGate>
            ) : null}
          </div>
        }
      />
      <div className="grid two">
        <Card title="Status timeline">
          <div className="grid">
            {["Queued", "DOM observed", "Portal jobs created", "Quote extraction"].map((item, index) => (
              <div className="card" style={{ padding: 12 }} key={item}>
                <strong>{item}</strong>
                <div className="muted">Step {index + 1} - audit linked</div>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Documents and quotes">
          <div className="grid">
            <div><strong>{submission.documents.length || submission.documentCount}</strong><span className="muted"> documents uploaded</span></div>
            <div><strong>{submission.portalCount}</strong><span className="muted"> portal jobs created</span></div>
            <div><strong>{submission.confidence}%</strong><span className="muted"> current confidence</span></div>
            <div><strong>{submission.quotes.length}</strong><span className="muted"> quotes extracted</span></div>
            <div><strong>{submission.escalations.length}</strong><span className="muted"> escalations linked</span></div>
            <SubmissionFeedbackButtons submissionId={submission.id} />
          </div>
        </Card>
      </div>
      <Card title="Customer data package">
        {submissionData ? (
          <div className="grid">
            <div className={submissionData.validationErrors.length ? "alert alert-warning" : "alert alert-success"}>
              <strong>{submissionData.source.replaceAll("_", " ")} - {submissionData.censusMembers.length} census rows</strong>
              <span>{submissionData.sourceFilename ?? "No source file"} {submissionData.validationErrors.length ? `- ${submissionData.validationErrors.length} validation issue(s)` : "- ready for portal mapping"}</span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Relationship</th>
                    <th>DOB</th>
                    <th>Gender</th>
                    <th>Category</th>
                  </tr>
                </thead>
                <tbody>
                  {submissionData.censusMembers.slice(0, 8).map((member, index) => (
                    <tr key={`${member.employeeName}-${index}`}>
                      <td>{member.employeeName}</td>
                      <td>{member.relationship ?? "-"}</td>
                      <td>{member.dateOfBirth ?? "-"}</td>
                      <td>{member.gender ?? "-"}</td>
                      <td>{member.category ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid">
            <div className="empty-state"><strong>No normalized customer data</strong><span className="muted">Upload Excel data or send a secure public intake form before relying on automated portal filling.</span></div>
            <IntakeLinkButton submissionId={submission.id} />
          </div>
        )}
      </Card>
      <div style={{ height: 16 }} />
      <Card title="Portal jobs">
        <JobsTable jobs={submission.portalJobs} />
      </Card>
      <div style={{ height: 16 }} />
      <Card title="Quotation PDFs and extracted premiums">
        <QuoteResultsPanel quotes={submission.quotes} />
      </Card>
      <div style={{ height: 16 }} />
      <Card title="Escalations and action summary">
        <div className="grid">
          {submission.escalations.map((escalation) => (
            <div className="card" style={{ padding: 12 }} key={escalation.id}>
              <strong>{escalation.reason}</strong>
              <div className="muted">{escalation.suggestedAction}</div>
              <StatusBadge status={escalation.status} />
            </div>
          ))}
          {submission.actionSummary.map((action) => (
            <div className="audit-line" key={action.id}>
              <span>{new Date(action.createdAt).toLocaleString()}</span>
              <span>{action.action}<br /><span className="muted">{action.portalJobId}</span></span>
              <span><StatusBadge status={action.status === "success" ? "success" : "failed"} /></span>
            </div>
          ))}
          {!submission.escalations.length && !submission.actionSummary.length ? (
            <div className="empty-state"><strong>No escalation activity</strong><span className="muted">Human review and agent action summaries will appear here when present.</span></div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
