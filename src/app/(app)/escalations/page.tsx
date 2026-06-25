import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getEscalations, getRequiredCurrentUser } from "@/lib/api";

export default async function EscalationsPage() {
  await getRequiredCurrentUser();
  const { data: escalations, meta } = await getEscalations();
  const pendingCount = escalations.filter((item) => item.status === "pending").length;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Human in the loop"
        title="Escalation inbox"
        description="Paused automation steps that need approval, override, or abort decisions."
        actions={<span className={pendingCount ? "badge warning" : "badge success"}>{pendingCount} pending / {meta?.total ?? escalations.length} total</span>}
      />
      <Card title="Pending review">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Escalation</th>
                <th>Submission</th>
                <th>Reason</th>
                <th>Confidence</th>
                <th>Age</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {escalations.map((item) => (
                <tr key={item.id}>
                  <td><Link href={`/escalations/${item.id}`}><strong>{item.id}</strong></Link></td>
                  <td>{item.submissionId}</td>
                  <td>{item.reason}</td>
                  <td>{item.confidence}%</td>
                  <td>{item.ageMinutes}m</td>
                  <td><StatusBadge status={item.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
