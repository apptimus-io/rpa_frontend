"use client";

import { Eye, X } from "lucide-react";
import { useState } from "react";
import type { AuditRecord } from "@/types/domain";
import { EvidenceImagePreview } from "@/components/ui/evidence-image-preview";

export function AuditEvidenceButton({ record }: { record: AuditRecord }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className="icon-button" type="button" title="View evidence" onClick={() => setOpen(true)}>
        <Eye size={14} />
      </button>
      {open ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby={`audit-evidence-${record.id}`} onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">Audit evidence</p>
                <h2 id={`audit-evidence-${record.id}`}>{record.id}</h2>
              </div>
              <button className="icon-button" type="button" title="Close" onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="grid">
              <div className="audit-line" style={{ gridTemplateColumns: "120px minmax(0,1fr) 110px" }}>
                <span>{new Date(record.timestamp).toLocaleString()}</span>
                <span><strong>{record.action}</strong> - {record.actor} - {record.target}<br /><span className="muted">{record.hash}</span></span>
                <span className="badge neutral">{record.status}</span>
              </div>
              <div className="split-view">
                <div className="evidence-frame">
                  <strong>Before</strong>
                  <EvidenceImagePreview
                    src={record.beforeScreenshotUrl}
                    alt={`${record.action} before screenshot`}
                    label={`${record.action} before screenshot`}
                    emptyTitle="Before screenshot unavailable"
                    emptyMessage="This action was recorded without a before screenshot URL."
                  />
                </div>
                <div className="evidence-frame">
                  <strong>After</strong>
                  <EvidenceImagePreview
                    src={record.afterScreenshotUrl}
                    alt={`${record.action} after screenshot`}
                    label={`${record.action} after screenshot`}
                    emptyTitle="After screenshot unavailable"
                    emptyMessage="This action was recorded without an after screenshot URL."
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
