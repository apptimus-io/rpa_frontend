import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getEscalation, getRequiredCurrentUser } from "@/lib/api";
import { getDomSnapshots } from "@/lib/api";
import { PermissionGate } from "@/components/auth/permission-gate";
import { DomSnapshotReviewPanel } from "@/components/agent/dom-snapshot-review-panel";
import { EscalationEvidenceViewer } from "@/components/escalations/escalation-evidence-viewer";
import { EscalationResolutionPanel } from "@/components/escalations/escalation-resolution-panel";

export default async function EscalationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getRequiredCurrentUser();
  const { data: escalation } = await getEscalation(id).catch(() => ({ data: null }));
  if (!escalation) notFound();
  const isDomMappingEscalation = /DOM|snapshot|mapping|published field mapping/i.test(`${escalation.reason} ${escalation.suggestedAction}`);
  const { data: domSnapshots } = isDomMappingEscalation ? await getDomSnapshots().catch(() => ({ data: [] })) : { data: [] };
  const relatedSnapshots = domSnapshots.filter((snapshot) => snapshot.jobId === escalation.jobId);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Resolve escalation"
        title={escalation.id}
        description={escalation.reason}
        actions={<StatusBadge status={escalation.status} />}
      />
      <div className="grid two">
        <Card title={isDomMappingEscalation ? "DOM review evidence" : "Before / after portal evidence"}>
          <EscalationEvidenceViewer escalationId={escalation.id} screenshotUrl={escalation.screenshotUrl ?? null} reason={escalation.reason} />
        </Card>
        <Card title="Suggested action">
          <div className="grid">
            <div>
              <p className="eyebrow">Agent recommendation</p>
              <strong>{escalation.suggestedAction}</strong>
              <p className="muted">Gemini fallback was used only after rule-based DOM matching failed.</p>
            </div>
            <PermissionGate permissions={user.permissions} require="escalations:approve" fallback={<div className="badge neutral">Approval permission required</div>}>
              <EscalationResolutionPanel escalationId={escalation.id} status={escalation.status} reason={escalation.reason} suggestedAction={escalation.suggestedAction} />
            </PermissionGate>
          </div>
        </Card>
      </div>
      <Card title="Resolution timeline">
        <div className="timeline">
          <div className="timeline-item">
            <span className="timeline-dot" />
            <div>
              <strong>Escalation created</strong>
              <p className="muted">{escalation.ageMinutes}m pending - confidence {escalation.confidence}%</p>
            </div>
          </div>
          <div className="timeline-item">
            <span className="timeline-dot" />
            <div>
              <strong>Suggested action</strong>
              <p className="muted">{escalation.suggestedAction}</p>
            </div>
          </div>
          <div className="timeline-item">
            <span className={escalation.status === "pending" ? "timeline-dot pending" : "timeline-dot"} />
            <div>
              <strong>{escalation.status === "pending" ? "Awaiting decision" : "Decision recorded"}</strong>
              <p className="muted">{escalation.status}</p>
            </div>
          </div>
        </div>
      </Card>
      {escalation.type === "value_drift" ? (
        <Card title="Dropdown value drift">
          <ValueDriftTable metadata={escalation.metadata ?? null} />
        </Card>
      ) : null}
      {isDomMappingEscalation ? (
        <Card title="Approve DOM and publish mapping">
          {relatedSnapshots.length ? (
            <DomSnapshotReviewPanel snapshots={relatedSnapshots} />
          ) : (
            <div className="empty-state">
              <strong>No DOM snapshot found for this job</strong>
              <span className="muted">Run the agent again so it can capture the current portal form DOM for review.</span>
            </div>
          )}
        </Card>
      ) : null}
    </div>
  );
}

function ValueDriftTable({ metadata }: { metadata: Record<string, unknown> | null }) {
  const drift = metadata?.drift as { driftedFields?: Array<Record<string, unknown>> } | undefined;
  const fields = Array.isArray(drift?.driftedFields) ? drift.driftedFields : [];
  if (!fields.length) {
    return <div className="empty-state"><strong>No drift detail attached</strong><span className="muted">The agent did not include field-level option changes.</span></div>;
  }
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Field</th>
            <th>Approved values</th>
            <th>Live portal values</th>
            <th>Missing</th>
            <th>New</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((field, index) => (
            <tr key={`${field.normalizedTarget ?? "field"}-${index}`}>
              <td>
                <strong>{String(field.normalizedTarget ?? "Unknown field")}</strong>
                <div className="muted">{String(field.fieldType ?? "select")}</div>
              </td>
              <td>{listText(field.approvedValues ?? field.approvedPortalValues)}</td>
              <td>{listText(field.liveValues)}</td>
              <td>{listText(field.missingFromPortal)}</td>
              <td>{listText(field.newOnPortal)}</td>
              <td><span className="badge warning">Review value map</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function listText(value: unknown) {
  return Array.isArray(value) && value.length ? value.map((item) => String(item)).join(", ") : "-";
}
