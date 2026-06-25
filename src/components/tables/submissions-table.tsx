import Link from "next/link";
import { shortDate } from "@/lib/format";
import type { Submission } from "@/types/domain";
import { StatusBadge } from "../ui/status-badge";

export function SubmissionsTable({ submissions }: { submissions: Submission[] }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Submission</th>
            <th>Customer</th>
            <th>Coverage</th>
            <th>Portals</th>
            <th>Docs</th>
            <th>Confidence</th>
            <th>Status</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {submissions.map((submission) => (
            <tr key={submission.id}>
              <td><Link href={`/submissions/${submission.id}`}><strong>{submission.id}</strong></Link></td>
              <td>{submission.customer}</td>
              <td>{submission.coverageType}</td>
              <td>{submission.portalCount}</td>
              <td>{submission.documentCount}</td>
              <td>{submission.confidence}%</td>
              <td><StatusBadge status={submission.status} /></td>
              <td>{shortDate(submission.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
