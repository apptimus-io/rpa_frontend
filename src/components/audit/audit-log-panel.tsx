"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { AuditEvidenceButton } from "@/components/audit/audit-evidence-button";
import { AuditExportButton } from "@/components/audit/audit-export-button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { shortDate } from "@/lib/format";
import type { AuditRecord } from "@/types/domain";

function recordMatches(record: AuditRecord, query: string, dateFrom: string, dateTo: string) {
  const normalizedQuery = query.trim().toLowerCase();
  const recordTime = new Date(record.timestamp).getTime();
  if (dateFrom && recordTime < new Date(`${dateFrom}T00:00:00`).getTime()) return false;
  if (dateTo && recordTime > new Date(`${dateTo}T23:59:59.999`).getTime()) return false;
  if (!normalizedQuery) return true;

  return [
    record.id,
    record.timestamp,
    record.actor,
    record.action,
    record.target,
    record.submissionId ?? "",
    record.portalId ?? "",
    record.status,
    record.hash
  ].some((value) => value.toLowerCase().includes(normalizedQuery));
}

export function AuditLogPanel({ records, canExport }: { records: AuditRecord[]; canExport: boolean }) {
  const [query, setQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const filteredRecords = useMemo(
    () => records.filter((record) => recordMatches(record, query, dateFrom, dateTo)),
    [records, query, dateFrom, dateTo]
  );

  return (
    <Card title="Search audit log">
      <div className="table-toolbar">
        <div className="field table-search">
          <label htmlFor="audit-search">Search</label>
          <div style={{ position: "relative" }}>
            <Search size={16} style={{ position: "absolute", left: 10, top: 11, color: "var(--text-muted)" }} />
            <input
              className="input"
              id="audit-search"
              placeholder="Actor, action, target, hash"
              style={{ paddingLeft: 34 }}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>
        <div className="field" style={{ width: 170 }}>
          <label htmlFor="audit-date-from">From</label>
          <input className="input" id="audit-date-from" type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
        </div>
        <div className="field" style={{ width: 170 }}>
          <label htmlFor="audit-date-to">To</label>
          <input className="input" id="audit-date-to" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
        </div>
        {canExport ? <AuditExportButton records={filteredRecords} /> : null}
      </div>

      {filteredRecords.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No audit records"
          description="Adjust the search value to inspect matching agent actions, escalation decisions, and operator changes."
        />
      ) : (
        filteredRecords.map((record) => (
          <div className="audit-line" key={record.id}>
            <span>{shortDate(record.timestamp)}</span>
            <span><strong>{record.action}</strong> - {record.actor} - {record.target}<br /><span className="muted">{record.hash}</span></span>
            <span style={{ display: "flex", gap: 8, justifyContent: "flex-end", alignItems: "center" }}>
              <StatusBadge status={record.status} />
              <AuditEvidenceButton record={record} />
            </span>
          </div>
        ))
      )}
    </Card>
  );
}
