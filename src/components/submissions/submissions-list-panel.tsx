"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SubmissionsTable } from "@/components/tables/submissions-table";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchableSelect } from "@/components/ui/searchable-select";
import type { Status, Submission } from "@/types/domain";

const statusOptions: Array<Status | "all"> = ["all", "queued", "processing", "completed", "escalated", "failed", "cancelled"];
const pageSize = 10;

function withinDateRange(createdAt: string, range: string) {
  if (range === "all") return true;
  const days = Number(range);
  const createdTime = new Date(createdAt).getTime();
  return createdTime >= Date.now() - days * 24 * 60 * 60 * 1000;
}

function submissionMatches(submission: Submission, query: string, status: string, dateRange: string) {
  const normalizedQuery = query.trim().toLowerCase();
  const queryMatches = !normalizedQuery || [
    submission.id,
    submission.customer,
    submission.coverageType,
    submission.status
  ].some((value) => value.toLowerCase().includes(normalizedQuery));

  return queryMatches && (status === "all" || submission.status === status) && withinDateRange(submission.createdAt, dateRange);
}

export function SubmissionsListPanel({ submissions }: { submissions: Submission[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [page, setPage] = useState(1);

  const filteredSubmissions = useMemo(
    () => submissions.filter((submission) => submissionMatches(submission, query, status, dateRange)),
    [submissions, query, status, dateRange]
  );
  const pageCount = Math.max(1, Math.ceil(filteredSubmissions.length / pageSize));
  const visibleSubmissions = filteredSubmissions.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [query, status, dateRange]);

  return (
    <Card title="All submissions">
      <div className="table-toolbar">
        <div className="field table-search">
          <label htmlFor="submission-search">Search</label>
          <div style={{ position: "relative" }}>
            <Search size={16} style={{ position: "absolute", left: 10, top: 11, color: "var(--text-muted)" }} />
            <input
              className="input"
              id="submission-search"
              placeholder="Submission ID, customer, coverage"
              style={{ paddingLeft: 34 }}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>
        <div className="field" style={{ width: 180 }}>
          <label htmlFor="submission-status">Status</label>
          <SearchableSelect
            id="submission-status"
            value={status}
            onChange={setStatus}
            options={statusOptions.map((option) => ({ value: option, label: option === "all" ? "All statuses" : option }))}
          />
        </div>
        <div className="field" style={{ width: 160 }}>
          <label htmlFor="submission-created">Created</label>
          <SearchableSelect
            id="submission-created"
            value={dateRange}
            onChange={setDateRange}
            options={[
              { value: "all", label: "Any time" },
              { value: "7", label: "Last 7 days" },
              { value: "30", label: "Last 30 days" }
            ]}
          />
        </div>
      </div>

      {visibleSubmissions.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No submissions"
          description="Adjust the search, status, or date filters to review matching automation submissions."
        />
      ) : (
        <SubmissionsTable submissions={visibleSubmissions} />
      )}

      <div className="table-toolbar" style={{ alignItems: "center", marginTop: 14, marginBottom: 0 }}>
        <span className="muted">
          Showing {visibleSubmissions.length} of {filteredSubmissions.length} submissions
        </span>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="button" type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page === 1}>
            <ChevronLeft size={16} /> Previous
          </button>
          <span className="badge neutral">Page {page} of {pageCount}</span>
          <button className="button" type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={page === pageCount}>
            Next <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </Card>
  );
}
