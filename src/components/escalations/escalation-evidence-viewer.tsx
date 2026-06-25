"use client";

import { Minus, Plus, RotateCcw } from "lucide-react";
import { useState } from "react";
import { EvidenceImagePreview } from "@/components/ui/evidence-image-preview";

function EvidenceFrame({ label, zoom, imageUrl, note, escalationId }: { label: string; zoom: number; imageUrl?: string | null; note?: string; escalationId: string }) {
  return (
    <div className="evidence-frame">
      <div className="evidence-toolbar">
        <strong>{label}</strong>
        {imageUrl ? <span className="badge neutral">{zoom}%</span> : null}
      </div>
      <div style={imageUrl ? { transform: `scale(${zoom / 100})`, transformOrigin: "center", transition: "transform .16s ease" } : undefined}>
        <EvidenceImagePreview
          src={imageUrl}
          alt={`${escalationId} ${label}`}
          label={`${escalationId} - ${label}`}
          emptyTitle={`${label} unavailable`}
          emptyMessage={note ?? "No screenshot URL was attached to this escalation."}
        />
      </div>
    </div>
  );
}

export function EscalationEvidenceViewer({ escalationId, screenshotUrl, reason }: { escalationId: string; screenshotUrl?: string | null; reason?: string }) {
  const [zoom, setZoom] = useState(100);
  const nextZoom = (delta: number) => setZoom((value) => Math.min(150, Math.max(75, value + delta)));
  const isDomReview = reason?.toLowerCase().includes("dom") || reason?.toLowerCase().includes("mapping");
  const note = isDomReview
    ? "This escalation was created from DOM review data. Review the DOM version and publish approved selectors in Agent Activity."
    : "The agent did not attach a screenshot URL for this escalation.";

  return (
    <div className="grid">
      <div className="table-toolbar" style={{ marginBottom: 0 }}>
        <div>
          <p className="eyebrow">Evidence packet</p>
          <strong>{escalationId}</strong>
        </div>
        {screenshotUrl ? (
          <div className="evidence-actions">
            <button className="icon-button" type="button" title="Zoom out" onClick={() => nextZoom(-25)}>
              <Minus size={16} />
            </button>
            <button className="icon-button" type="button" title="Zoom in" onClick={() => nextZoom(25)}>
              <Plus size={16} />
            </button>
            <button className="icon-button" type="button" title="Reset zoom" onClick={() => setZoom(100)}>
              <RotateCcw size={16} />
            </button>
          </div>
        ) : null}
      </div>
      {isDomReview && !screenshotUrl ? (
        <div className="alert alert-info escalation-dom-evidence">
          <strong>DOM review evidence is below</strong>
          <span>The portal changed, so screenshots may not be attached to this escalation. Use the DOM approval and mapping workbench on this page before retrying the job.</span>
        </div>
      ) : (
        <div className="split-view">
          <EvidenceFrame label="Before action" zoom={zoom} imageUrl={screenshotUrl} note={note} escalationId={escalationId} />
          <EvidenceFrame label="Current portal state" zoom={zoom} imageUrl={screenshotUrl} note={note} escalationId={escalationId} />
        </div>
      )}
    </div>
  );
}
