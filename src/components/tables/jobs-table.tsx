import Link from "next/link";
import { shortDate } from "@/lib/format";
import type { PortalJob } from "@/types/domain";
import { StatusBadge } from "../ui/status-badge";

export function JobsTable({ jobs }: { jobs: PortalJob[] }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Job</th>
            <th>Submission</th>
            <th>Portal</th>
            <th>Step</th>
            <th>Attempts</th>
            <th>Confidence</th>
            <th>Status</th>
            <th>Started</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id}>
              <td><Link href={`/jobs/${job.id}`}><strong>{job.id}</strong></Link></td>
              <td>{job.submissionId}</td>
              <td>{job.portalName}</td>
              <td>{job.step}</td>
              <td>{job.attempts ?? 0}</td>
              <td>{job.confidence}%</td>
              <td><StatusBadge status={job.status} /></td>
              <td>{shortDate(job.startedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
