"use client";

import Link from "next/link";
import { FileSearch, Loader2, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { updateCustomerVerification } from "@/lib/api-client";
import type { CustomerDataRow } from "@/types/domain";
import { StatusBadge } from "@/components/ui/status-badge";
import { SearchableSelect } from "@/components/ui/searchable-select";

export function CustomerVerificationPanel({ initialRows }: { initialRows: CustomerDataRow[] }) {
  const [rows, setRows] = useState(initialRows);
  const [busy, setBusy] = useState("");
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [statuses, setStatuses] = useState<Record<string, CustomerDataRow["verificationStatus"]>>({});

  const filteredRows = useMemo(() => rows.filter((row) => {
    if (!filter) return true;
    return row.verificationStatus === filter;
  }), [filter, rows]);

  async function decide(row: CustomerDataRow, status: "pending_review" | "verified" | "needs_review" | "rejected") {
    setBusy(`${row.id}:${status}`);
    setMessage("");
    try {
      const response = await updateCustomerVerification(row.id, { status, notes: notes[row.id] ?? null });
      setRows((current) => current.map((item) => item.id === row.id ? response.data : item));
      setStatuses((current) => {
        const next = { ...current };
        delete next[row.id];
        return next;
      });
      setMessage(status === "verified" ? `${row.customer} approved for new submissions.` : `${row.customer} updated to ${status.replaceAll("_", " ")}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to update verification status.");
    } finally {
      setBusy("");
    }
  }

  const counts = useMemo(() => ({
    all: rows.length,
    pending_review: rows.filter((row) => row.verificationStatus === "pending_review").length,
    needs_review: rows.filter((row) => row.verificationStatus === "needs_review").length,
    verified: rows.filter((row) => row.verificationStatus === "verified").length,
    rejected: rows.filter((row) => row.verificationStatus === "rejected").length
  }), [rows]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Company / customer verification</h2>
          <span className="muted">Review imported/intake records and approve the clean data that can be used for portal submissions.</span>
        </div>
        <div style={{ width: 220, maxWidth: "100%" }}>
          <SearchableSelect
            value={filter}
            onChange={setFilter}
            options={[
              { value: "", label: `All records (${counts.all})` },
              { value: "pending_review", label: `Pending (${counts.pending_review})` },
              { value: "needs_review", label: `Needs review (${counts.needs_review})` },
              { value: "verified", label: `Approved (${counts.verified})` },
              { value: "rejected", label: `Rejected (${counts.rejected})` }
            ]}
          />
        </div>
      </div>
      <div className="card-body">
        {message ? <div className="alert alert-info" style={{ marginBottom: 12 }}>{message}</div> : null}
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Company / customer</th>
                <th>Coverage</th>
                <th>Source</th>
                <th>Issues</th>
                <th>Members</th>
                <th>Reviewer notes</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => {
                const nextStatus = statuses[row.id] ?? row.verificationStatus ?? "pending_review";
                const isVerified = row.verificationStatus === "verified";
                const hasBlockingIssues = row.validationErrors.length > 0 && nextStatus === "verified";
                return (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.customer}</strong>
                      <span className="muted" style={{ display: "block" }}>{row.email || row.phone || "No contact details"}</span>
                    </td>
                    <td>{row.coverageType}</td>
                    <td>{row.source.replaceAll("_", " ")}</td>
                    <td>
                      <StatusBadge status={verificationBadge(row)} />
                      <span className="muted" style={{ display: "block" }}>{issueSummary(row)}</span>
                    </td>
                    <td>{row.censusMembers.length}</td>
                    <td>
                      <input
                        className="input table-input"
                        value={notes[row.id] ?? row.verificationNotes ?? ""}
                        onChange={(event) => setNotes((current) => ({ ...current, [row.id]: event.target.value }))}
                        placeholder="Review note"
                      />
                    </td>
                    <td>
                      <div className="verification-action-cell">
                        <Link className="button compact-button" href={`/customers/${row.id}`}><FileSearch size={16} /> View</Link>
                        {isVerified ? (
                          <StatusBadge status="healthy" />
                        ) : (
                          <button className="button primary compact-button" type="button" onClick={() => void decide(row, "verified")} disabled={busy.startsWith(row.id) || row.validationErrors.length > 0}>
                            {busy === `${row.id}:verified` ? <Loader2 size={16} className="spin-icon" /> : <Save size={16} />}
                            Approve
                          </button>
                        )}
                        <SearchableSelect
                          value={nextStatus ?? "pending_review"}
                          onChange={(value) => setStatuses((current) => ({ ...current, [row.id]: value as CustomerDataRow["verificationStatus"] }))}
                          options={[
                            { value: "pending_review", label: "Pending" },
                            { value: "needs_review", label: "Needs review" },
                            { value: "verified", label: "Approved" },
                            { value: "rejected", label: "Rejected" }
                          ]}
                        />
                        <button className="button compact-button" type="button" onClick={() => void decide(row, nextStatus ?? "pending_review")} disabled={busy.startsWith(row.id) || hasBlockingIssues}>
                          {busy.startsWith(row.id) ? <Loader2 size={16} className="spin-icon" /> : <Save size={16} />}
                          Save
                        </button>
                      </div>
                      {hasBlockingIssues ? <span className="muted" style={{ display: "block", marginTop: 6 }}>Resolve validation issues before approving.</span> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!filteredRows.length ? <div className="empty-state"><strong>No records found</strong><span className="muted">Change the status filter or import customer/company records.</span></div> : null}
      </div>
    </div>
  );
}

function verificationBadge(row: CustomerDataRow) {
  if (row.verificationStatus === "verified") return "healthy";
  if (row.verificationStatus === "rejected") return "failed";
  if (row.verificationStatus === "needs_review") return "degraded";
  return row.validationErrors.length ? "pending" : "queued";
}

function issueSummary(row: CustomerDataRow) {
  if (row.validationErrors.length) return `${row.validationErrors.length} validation issue${row.validationErrors.length === 1 ? "" : "s"}`;
  if (row.verificationStatus === "verified") return "Approved for new submissions";
  if (row.verificationStatus === "pending_review") return "Ready for assigned user verification";
  if (row.verificationStatus === "rejected") return row.verificationNotes || "Rejected";
  return row.verificationStatus?.replaceAll("_", " ") ?? "Pending";
}
