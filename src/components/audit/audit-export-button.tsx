"use client";

import { Download } from "lucide-react";
import type { AuditRecord } from "@/types/domain";

const csvHeaders = ["id", "timestamp", "actor", "action", "target", "submissionId", "portalId", "status", "hash", "beforeScreenshotUrl", "afterScreenshotUrl"];

function escapeCsvValue(value: string) {
  const normalized = value.replace(/\r?\n/g, " ");
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function toCsv(records: AuditRecord[]) {
  const rows = records.map((record) => [
    record.id,
    record.timestamp,
    record.actor,
    record.action,
    record.target,
    record.submissionId ?? "",
    record.portalId ?? "",
    record.status,
    record.hash,
    record.beforeScreenshotUrl ?? "",
    record.afterScreenshotUrl ?? ""
  ]);

  return [csvHeaders, ...rows].map((row) => row.map(escapeCsvValue).join(",")).join("\n");
}

export function AuditExportButton({ records }: { records: AuditRecord[] }) {
  function handleExport() {
    const blob = new Blob([toCsv(records)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `audit-export-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <button className="button" type="button" onClick={handleExport} disabled={records.length === 0}>
      <Download size={16} /> Export CSV
    </button>
  );
}
