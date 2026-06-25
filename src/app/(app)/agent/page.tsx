import { Bot, DatabaseZap, RefreshCw } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getAuditRecords, getDomSnapshots, getObservationSessions, getRequiredCurrentUser } from "@/lib/api";
import { shortDate } from "@/lib/format";

export default async function AgentActivityPage() {
  await getRequiredCurrentUser();
  const [{ data: snapshots }, { data: auditRecords }, { data: observationSessions }] = await Promise.all([getDomSnapshots(), getAuditRecords(), getObservationSessions()]);
  const agentEvents = auditRecords.filter((record) => record.actor === "agent");

  return (
    <div className="page">
      <PageHeader
        eyebrow="Agent execution"
        title="Versioned DOM review"
        description="Playwright stores sanitized DOM versions for audit. DOM approvals are handled from the related escalation."
        actions={<span className="badge info"><Bot size={14} /> DOM-first</span>}
      />
      <div className="grid" style={{ marginBottom: 16 }}>
        <Alert tone="info" title="No raw credentials or PII">
          DOM snapshots shown here are sanitized excerpts intended for cache matching, refetch decisions, and auditability.
        </Alert>
      </div>
      <div style={{ marginBottom: 16 }}>
        <Card title="Dry-run observation mode">
          <div className="stack">
            <Alert tone="warning" title="Observation creates draft candidates only">
              Staff can manually walk a portal while the agent records fields and selectors. The result is a draft mapping that must still be reviewed, tested, and published before live jobs can submit.
            </Alert>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Session</th>
                    <th>Portal</th>
                    <th>Coverage</th>
                    <th>Status</th>
                    <th>Draft</th>
                  </tr>
                </thead>
                <tbody>
                  {observationSessions.map((session) => (
                    <tr key={session.id}>
                      <td><strong>{session.id}</strong></td>
                      <td>{session.portalId}</td>
                      <td>{session.coverageType ?? "Default"}</td>
                      <td><StatusBadge status={session.status === "draft_ready" ? "pending" : session.status} /></td>
                      <td>{session.draftMappingId ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!observationSessions.length ? <div className="empty-state"><strong>No observation sessions yet</strong><span className="muted">Create a session through the observation API, then run the agent recorder while a broker walks the portal.</span></div> : null}
            </div>
          </div>
        </Card>
      </div>
      <div className="grid two">
        <Card title="Stored DOM versions">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Portal / step</th>
                  <th>Job</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Frames</th>
                  <th>Observed</th>
                </tr>
              </thead>
              <tbody>
                {snapshots.map((snapshot) => (
                  <tr key={snapshot.id}>
                    <td>
                      <strong>{snapshot.portalId}</strong>
                      <div className="muted">{snapshot.step}</div>
                    </td>
                    <td>{snapshot.jobId}</td>
                    <td>v{snapshot.domVersion ?? 1}</td>
                    <td><StatusBadge status={snapshot.status === "changed_pending_review" ? "pending" : snapshot.status === "approved" ? "approved" : "healthy"} /></td>
                    <td>{snapshot.frameCount ?? 0}</td>
                    <td>{shortDate(snapshot.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!snapshots.length ? <div className="empty-state"><strong>No DOM snapshots yet</strong><span className="muted">Agent observations appear after portal jobs run.</span></div> : null}
          </div>
        </Card>
        <Card title="Agent audit events">
          <div className="grid">
            {agentEvents.map((event) => (
              <div className="card" style={{ padding: 14 }} key={event.id}>
                <div style={{ display: "grid", gridTemplateColumns: "32px minmax(0, 1fr) auto", gap: 12 }}>
                  {event.action.includes("refetch") ? <RefreshCw size={18} /> : <DatabaseZap size={18} />}
                  <div>
                    <strong>{event.action}</strong>
                    <div className="muted">{event.target} - {shortDate(event.timestamp)} - {event.hash}</div>
                  </div>
                  <StatusBadge status={event.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
