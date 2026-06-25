"use client";

import { Eye, ImageIcon, X } from "lucide-react";
import { useState } from "react";

export function EvidenceImagePreview({
  src,
  alt,
  label,
  emptyTitle,
  emptyMessage
}: {
  src?: string | null;
  alt: string;
  label: string;
  emptyTitle?: string;
  emptyMessage?: string;
}) {
  const [open, setOpen] = useState(false);

  if (!src) {
    return (
      <div className="screenshot-placeholder evidence-shot">
        <div className="evidence-empty-copy">
          <ImageIcon size={24} />
          <strong>{emptyTitle ?? `${label} unavailable`}</strong>
          {emptyMessage ? <span className="muted">{emptyMessage}</span> : null}
        </div>
      </div>
    );
  }

  return (
    <>
      <button className="evidence-preview-tile" type="button" onClick={() => setOpen(true)} title={`Open ${label}`}>
        <img src={src} alt={alt} />
        <span className="evidence-preview-overlay">
          <Eye size={22} />
          <span>Preview</span>
        </span>
      </button>
      {open ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setOpen(false)}>
          <div className="modal evidence-preview-modal" role="dialog" aria-modal="true" aria-label={label} onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">Screenshot preview</p>
                <h2 className="card-title">{label}</h2>
              </div>
              <button className="icon-button" type="button" title="Close preview" onClick={() => setOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="evidence-preview-full">
              <img src={src} alt={alt} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
