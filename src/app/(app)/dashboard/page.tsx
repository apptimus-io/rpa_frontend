import { Activity, Clock, FileCheck2, ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { JobsTable } from "@/components/tables/jobs-table";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/status-badge";
import { getDashboard, getDashboardPortalHealth, getDashboardTrends, getRequiredCurrentUser } from "@/lib/api";
import { PermissionGate } from "@/components/auth/permission-gate";
import { SubmissionTrendChart } from "@/components/dashboard/submission-trend-chart";

export default async function DashboardPage() {
  const { user } = await getRequiredCurrentUser();
  const [dashboardData, { data: trends }, { data: portalHealth }] = await Promise.all([
    getDashboard(),
    getDashboardTrends(),
    getDashboardPortalHealth()
  ]);
  const escalationSlaBreachCount = trends.escalationSlaBreachCount ?? 0;
  const alertTone = trends.deadLetterCount || escalationSlaBreachCount || dashboardData.kpis.escalationsPending ? "warning" : "success";
  const alertTitle = escalationSlaBreachCount
    ? `${escalationSlaBreachCount} escalation SLA breaches need review`
    : trends.deadLetterCount
      ? `${trends.deadLetterCount} dead-letter jobs need review`
      : `${dashboardData.kpis.escalationsPending} pending escalations`;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Operations"
        title="Automation command center"
        description="Live queue, portal health, and exception pressure for today's broker submissions."
        actions={
          <PermissionGate permissions={user.permissions} require="submissions:create">
            <a className="button primary" href="/submissions/new"><FileCheck2 size={16} /> New submission</a>
          </PermissionGate>
        }
      />

      <div className="grid" style={{ marginBottom: 16 }}>
        <Alert tone={alertTone} title={alertTitle}>
          Queue failures, portal degradation, and escalation pressure are shown from backend operational data.
        </Alert>
      </div>

      <div className="grid kpis" style={{ marginBottom: 16 }}>
        <div className="card kpi">
          <FileCheck2 size={18} />
          <div className="kpi-value">{dashboardData.kpis.submissionsToday}</div>
          <div className="muted">Submissions today</div>
        </div>
        <div className="card kpi">
          <Activity size={18} />
          <div className="kpi-value">{dashboardData.kpis.successRate}%</div>
          <div className="muted">Automation success</div>
        </div>
        <div className="card kpi">
          <Clock size={18} />
          <div className="kpi-value">{dashboardData.kpis.averageMinutes}m</div>
          <div className="muted">Average completion</div>
        </div>
        <div className="card kpi">
          <ShieldAlert size={18} />
          <div className="kpi-value">{dashboardData.kpis.escalationsPending}</div>
          <div className="muted">Pending escalations</div>
        </div>
      </div>

      <div className="grid two">
        <Card title="Live job queue" action={<span className="badge info">Top 20</span>}>
          <JobsTable jobs={dashboardData.jobs} />
        </Card>
        <Card title="Portal health">
          <div className="grid">
            {dashboardData.portals.map((portal) => (
              <div className="card" style={{ padding: 14 }} key={portal.id}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <strong>{portal.name}</strong>
                    <div className="muted">{portal.portalType} - {portal.successRate}% success</div>
                  </div>
                  <StatusBadge status={portal.health} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div style={{ height: 16 }} />
      <div className="grid two">
        <Card title="7-day submission trend">
          <SubmissionTrendChart days={trends.days} />
        </Card>
        <Card title="Portal health timeline">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Portal</th>
                  <th>Health</th>
                  <th>Active jobs</th>
                  <th>Failed jobs</th>
                  <th>Last check</th>
                </tr>
              </thead>
              <tbody>
                {portalHealth.map((portal) => (
                  <tr key={portal.id}>
                    <td>{portal.name}</td>
                    <td><StatusBadge status={portal.health} /></td>
                    <td>{portal.activeJobs}</td>
                    <td>{portal.failedJobs}</td>
                    <td>{new Date(portal.lastHealthCheck).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      <div style={{ height: 16 }} />
      <PermissionGate permissions={user.permissions} require="reports:view">
        <Card title="Operator stats">
          {trends.operatorStats.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Operator</th>
                    <th>Submissions</th>
                    <th>Completed</th>
                    <th>Completion</th>
                  </tr>
                </thead>
                <tbody>
                  {trends.operatorStats.map((operator) => (
                    <tr key={operator.operatorId}>
                      <td>{operator.operatorId}</td>
                      <td>{operator.submissions}</td>
                      <td>{operator.completed}</td>
                      <td>{operator.submissions ? Math.round((operator.completed / operator.submissions) * 100) : 0}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state"><strong>No operator stats</strong><span className="muted">Operator analytics appear when submissions include creator data.</span></div>
          )}
        </Card>
      </PermissionGate>
    </div>
  );
}
