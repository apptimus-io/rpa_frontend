import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getCustomerDataRecord, getRequiredCurrentUser } from "@/lib/api";
import type { CustomerMember } from "@/types/domain";

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await getRequiredCurrentUser();
  const { id } = await params;
  const { data: record } = await getCustomerDataRecord(id);

  if (!record) {
    return (
      <div className="page">
        <PageHeader eyebrow="Company / customer" title="Record not found" actions={<Link className="button" href="/customers">Back</Link>} />
      </div>
    );
  }

  const members = ((record as typeof record & { members?: CustomerMember[] }).members ?? []) as CustomerMember[];

  return (
    <div className="page">
      <PageHeader
        eyebrow="Company / customer detail"
        title={record.customer}
        description={`${record.coverageType} - ${record.source.replaceAll("_", " ")}`}
        actions={<Link className="button" href="/customers">Back to records</Link>}
      />

      <div className="grid detail-grid">
        <InfoCard title="Company / customer" data={record.companyDetails} fallbackName={record.customer} />
        <InfoCard title="Contact details" data={record.contactDetails} fallbackName={record.email ?? record.phone ?? "-"} />
        <InfoCard title="Policy details" data={record.policyDetails} fallbackName={record.coverageType} />
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Record metadata</h2>
            <StatusBadge status={record.validationErrors.length ? "pending" : "healthy"} />
          </div>
          <div className="card-body">
            <dl className="detail-list">
              <dt>Source</dt><dd>{record.source.replaceAll("_", " ")}</dd>
              <dt>Source file</dt><dd>{record.sourceFilename ?? "-"}</dd>
              <dt>Verification</dt><dd>{record.verificationStatus?.replaceAll("_", " ") ?? "pending review"}</dd>
              <dt>Verified at</dt><dd>{record.verifiedAt ? new Date(record.verifiedAt).toLocaleString() : "-"}</dd>
              <dt>Updated</dt><dd>{record.updatedAt ? new Date(record.updatedAt).toLocaleString() : "-"}</dd>
              <dt>Validation</dt><dd>{record.validationErrors.length ? record.validationErrors.join(", ") : "No validation issues"}</dd>
            </dl>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Member census</h2>
            <span className="muted">{members.length || record.censusMembers.length} saved member rows</span>
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>EmployeeName</th>
                  <th>DateOfBirth</th>
                  <th>Relation</th>
                  <th>CategoryName</th>
                  <th>Gender</th>
                  <th>MaritalStatus</th>
                  <th>Nationality</th>
                  <th>Location</th>
                  <th>SalaryBand</th>
                  <th>Age</th>
                </tr>
              </thead>
              <tbody>
                {(members.length ? members : record.censusMembers).map((member, index) => {
                  const row = member as CustomerMember & { visaIssuanceEmirate?: string | null };
                  return (
                  <tr key={"id" in member ? String(member.id) : index}>
                    <td>{row.employeeName ?? "-"}</td>
                    <td>{row.dateOfBirth ?? "-"}</td>
                    <td>{row.relationship ?? "-"}</td>
                    <td>{row.category ?? "-"}</td>
                    <td>{row.gender ?? "-"}</td>
                    <td>{row.maritalStatus ?? "-"}</td>
                    <td>{row.nationality ?? "-"}</td>
                    <td>{row.emiratesLocation ?? row.visaIssuanceEmirate ?? "-"}</td>
                    <td>{row.salaryBand ?? "-"}</td>
                    <td>{row.age ?? "-"}</td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!(members.length || record.censusMembers.length) ? <div className="empty-state"><strong>No member rows</strong><span className="muted">Individual customer records do not need member census rows.</span></div> : null}
        </div>
      </div>
    </div>
  );
}

function InfoCard({ title, data, fallbackName }: { title: string; data: Record<string, unknown>; fallbackName: string }) {
  const entries = Object.entries(data).filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "");
  return (
    <div className="card">
      <div className="card-header"><h2 className="card-title">{title}</h2></div>
      <div className="card-body">
        {entries.length ? (
          <dl className="detail-list">
            {entries.map(([key, value]) => (
              <div className="detail-list-row" key={key}>
                <dt>{friendlyKey(key)}</dt>
                <dd>{String(value)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="muted">{fallbackName}</div>
        )}
      </div>
    </div>
  );
}

function friendlyKey(key: string) {
  return key.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());
}
